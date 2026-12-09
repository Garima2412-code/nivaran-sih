
const Department = require("../models/Department");
const Grievance = require("../models/Grievance");
const asyncHandler = require("../middleware/asyncHandler");
const ApiError = require("../middleware/apiError");

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const createDepartment = asyncHandler(async (req, res) => {
  const { name, category, slaHours, contactEmail } = req.body;

  const existing = await Department.findOne({
    name: { $regex: new RegExp(`^${escapeRegex(name)}$`, "i") },
  });
  if (existing) {
    throw new ApiError(400, "Department already exists");
  }

  const department = await Department.create({
    name,
    category,
    slaHours,
    contactEmail,
  });

  res.status(201).json(department);
});

const getDepartments = asyncHandler(async (req, res) => {
  const departments = await Department.find().sort({ name: 1 });
  res.json(departments);
});

const getDepartmentById = asyncHandler(async (req, res) => {
  const department = await Department.findById(req.params.id);

  if (!department) {
    throw new ApiError(404, "Department not found");
  }

  res.json(department);
});

const updateDepartment = asyncHandler(async (req, res) => {
  const department = await Department.findById(req.params.id);

  if (!department) {
    throw new ApiError(404, "Department not found");
  }

  const { name, category, slaHours, contactEmail } = req.body;

  if (name && name.toLowerCase() !== department.name.toLowerCase()) {
    const existing = await Department.findOne({
      name: { $regex: new RegExp(`^${escapeRegex(name)}$`, "i") },
      _id: { $ne: department._id },
    });

    if (existing) {
      throw new ApiError(400, "Department name already exists");
    }
  }

  if (name !== undefined) department.name = name;
  if (category !== undefined) department.category = category;
  if (slaHours !== undefined) department.slaHours = slaHours;
  if (contactEmail !== undefined) department.contactEmail = contactEmail;

  await department.save();

  res.json(department);
});

const deleteDepartment = asyncHandler(async (req, res) => {
  const department = await Department.findById(req.params.id);

  if (!department) {
    throw new ApiError(404, "Department not found");
  }

  const assignedGrievances = await Grievance.countDocuments({
    department: department._id,
  });

  if (assignedGrievances > 0) {
    throw new ApiError(
      400,
      "Cannot delete department because grievances are assigned to it"
    );
  }

  await department.deleteOne();

  res.json({ message: "Department deleted successfully" });
});

module.exports = {
  createDepartment,
  getDepartments,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
};
