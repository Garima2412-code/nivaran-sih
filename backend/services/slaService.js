const Grievance = require("../models/Grievance");
const Department = require("../models/Department");

const OPEN_STATUSES = ["SUBMITTED", "ASSIGNED", "IN_PROGRESS"];
const APPROACHING_THRESHOLD = Number(process.env.SLA_APPROACHING_THRESHOLD || 0.7);

/**
 * Pure SLA evaluation for a grievance object.
 * Computes slaDueAt, slaRiskScore, slaStatus, and whether an automatic
 * SLA-breach escalation should be recorded (without repeating existing SLA escalations).
 */
const evaluateSlaForGrievance = (grievance, now = new Date()) => {
  const createdAt =
    grievance.createdAt instanceof Date
      ? grievance.createdAt
      : new Date(grievance.createdAt || now);

  const slaHours = grievance.department?.slaHours || 72;
  const slaDueAt = grievance.slaDueAt
    ? new Date(grievance.slaDueAt)
    : new Date(createdAt.getTime() + slaHours * 60 * 60 * 1000);

  if (!OPEN_STATUSES.includes(grievance.status)) {
    return {
      slaDueAt,
      riskScore: grievance.slaRiskScore || 0,
      slaStatus: grievance.slaStatus || "WITHIN_SLA",
      shouldEscalate: false,
      newEscalationEntry: null,
      changed: !grievance.slaDueAt,
    };
  }

  const elapsedMs = Math.max(0, now.getTime() - createdAt.getTime());
  const totalMs = Math.max(slaDueAt.getTime() - createdAt.getTime(), 1);

  let riskScore = elapsedMs / totalMs;
  riskScore = Math.min(Math.round(riskScore * 100) / 100, 1);

  const history = Array.isArray(grievance.escalationHistory)
    ? grievance.escalationHistory
    : [];
  const alreadySlaEscalated =
    history.some((entry) => entry.triggerType === "SLA_BREACH") ||
    grievance.slaStatus === "ESCALATED";

  const isBreached = now.getTime() >= slaDueAt.getTime() || riskScore >= 1;

  let slaStatus = "WITHIN_SLA";
  let shouldEscalate = false;
  let newEscalationEntry = null;

  if (isBreached) {
    if (!alreadySlaEscalated) {
      shouldEscalate = true;
      slaStatus = "ESCALATED";
      const previousPriority = grievance.priority || "Medium";
      const nextLevel = (grievance.escalationLevel || 0) + 1;
      newEscalationEntry = {
        level: nextLevel,
        triggerType: "SLA_BREACH",
        reason: `SLA deadline (${slaHours}h) exceeded without resolution; auto-escalated.`,
        previousPriority,
        newPriority: "High",
        triggeredAt: now,
        triggeredBy: null,
      };
    } else {
      slaStatus = "ESCALATED";
    }
  } else if (riskScore >= APPROACHING_THRESHOLD) {
    slaStatus = alreadySlaEscalated ? "ESCALATED" : "APPROACHING_DEADLINE";
  } else {
    slaStatus = alreadySlaEscalated ? "ESCALATED" : "WITHIN_SLA";
  }

  const prevDueTs = grievance.slaDueAt ? new Date(grievance.slaDueAt).getTime() : null;
  const changed =
    grievance.slaRiskScore !== riskScore ||
    grievance.slaStatus !== slaStatus ||
    prevDueTs !== slaDueAt.getTime() ||
    shouldEscalate;

  return {
    slaDueAt,
    riskScore,
    slaStatus,
    shouldEscalate,
    newEscalationEntry,
    changed,
  };
};

// Recalculates slaRiskScore, slaDueAt, and slaStatus for every open grievance
// and automatically escalates newly breached grievances once.
const recalculateSlaRisk = async (now = new Date()) => {
  const grievances = await Grievance.find({ status: { $in: OPEN_STATUSES } }).populate(
    "department",
    "slaHours"
  );

  let updatedCount = 0;
  let approachingCount = 0;
  let newlyEscalatedCount = 0;
  let totalBreachedOrEscalated = 0;

  for (const grievance of grievances) {
    const evalResult = evaluateSlaForGrievance(grievance, now);

    if (evalResult.slaStatus === "APPROACHING_DEADLINE") {
      approachingCount++;
    }
    if (
      evalResult.slaStatus === "BREACHED" ||
      evalResult.slaStatus === "ESCALATED"
    ) {
      totalBreachedOrEscalated++;
    }

    if (evalResult.changed) {
      grievance.slaDueAt = evalResult.slaDueAt;
      grievance.slaRiskScore = evalResult.riskScore;
      grievance.slaStatus = evalResult.slaStatus;

      if (evalResult.shouldEscalate && evalResult.newEscalationEntry) {
        grievance.priority = evalResult.newEscalationEntry.newPriority;
        grievance.isEscalated = true;
        grievance.escalatedAt = now;
        grievance.escalationLevel = evalResult.newEscalationEntry.level;
        grievance.escalationReason = evalResult.newEscalationEntry.reason;
        grievance.escalationHistory.push(evalResult.newEscalationEntry);
        newlyEscalatedCount++;
      }

      await grievance.save();
      updatedCount++;
    }
  }

  console.log(
    `SLA monitoring done: checked=${grievances.length}, updated=${updatedCount}, approaching=${approachingCount}, newlyEscalated=${newlyEscalatedCount}, overdue=${totalBreachedOrEscalated}`
  );

  return {
    checked: grievances.length,
    updated: updatedCount,
    approaching: approachingCount,
    newlyEscalated: newlyEscalatedCount,
    escalated: totalBreachedOrEscalated,
  };
};

module.exports = { evaluateSlaForGrievance, recalculateSlaRisk };