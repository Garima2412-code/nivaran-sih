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

// @route GET /api/users/department-heads  (admin)
const getDepartmentHeads = asyncHandler(async (req, res) => {
  const heads = await User.find({ role: "department_head" })
    .select("name email role department createdAt")
    .populate("department", "name category slaHours contactEmail")
    .sort({ createdAt: -1 });
  res.json(heads);
});

// @route POST /api/users/department-heads  (admin)
const createDepartmentHead = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const deptId = req.body.departmentId || req.body.department;

  const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
  if (existingUser) {
    throw new ApiError(400, "Email already registered");
  }

  const departmentDoc = await Department.findById(deptId);
  if (!departmentDoc) {
    throw new ApiError(404, "Department not found");
  }

  const head = await User.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    password,
    role: "department_head",
    department: departmentDoc._id,
  });

  await head.populate("department", "name category slaHours contactEmail");

  res.status(201).json({
    message: "Department head account created successfully",
    departmentHead: {
      _id: head._id,
      name: head.name,
      email: head.email,
      role: head.role,
      department: head.department,
      departmentId: departmentDoc._id,
      createdAt: head.createdAt,
    },
  });
});

// @route PATCH /api/users/department-heads/:id  (admin)
const updateDepartmentHead = asyncHandler(async (req, res) => {
  const head = await User.findOne({ _id: req.params.id, role: "department_head" });
  if (!head) {
    throw new ApiError(404, "Department head not found");
  }

  const { name, password } = req.body;
  const deptId = req.body.departmentId || req.body.department;

  if (name) head.name = name.trim();
  if (password && password.length >= 6) head.password = password;

  if (deptId) {
    const departmentDoc = await Department.findById(deptId);
    if (!departmentDoc) {
      throw new ApiError(404, "Department not found");
    }
    head.department = departmentDoc._id;
  }

  await head.save();
  await head.populate("department", "name category slaHours contactEmail");

  res.json({
    message: "Department head updated successfully",
    departmentHead: {
      _id: head._id,
      name: head.name,
      email: head.email,
      role: head.role,
      department: head.department,
      departmentId: head.department?._id || null,
    },
  });
});

// @route DELETE /api/users/department-heads/:id  (admin)
const deleteDepartmentHead = asyncHandler(async (req, res) => {
  const head = await User.findOne({ _id: req.params.id, role: "department_head" });
  if (!head) {
    throw new ApiError(404, "Department head not found");
  }
  await head.deleteOne();
  res.json({ message: "Department head deleted successfully" });
});

// @route GET /api/users/citizens  (admin)
const getCitizens = asyncHandler(async (req, res) => {
  const citizens = await User.find({ role: "citizen" })
    .select("name email role createdAt")
    .sort({ createdAt: -1 });
  res.json(citizens);
});

module.exports = {
  getOfficers,
  createOfficer,
  getDepartmentHeads,
  createDepartmentHead,
  updateDepartmentHead,
  deleteDepartmentHead,
  getCitizens,
};
