const express = require("express");
const asyncHandler = require("../middleware/asyncHandler");
const { protect } = require("../middleware/authMiddleware");
const { getDepartmentNews } = require("../services/newsService");
const Department = require("../models/Department");

const router = express.Router();

// @route GET /api/news
// Returns official government updates filtered for the logged-in user's department (or query param)
router.get(
  "/",
  protect,
  asyncHandler(async (req, res) => {
    let departmentName = req.query.department || "";
    let departmentCategory = req.query.category || "";

    if (req.user.role === "department_head" && req.user.department) {
      const dept = await Department.findById(req.user.department).lean();
      if (dept) {
        departmentName = dept.name;
        departmentCategory = dept.category;
      }
    } else if (req.query.departmentId) {
      const dept = await Department.findById(req.query.departmentId).lean();
      if (dept) {
        departmentName = dept.name;
        departmentCategory = dept.category;
      }
    }

    const result = await getDepartmentNews({ departmentName, departmentCategory });
    res.json({
      departmentName: departmentName || "All Departments",
      ...result,
    });
  })
);

module.exports = router;
