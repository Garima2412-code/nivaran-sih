const asyncHandler = require("../middleware/asyncHandler");
const ApiError = require("../middleware/apiError");
const User = require("../models/User");
const Department = require("../models/Department");

const getOfficers = asyncHandler(async (req, res) => {
  const filter = { role: "officer" };

  if (req.user.role === "officer") {
    filter.department = req.user.department;
  }

  const officers = await User.find(filter)
    .select("name email department")
    .populate("department", "name category")
    .sort({ name: 1 });

  res.json(officers);
});

const createOfficer = asyncHandler(async (req, res) => {
  const { name, email, password, department } = req.body;

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new ApiError(400, "Email already registered");
  }

  const departmentExists = await Department.findById(department);

  if (!departmentExists) {
    throw new ApiError(404, "Department not found");
  }

  const officer = await User.create({
    name,
    email,
    password,
    department,
    role: "officer",
  });

  res.status(201).json({
    message: "Officer created successfully",
    officer: {
      _id: officer._id,
      name: officer.name,
      email: officer.email,
      role: officer.role,
      department: officer.department,
    },
  });
});

module.exports = { getOfficers, createOfficer };