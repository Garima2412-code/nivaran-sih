const asyncHandler = require("../middleware/asyncHandler");
const {
  parseAnalyticsFilters,
  getAnalyticsOverview,
  getRecurringClusters,
} = require("../services/analyticsService");

// @route GET /api/analytics/overview  (officer/admin)
const getOverview = asyncHandler(async (req, res) => {
  const filters = parseAnalyticsFilters(req.query);
  const overview = await getAnalyticsOverview(filters);
  res.json(overview);
});

// @route GET /api/analytics/trends  (officer/admin)
const getTrends = asyncHandler(async (req, res) => {
  const filters = parseAnalyticsFilters(req.query);
  const overview = await getAnalyticsOverview(filters);
  res.json({
    interval: filters.interval,
    filters: overview.filters,
    trends: overview.trends,
  });
});

// @route GET /api/analytics/clusters  (officer/admin)
const getClusters = asyncHandler(async (req, res) => {
  const filters = parseAnalyticsFilters(req.query);
  const result = await getRecurringClusters(filters);
  res.json(result);
});

module.exports = { getOverview, getTrends, getClusters };
