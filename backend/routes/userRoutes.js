const express = require("express");
const {
  getOfficers,
  createOfficer,
  getProfile,
  updateProfile,
} = require("../controllers/userController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");
const {
  createOfficerValidator,
  updateProfileValidator,
} = require("../middleware/validators/userValidators");
const validateRequest = require("../middleware/validateRequest");
const router = express.Router();

router.get("/profile", protect, getProfile);
router.patch("/profile", protect, updateProfileValidator, validateRequest, updateProfile);

router.get(
  "/officers",
  protect,
  authorizeRoles("officer", "admin"),
  getOfficers
);
router.post(
  "/officers",
  protect,
  authorizeRoles("admin"),
  createOfficerValidator,
  validateRequest,
  createOfficer
);

module.exports = router;