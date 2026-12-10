const mongoose = require("mongoose");
const Grievance = require("../models/Grievance");
const ApiError = require("../middleware/apiError");
const { clusterGrievances } = require("./aiService");

const OPEN_STATUSES = ["SUBMITTED", "ASSIGNED", "IN_PROGRESS"];
const RESOLVED_STATUSES = ["RESOLVED", "CLOSED"];
const VALID_INTERVALS = new Set(["day", "week", "month"]);

const DATE_FORMAT_BY_INTERVAL = {
  day: "%Y-%m-%d",
  week: "%G-W%V",
  month: "%Y-%m",
};

/**
 * Validates and builds MongoDB $match criteria from analytics query parameters.
 */
const parseAnalyticsFilters = (query = {}) => {
  const { startDate, endDate, department, interval = "day", threshold } = query;
  const matchStage = {};

  if (department !== undefined && department !== "") {
    if (!mongoose.Types.ObjectId.isValid(department)) {
      throw new ApiError(400, "Invalid department ID filter.");
    }
    matchStage.department = new mongoose.Types.ObjectId(department);
  }

  let parsedStart = null;
  let parsedEnd = null;

  if (startDate !== undefined && startDate !== "") {
    parsedStart = new Date(startDate);
    if (Number.isNaN(parsedStart.getTime())) {
      throw new ApiError(400, "Invalid startDate query parameter.");
    }
  }

  if (endDate !== undefined && endDate !== "") {
    parsedEnd = new Date(endDate);
    if (Number.isNaN(parsedEnd.getTime())) {
      throw new ApiError(400, "Invalid endDate query parameter.");
    }
    // If date-only string YYYY-MM-DD was given, include full day
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(endDate).trim())) {
      parsedEnd.setUTCHours(23, 59, 59, 999);
    }
  }

  if (parsedStart && parsedEnd && parsedStart > parsedEnd) {
    throw new ApiError(400, "startDate must be earlier than or equal to endDate.");
  }

  if (parsedStart || parsedEnd) {
    matchStage.createdAt = {};
    if (parsedStart) matchStage.createdAt.$gte = parsedStart;
    if (parsedEnd) matchStage.createdAt.$lte = parsedEnd;
  }

  const normalizedInterval = String(interval || "day").toLowerCase();
  if (!VALID_INTERVALS.has(normalizedInterval)) {
    throw new ApiError(400, "Invalid interval. Allowed values: day, week, month.");
  }

  let parsedThreshold = null;
  if (threshold !== undefined && threshold !== "") {
    parsedThreshold = Number(threshold);
    if (Number.isNaN(parsedThreshold) || parsedThreshold < 0 || parsedThreshold > 1) {
      throw new ApiError(400, "Invalid threshold. Must be a number between 0 and 1.");
    }
  }

  return {
    matchStage,
    interval: normalizedInterval,
    threshold: parsedThreshold,
    appliedFilters: {
      startDate: parsedStart ? parsedStart.toISOString() : null,
      endDate: parsedEnd ? parsedEnd.toISOString() : null,
      department: department || null,
      interval: normalizedInterval,
    },
  };
};

/**
 * Formats raw MongoDB $facet output into consistent JSON, handling empty DB cleanly.
 */
const formatOverviewResult = (facetDoc = {}, appliedFilters = {}) => {
  const totalsRow = facetDoc.totals?.[0] || {};
  const byDepartment = (facetDoc.byDepartment || []).map((row) => ({
    departmentId: row.departmentId || null,
    departmentName: row.departmentName || "Unassigned",
    category: row.category || "Uncategorized",
    count: row.count || 0,
    pending: row.pending || 0,
    resolved: row.resolved || 0,
    escalated: row.escalated || 0,
  }));

  const byStatus = (facetDoc.byStatus || []).map((row) => ({
    status: row._id || "UNKNOWN",
    count: row.count || 0,
  }));

  const byPriority = (facetDoc.byPriority || []).map((row) => ({
    priority: row._id || "Medium",
    count: row.count || 0,
  }));

  const trends = (facetDoc.trends || []).map((row) => ({
    period: row._id,
    total: row.total || 0,
    resolved: row.resolved || 0,
    pending: row.pending || 0,
  }));

  const recurringLinkedCount = totalsRow.recurringLinkedCount || 0;

  return {
    totals: {
      total: totalsRow.total || 0,
      resolved: totalsRow.resolved || 0,
      pending: totalsRow.pending || 0,
      overdue: totalsRow.overdue || 0,
      escalated: totalsRow.escalated || 0,
      safetyEscalated: totalsRow.safetyEscalated || 0,
      recurring: recurringLinkedCount,
    },
    byDepartment,
    byStatus,
    byPriority,
    recurring: {
      linkedDuplicatesCount: recurringLinkedCount,
    },
    trends,
    filters: appliedFilters,
  };
};

/**
 * Computes full analytics overview via a single MongoDB aggregation pipeline.
 */
const getAnalyticsOverview = async (filters, now = new Date()) => {
  const { matchStage, interval, appliedFilters } = filters;
  const dateFormat = DATE_FORMAT_BY_INTERVAL[interval] || "%Y-%m-%d";

  const overdueCondition = {
    $and: [
      { $in: ["$status", OPEN_STATUSES] },
      {
        $or: [
          { $gte: [{ $ifNull: ["$slaRiskScore", 0] }, 1] },
          { $in: ["$slaStatus", ["BREACHED", "ESCALATED"]] },
          {
            $and: [
              { $ne: ["$slaDueAt", null] },
              { $lte: ["$slaDueAt", now] },
            ],
          },
        ],
      },
    ],
  };

  const pipeline = [
    ...(Object.keys(matchStage).length > 0 ? [{ $match: matchStage }] : []),
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              resolved: {
                $sum: { $cond: [{ $in: ["$status", RESOLVED_STATUSES] }, 1, 0] },
              },
              pending: {
                $sum: { $cond: [{ $in: ["$status", OPEN_STATUSES] }, 1, 0] },
              },
              overdue: { $sum: { $cond: [overdueCondition, 1, 0] } },
              escalated: {
                $sum: {
                  $cond: [
                    {
                      $or: [
                        { $eq: ["$isEscalated", true] },
                        { $eq: ["$slaStatus", "ESCALATED"] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
              safetyEscalated: {
                $sum: { $cond: [{ $eq: ["$safetyRisk", true] }, 1, 0] },
              },
              recurringLinkedCount: {
                $sum: {
                  $cond: [
                    { $gt: [{ $size: { $ifNull: ["$duplicateOf", []] } }, 0] },
                    1,
                    0,
                  ],
                },
              },
            },
          },
        ],
        byStatus: [
          { $group: { _id: "$status", count: { $sum: 1 } } },
          { $sort: { count: -1, _id: 1 } },
        ],
        byPriority: [
          { $group: { _id: "$priority", count: { $sum: 1 } } },
          { $sort: { count: -1, _id: 1 } },
        ],
        byDepartment: [
          {
            $group: {
              _id: "$department",
              count: { $sum: 1 },
              pending: {
                $sum: { $cond: [{ $in: ["$status", OPEN_STATUSES] }, 1, 0] },
              },
              resolved: {
                $sum: { $cond: [{ $in: ["$status", RESOLVED_STATUSES] }, 1, 0] },
              },
              escalated: {
                $sum: {
                  $cond: [
                    {
                      $or: [
                        { $eq: ["$isEscalated", true] },
                        { $eq: ["$slaStatus", "ESCALATED"] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
            },
          },
          {
            $lookup: {
              from: "departments",
              localField: "_id",
              foreignField: "_id",
              as: "dept",
            },
          },
          {
            $unwind: {
              path: "$dept",
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $project: {
              _id: 0,
              departmentId: "$_id",
              departmentName: { $ifNull: ["$dept.name", "Unassigned"] },
              category: { $ifNull: ["$dept.category", "Uncategorized"] },
              count: 1,
              pending: 1,
              resolved: 1,
              escalated: 1,
            },
          },
          { $sort: { count: -1, departmentName: 1 } },
        ],
        trends: [
          {
            $group: {
              _id: {
                $dateToString: { format: dateFormat, date: "$createdAt" },
              },
              total: { $sum: 1 },
              resolved: {
                $sum: { $cond: [{ $in: ["$status", RESOLVED_STATUSES] }, 1, 0] },
              },
              pending: {
                $sum: { $cond: [{ $in: ["$status", OPEN_STATUSES] }, 1, 0] },
              },
            },
          },
          { $sort: { _id: 1 } },
        ],
      },
    },
  ];

  const [facetDoc] = await Grievance.aggregate(pipeline);
  return formatOverviewResult(facetDoc || {}, appliedFilters);
};

/**
 * Fetches bounded grievance records from MongoDB and delegates recurring issue
 * clustering to the FastAPI AI clustering engine.
 */
const getRecurringClusters = async (filters) => {
  const { matchStage, threshold, appliedFilters } = filters;

  const docs = await Grievance.find(matchStage)
    .select("grievanceId title description category department status location createdAt")
    .populate("department", "name")
    .sort({ createdAt: -1 })
    .limit(200);

  if (!docs || docs.length === 0) {
    return {
      totalAnalyzed: 0,
      clusterCount: 0,
      recurringGrievanceCount: 0,
      unclusteredCount: 0,
      engineUsed: "none",
      clusters: [],
      unclusteredIds: [],
      filters: appliedFilters,
    };
  }

  const complaintInputs = docs.map((g) => ({
    id: g.grievanceId,
    text: g.description || g.title,
    category: g.category || null,
    department: g.department?.name || null,
    location: g.location?.address || null,
  }));

  const aiClusterResult = await clusterGrievances(complaintInputs, threshold);
  const clusters = Array.isArray(aiClusterResult.clusters)
    ? aiClusterResult.clusters
    : [];
  const recurringGrievanceCount = clusters.reduce(
    (sum, c) => sum + (c.count || c.grievance_ids?.length || 0),
    0
  );

  return {
    totalAnalyzed: docs.length,
    clusterCount: clusters.length,
    recurringGrievanceCount,
    unclusteredCount: (aiClusterResult.unclusteredIds || []).length,
    engineUsed: aiClusterResult.engineUsed || "none",
    clusters,
    unclusteredIds: aiClusterResult.unclusteredIds || [],
    filters: appliedFilters,
  };
};

module.exports = {
  parseAnalyticsFilters,
  formatOverviewResult,
  getAnalyticsOverview,
  getRecurringClusters,
};
