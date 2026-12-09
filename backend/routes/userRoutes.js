const express = require("express");
const { getOfficers } = require("../controllers/userController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");
const { createOfficer } = require("../controllers/userController");
const { createOfficerValidator } = require("../middleware/validators/userValidators");
const validateRequest = require("../middleware/validateRequest");
const router = express.Router();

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