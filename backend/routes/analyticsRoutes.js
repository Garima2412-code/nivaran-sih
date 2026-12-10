const express = require("express");
const {
  getOverview,
  getTrends,
  getClusters,
} = require("../controllers/analyticsController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect, authorizeRoles("officer", "admin"));

router.get("/", getOverview);
router.get("/overview", getOverview);
router.get("/trends", getTrends);
router.get("/clusters", getClusters);

module.exports = router;
