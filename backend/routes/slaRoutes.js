const express = require("express");
const {
  getAtRiskGrievances,
  getSlaSummary,
  triggerRecalculation,
} = require("../controllers/slaController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/at-risk", protect, authorizeRoles("officer", "admin"), getAtRiskGrievances);
router.get("/summary", protect, authorizeRoles("officer", "admin"), getSlaSummary);
router.post("/recalculate", protect, authorizeRoles("admin"), triggerRecalculation);

module.exports = router;