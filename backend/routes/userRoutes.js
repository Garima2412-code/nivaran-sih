const express = require("express");
const {
  getOfficers,
  createOfficer,
  getDepartmentHeads,
  createDepartmentHead,
  updateDepartmentHead,
  deleteDepartmentHead,
  getCitizens,
} = require("../controllers/userController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");
const {
  createOfficerValidator,
  createDepartmentHeadValidator,
  updateDepartmentHeadValidator,
} = require("../middleware/validators/userValidators");
const validateRequest = require("../middleware/validateRequest");

const router = express.Router();

router.get("/officers", protect, authorizeRoles("officer", "admin"), getOfficers);
router.post(
  "/officers",
  protect,
  authorizeRoles("admin"),
  createOfficerValidator,
  validateRequest,
  createOfficer
);

router.get("/department-heads", protect, authorizeRoles("admin"), getDepartmentHeads);
router.post(
  "/department-heads",
  protect,
  authorizeRoles("admin"),
  createDepartmentHeadValidator,
  validateRequest,
  createDepartmentHead
);
router.patch(
  "/department-heads/:id",
  protect,
  authorizeRoles("admin"),
  updateDepartmentHeadValidator,
  validateRequest,
  updateDepartmentHead
);
router.delete(
  "/department-heads/:id",
  protect,
  authorizeRoles("admin"),
  deleteDepartmentHead
);

router.get("/citizens", protect, authorizeRoles("admin"), getCitizens);

module.exports = router;
