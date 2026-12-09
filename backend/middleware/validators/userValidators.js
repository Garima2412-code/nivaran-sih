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

module.exports = { createOfficerValidator };