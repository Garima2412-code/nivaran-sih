const express = require("express");
const {
  createGrievance,
  analyzeGrievancePreview,
  checkDuplicatePreview,
  transcribeVoiceGrievance,
  getMyGrievances,
  getGrievanceById,
  getAllGrievances,
  updateGrievanceStatus,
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
router.post("/check-duplicate", protect, checkDuplicatePreview);
router.post(
  "/transcribe",
  protect,
  uploadAudio,
  express.raw({
    type: ["audio/*", "application/octet-stream"],
    limit: "12mb",
  }),
  transcribeVoiceGrievance
);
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
router.get("/", protect, authorizeRoles("officer", "admin"), getAllGrievances);

router.post(
  "/:id/feedback",
  protect,
  submitFeedbackValidator,
  validateRequest,
  submitGrievanceFeedback
);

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