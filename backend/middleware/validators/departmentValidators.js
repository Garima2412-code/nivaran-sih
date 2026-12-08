
const { body } = require("express-validator");

const createDepartmentValidator = [
  body("name").trim().notEmpty().withMessage("Department name is required"),
  body("category").trim().notEmpty().withMessage("Category is required"),
  body("slaHours")
    .optional()
    .isInt({ min: 1 })
    .withMessage("slaHours must be a positive number"),
  body("contactEmail")
    .optional({ values: "falsy" })
    .trim()
    .isEmail()
    .withMessage("Valid contact email is required"),
];

const updateDepartmentValidator = [
  body("name")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Department name cannot be empty"),
  body("category")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Category cannot be empty"),
  body("slaHours")
    .optional()
    .isInt({ min: 1 })
    .withMessage("slaHours must be a positive number"),
  body("contactEmail")
    .optional({ values: "falsy" })
    .trim()
    .isEmail()
    .withMessage("Valid contact email is required"),
];

module.exports = {
  createDepartmentValidator,
  updateDepartmentValidator,
};
