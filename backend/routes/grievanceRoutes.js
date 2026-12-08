const express = require("express");
const {
  createGrievance,
  analyzeGrievancePreview,
  getMyGrievances,
  getGrievanceById,
  getAllGrievances,
  updateGrievanceStatus,
  assignGrievance,
} = require("../controllers/grievanceController");

const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const {
  createGrievanceValidator,
  updateStatusValidator,
  getGrievanceValidator,
  assignGrievanceValidator,
} = require("../middleware/validators/grievanceValidators");

const validateRequest = require("../middleware/validateRequest");

const router = express.Router();

router.post("/analyze", protect, analyzeGrievancePreview);
router.post("/", protect, createGrievanceValidator, validateRequest, createGrievance);
router.get("/my", protect, getMyGrievances);
router.get("/", protect, authorizeRoles("officer", "admin"), getAllGrievances);

router.patch(
  "/:id/status",
  protect,
  authorizeRoles("officer", "admin"),
  updateStatusValidator,
  validateRequest,
  updateGrievanceStatus
);

router.patch(
  "/:id/assign",
  protect,
  authorizeRoles("officer", "admin"),
  assignGrievanceValidator,
  validateRequest,
  assignGrievance
);

router.get("/:id", protect, getGrievanceValidator, validateRequest, getGrievanceById);

module.exports = router;