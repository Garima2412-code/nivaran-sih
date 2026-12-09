const { body } = require("express-validator");

const createOfficerValidator = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Officer name is required"),

  body("email")
    .trim()
    .isEmail()
    .withMessage("Valid email is required")
    .normalizeEmail(),

  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),

  body("department")
    .isMongoId()
    .withMessage("Valid department ID is required"),
];

const updateProfileValidator = [
  body("name")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Name cannot be empty")
    .isLength({ max: 100 })
    .withMessage("Name must be under 100 characters"),
  body("email")
    .optional()
    .trim()
    .isEmail()
    .withMessage("Valid email is required")
    .normalizeEmail(),
  body("newPassword")
    .optional({ values: "falsy" })
    .isLength({ min: 6 })
    .withMessage("New password must be at least 6 characters"),
  body("currentPassword")
    .if(body("newPassword").notEmpty())
    .notEmpty()
    .withMessage("Current password is required to set a new password"),
];

module.exports = { createOfficerValidator, updateProfileValidator };