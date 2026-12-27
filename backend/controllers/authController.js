const User = require("../models/User");
const generateToken = require("../services/generateToken");
const asyncHandler = require("../middleware/asyncHandler");
const ApiError = require("../middleware/apiError");

const formatAuthUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  department: user.department || null,
  departmentId: user.department?._id || user.department || null,
});

const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(400, "Email already registered");
  }

  const user = await User.create({ name, email, password, role: "citizen" });

  res.status(201).json({
    ...formatAuthUser(user),
    token: generateToken(user._id, user.role),
  });
});

const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email })
    .select("+password")
    .populate("department", "name category slaHours contactEmail");

  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, "Invalid email or password");
  }

  if (user.role === "department_head" && !user.department) {
    throw new ApiError(
      403,
      "Department head account is not linked to any department. Contact an administrator."
    );
  }

  res.json({
    ...formatAuthUser(user),
    token: generateToken(user._id, user.role),
  });
});

const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate(
    "department",
    "name category slaHours contactEmail"
  );
  if (!user) {
    throw new ApiError(404, "User not found");
  }
  res.json(formatAuthUser(user));
});

module.exports = { registerUser, loginUser, getMe };
