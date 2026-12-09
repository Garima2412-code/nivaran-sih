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

const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .select("name email role department createdAt updatedAt")
    .populate("department", "name category");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  res.json(user);
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("+password");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const { name, email, currentPassword, newPassword } = req.body;

  if (email && email.toLowerCase() !== user.email.toLowerCase()) {
    const existing = await User.findOne({
      email: email.toLowerCase(),
      _id: { $ne: user._id },
    });
    if (existing) {
      throw new ApiError(400, "Email already registered");
    }
    user.email = email.toLowerCase();
  }

  if (name !== undefined) {
    user.name = name;
  }

  if (newPassword) {
    const isMatch = await user.comparePassword(currentPassword || "");
    if (!isMatch) {
      throw new ApiError(400, "Current password is incorrect");
    }
    user.password = newPassword;
  }

  await user.save();

  const updated = await User.findById(user._id)
    .select("name email role department createdAt updatedAt")
    .populate("department", "name category");

  res.json(updated);
});

module.exports = { getOfficers, createOfficer, getProfile, updateProfile };