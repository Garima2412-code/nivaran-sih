const Grievance = require("../models/Grievance");
const asyncHandler = require("../middleware/asyncHandler");
const { recalculateSlaRisk } = require("../services/slaService");

// @route GET /api/grievances-sla/at-risk  (officer/admin)
// Returns open grievances above a risk threshold or breached/escalated, highest risk first.
const getAtRiskGrievances = asyncHandler(async (req, res) => {
  const threshold = parseFloat(req.query.threshold) || 0.7;

  const grievances = await Grievance.find({
    status: { $in: ["SUBMITTED", "ASSIGNED", "IN_PROGRESS"] },
    $or: [
      { slaRiskScore: { $gte: threshold } },
      { slaStatus: { $in: ["APPROACHING_DEADLINE", "BREACHED", "ESCALATED"] } },
    ],
  })
    .populate("department", "name category slaHours")
    .populate("citizen", "name email")
    .sort({ slaRiskScore: -1, escalatedAt: -1 });

  res.json({ threshold, count: grievances.length, grievances });
});

// @route GET /api/grievances-sla/summary  (officer/admin)
const getSlaSummary = asyncHandler(async (req, res) => {
  const openStatuses = ["SUBMITTED", "ASSIGNED", "IN_PROGRESS"];
  const [summaryRows, escalatedCount] = await Promise.all([
    Grievance.aggregate([
      { $match: { status: { $in: openStatuses } } },
      { $group: { _id: { $ifNull: ["$slaStatus", "WITHIN_SLA"] }, count: { $sum: 1 } } },
    ]),
    Grievance.countDocuments({ isEscalated: true }),
  ]);

  const counts = {
    WITHIN_SLA: 0,
    APPROACHING_DEADLINE: 0,
    BREACHED: 0,
    ESCALATED: 0,
    totalEscalated: escalatedCount,
  };
  for (const row of summaryRows) {
    if (row._id in counts) counts[row._id] = row.count;
  }

  res.json(counts);
});

// @route POST /api/grievances-sla/recalculate  (admin) - manual trigger, useful for demo
const triggerRecalculation = asyncHandler(async (req, res) => {
  const result = await recalculateSlaRisk();
  res.json({ message: "SLA risk recalculated", ...result });
});

module.exports = { getAtRiskGrievances, getSlaSummary, triggerRecalculation };