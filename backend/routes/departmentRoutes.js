
const express = require("express");

const {
  createDepartment,
  getDepartments,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
} = require("../controllers/departmentController");

const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const {
  createDepartmentValidator,
  updateDepartmentValidator,
} = require("../middleware/validators/departmentValidators");

const validateRequest = require("../middleware/validateRequest");

const router = express.Router();

router.get("/", getDepartments);
router.get("/:id", getDepartmentById);

router.post(
  "/",
  protect,
  authorizeRoles("admin"),
  createDepartmentValidator,
  validateRequest,
  createDepartment
);

router.patch(
  "/:id",
  protect,
  authorizeRoles("admin"),
  updateDepartmentValidator,
  validateRequest,
  updateDepartment
);

router.delete(
  "/:id",
  protect,
  authorizeRoles("admin"),
  deleteDepartment
);

module.exports = router;
