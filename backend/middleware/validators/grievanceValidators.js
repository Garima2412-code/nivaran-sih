const { body, param, query } = require("express-validator");

const createGrievanceValidator = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Title is required")
    .isLength({ max: 150 })
    .withMessage("Title must be under 150 characters"),
  body("description")
    .trim()
    .notEmpty()
    .withMessage("Description is required")
    .isLength({ min: 10 })
    .withMessage("Description must be at least 10 characters"),
  body("location.lat").optional().isFloat().withMessage("Latitude must be a number"),
  body("location.lng").optional().isFloat().withMessage("Longitude must be a number"),
];

const updateStatusValidator = [
  param("id").isMongoId().withMessage("Invalid grievance ID"),
  body("status")
    .isIn(["SUBMITTED", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "CLOSED"])
    .withMessage("Invalid status value"),
];
const assignGrievanceValidator = [
  param("id").isMongoId().withMessage("Invalid grievance ID"),
  body("departmentId")
    .optional()
    .isMongoId()
    .withMessage("A valid department ID is required"),
  body("department")
    .optional()
    .isMongoId()
    .withMessage("A valid department ID is required"),
  body().custom((value) => {
    if (!value?.departmentId && !value?.department) {
      throw new Error("A valid department ID is required");
    }
    return true;
  }),
];

const getGrievanceValidator = [
  param("id").isMongoId().withMessage("Invalid grievance ID"),
];

const submitFeedbackValidator = [
  param("id").isMongoId().withMessage("Invalid grievance ID"),
  body("rating")
    .isInt({ min: 1, max: 5 })
    .withMessage("Rating must be an integer between 1 and 5"),
  body("comment")
    .optional({ values: "falsy" })
    .isString()
    .trim()
    .isLength({ max: 1000 })
    .withMessage("Comment must be under 1000 characters"),
];

module.exports = {
  createGrievanceValidator,
  updateStatusValidator,
  getGrievanceValidator,
  assignGrievanceValidator,
  submitFeedbackValidator,
};