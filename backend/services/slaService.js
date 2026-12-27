const Grievance = require("../models/Grievance");
require("../models/Department");

const OPEN_STATUSES = ["SUBMITTED", "ASSIGNED", "IN_PROGRESS"];

/**
 * Computes the SLA risk score in [0, 1] for a grievance.
 * Resolved and closed grievances always have 0 SLA risk.
 */
const computeSlaRiskScore = (grievance, now = Date.now()) => {
  if (!grievance) return 0;
  if (["RESOLVED", "CLOSED"].includes(grievance.status)) {
    return 0;
  }

  const slaHours =
    grievance.department &&
    typeof grievance.department.slaHours === "number" &&
    grievance.department.slaHours > 0
      ? grievance.department.slaHours
      : 72;

  const createdAtMs = grievance.createdAt
    ? new Date(grievance.createdAt).getTime()
    : now;
  if (Number.isNaN(createdAtMs)) return 0;

  const elapsedHours = Math.max(0, (now - createdAtMs) / (1000 * 60 * 60));
  const riskScore = elapsedHours / slaHours;
  return Math.min(Math.round(riskScore * 100) / 100, 1);
};

/**
 * Attaches live computed slaRiskScore to a grievance object or array of objects
 * without mutating Mongoose document internals unexpectedly.
 */
const withLiveSlaRisk = (input) => {
  const now = Date.now();
  if (Array.isArray(input)) {
    return input.map((item) => {
      const obj = typeof item.toObject === "function" ? item.toObject() : { ...item };
      obj.slaRiskScore = computeSlaRiskScore(obj, now);
      return obj;
    });
  }
  if (!input) return input;
  const obj = typeof input.toObject === "function" ? input.toObject() : { ...input };
  obj.slaRiskScore = computeSlaRiskScore(obj, now);
  return obj;
};

// Recalculates slaRiskScore for every grievance based on how much
// of its department's SLA window has elapsed (and resets resolved/closed to 0).
const recalculateSlaRisk = async () => {
  const now = Date.now();
  const grievances = await Grievance.find({}).populate("department", "slaHours");

  let updatedCount = 0;
  let escalatedCount = 0;

  for (const grievance of grievances) {
    const riskScore = computeSlaRiskScore(grievance, now);

    if (grievance.slaRiskScore !== riskScore) {
      grievance.slaRiskScore = riskScore;
      await grievance.save();
      updatedCount++;
    }

    if (OPEN_STATUSES.includes(grievance.status) && riskScore >= 1) {
      escalatedCount++;
    }
  }

  console.log(
    `SLA recalculation done: ${updatedCount} updated, ${escalatedCount} at/past deadline`
  );

  return { checked: grievances.length, updated: updatedCount, escalated: escalatedCount };
};

module.exports = { computeSlaRiskScore, withLiveSlaRisk, recalculateSlaRisk };
