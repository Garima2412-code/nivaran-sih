const express = require("express");
const {
  createGrievance,
  analyzeGrievancePreview,
  getMyGrievances,
  getGrievanceById,
  getAllGrievances,
  updateGrievanceStatus,
  addGrievanceRemark,
  assignGrievance,
  transcribeGrievanceAudio,
  submitGrievanceFeedback,
} = require("../controllers/grievanceController");

const { protect, authorizeRoles } = require("../middleware/authMiddleware");
const {
  uploadGrievancePhoto,
  parseMultipartLocation,
  uploadAudio,
} = require("../middleware/uploadMiddleware");

const {
  createGrievanceValidator,
  updateStatusValidator,
  getGrievanceValidator,
  assignGrievanceValidator,
  submitFeedbackValidator,
} = require("../middleware/validators/grievanceValidators");

const validateRequest = require("../middleware/validateRequest");

const router = express.Router();

router.post("/analyze", protect, analyzeGrievancePreview);
router.post("/transcribe", protect, uploadAudio, transcribeGrievanceAudio);
router.post(
  "/",
  protect,
  uploadGrievancePhoto,
  parseMultipartLocation,
  createGrievanceValidator,
  validateRequest,
  createGrievance
);
router.get("/my", protect, getMyGrievances);
router.get("/", protect, authorizeRoles("officer", "admin", "department_head"), getAllGrievances);

router.post(
  "/:id/feedback",
  protect,
  submitFeedbackValidator,
  validateRequest,
  submitGrievanceFeedback
);

router.post(
  "/:id/remarks",
  protect,
  authorizeRoles("officer", "admin", "department_head"),
  getGrievanceValidator,
  validateRequest,
  addGrievanceRemark
);

router.patch(
  "/:id/status",
  protect,
  authorizeRoles("officer", "admin", "department_head"),
  updateStatusValidator,
  validateRequest,
  updateGrievanceStatus
);

router.patch(
  "/:id/assign",
  protect,
  authorizeRoles("admin"),
  assignGrievanceValidator,
  validateRequest,
  assignGrievance
);

router.get("/:id", protect, getGrievanceValidator, validateRequest, getGrievanceById);

module.exports = router;