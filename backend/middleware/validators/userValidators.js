const { body, param } = require("express-validator");

const createOfficerValidator = [
  body("name").trim().notEmpty().withMessage("Officer name is required"),
  body("email").trim().isEmail().withMessage("Valid email is required").normalizeEmail(),
  body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
  body("department").isMongoId().withMessage("Valid department ID is required"),
];

const createDepartmentHeadValidator = [
  body("name").trim().notEmpty().withMessage("Department head name is required"),
  body("email").trim().isEmail().withMessage("Valid email is required").normalizeEmail(),
  body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
  body("departmentId").optional().isMongoId().withMessage("Valid department ID is required"),
  body("department").optional().isMongoId().withMessage("Valid department ID is required"),
  body().custom((val) => {
    if (!val?.departmentId && !val?.department) {
      throw new Error("A valid department ID is required");
    }
    return true;
  }),
];

const updateDepartmentHeadValidator = [
  param("id").isMongoId().withMessage("Invalid user ID"),
  body("name").optional().trim().notEmpty().withMessage("Name cannot be empty"),
  body("departmentId").optional().isMongoId().withMessage("Valid department ID is required"),
  body("department").optional().isMongoId().withMessage("Valid department ID is required"),
];

module.exports = {
  createOfficerValidator,
  createDepartmentHeadValidator,
  updateDepartmentHeadValidator,
};
