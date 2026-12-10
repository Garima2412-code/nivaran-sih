const Grievance = require("../models/Grievance");
const User = require("../models/User");
const generateGrievanceId = require("../services/generateGrievanceId");
const { analyzeGrievance, transcribeAudio } = require("../services/aiService");
const asyncHandler = require("../middleware/asyncHandler");
const ApiError = require("../middleware/apiError");
const Department = require("../models/Department");

const CATEGORY_ALIASES = {
  "solid waste management": "Waste Management",
  "electrical maintenance division": "Street Lighting",
  "water supply & sewerage board": "Water Supply",
  "municipal roads & infrastructure office": "Roads",
};

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const normalizePriority = (priority) => {
  const upper = String(priority || "MEDIUM").trim().toUpperCase();
  if (upper === "CRITICAL" || upper === "HIGH") return "High";
  if (upper === "LOW") return "Low";
  return "Medium";
};

const resolveDepartmentDoc = async (aiResult) => {
  const candidates = [aiResult?.department, aiResult?.category]
    .map((v) => (typeof v === "string" ? v.trim() : ""))
    .filter(Boolean);

  for (const candidate of candidates) {
    const alias = CATEGORY_ALIASES[candidate.toLowerCase()];
    const terms = alias ? [candidate, alias] : [candidate];
    for (const term of terms) {
      const regex = new RegExp(`^${escapeRegex(term)}$`, "i");
      const doc = await Department.findOne({
        $or: [{ category: regex }, { name: regex }],
      });
      if (doc) return doc;
    }
  }
  return null;
};

// @route POST /api/grievances/analyze
// @desc Analyze a grievance without saving it
const analyzeGrievancePreview = asyncHandler(async (req, res) => {
  const { description, location } = req.body;

  if (!description || description.trim().length < 10) {
    throw new ApiError(400, "Please provide a description of at least 10 characters.");
  }

  const aiResult = await analyzeGrievance(description, location || {});
  const departmentDoc = await resolveDepartmentDoc(aiResult);

  res.json({
    ...aiResult,
    priority: normalizePriority(aiResult.priority),
    department: departmentDoc ? departmentDoc.name : aiResult.department,
    departmentId: departmentDoc ? departmentDoc._id : null,
    slaHours: departmentDoc?.slaHours ?? null,
  });
});

// @route POST /api/grievances  (citizen)
const createGrievance = asyncHandler(async (req, res) => {
  const { title, description, location } = req.body;

  const aiResult = await analyzeGrievance(description, location || {});
  const departmentDoc = await resolveDepartmentDoc(aiResult);

  const attachments = req.file
    ? [
        {
          url: `/api/uploads/grievances/${req.file.filename}`,
          filename: req.file.filename,
          originalName: req.file.originalname || "",
          mimetype: req.file.mimetype,
          size: req.file.size,
        },
      ]
    : [];

  const grievance = await Grievance.create({
    grievanceId: generateGrievanceId(),
    citizen: req.user._id,
    title,
    description,
    category: aiResult.category,
    department: departmentDoc ? departmentDoc._id : null,
    priority: normalizePriority(aiResult.priority),
    aiSummary: aiResult.summary,
    duplicateOf: Array.isArray(aiResult.duplicateOf) ? aiResult.duplicateOf : [],
    slaRiskScore: typeof aiResult.slaRiskScore === "number" ? aiResult.slaRiskScore : 0,
    location: location || {},
    attachments,
    statusHistory: [{ status: "SUBMITTED", changedBy: req.user._id }],
  });

  await grievance.populate("department", "name category slaHours");

  res.status(201).json({
    ...grievance.toObject(),
    aiProcessed: aiResult.success,
  });
});

// @route GET /api/grievances/my  (citizen)
const getMyGrievances = asyncHandler(async (req, res) => {
  const grievances = await Grievance.find({ citizen: req.user._id })
    .populate("department", "name category")
    .sort({ createdAt: -1 });

  res.json(grievances);
});

// @route GET /api/grievances/:id
const getGrievanceById = asyncHandler(async (req, res) => {
  const grievance = await Grievance.findById(req.params.id)
  .populate("department", "name category")
  .populate("citizen", "name email")
  .populate("assignedTo", "name email department")
  .populate("duplicateOf", "grievanceId title status");

  if (!grievance) {
    throw new ApiError(404, "Grievance not found");
  }

  const isOwner = grievance.citizen._id.toString() === req.user._id.toString();
  const isStaff = ["officer", "admin"].includes(req.user.role);

  if (!isOwner && !isStaff) {
    throw new ApiError(403, "Access denied");
  }

  res.json(grievance);
});

// @route GET /api/grievances  (officer/admin)
const getAllGrievances = asyncHandler(async (req, res) => {
  const { status, department, priority } = req.query;

  const filter = {};
  if (status) filter.status = status;
  if (department) filter.department = department;
  if (priority) filter.priority = priority;

  const grievances = await Grievance.find(filter)
    .populate("department", "name category")
    .populate("citizen", "name email")
    .populate("assignedTo", "name email department")
    .sort({ createdAt: -1 });

  res.json(grievances);
});
// @route PATCH /api/grievances/:id/status  (officer/admin)
const updateGrievanceStatus = asyncHandler(async (req, res) => {
  const { status, resolutionNote } = req.body;

  const grievance = await Grievance.findById(req.params.id);
  if (!grievance) {
    throw new ApiError(404, "Grievance not found");
  }

  grievance.status = status;
  if (resolutionNote) grievance.resolutionNote = resolutionNote;
  grievance.statusHistory.push({ status, changedBy: req.user._id });

  await grievance.save();
  res.json(grievance);
});
// @route PATCH /api/grievances/:id/assign
// @desc Assign a grievance to an officer
const assignGrievance = asyncHandler(async (req, res) => {
  const { assignedTo } = req.body;

  const grievance = await Grievance.findById(req.params.id);

  if (!grievance) {
    throw new ApiError(404, "Grievance not found");
  }

  const officer = await User.findById(assignedTo);

  if (!officer || officer.role !== "officer") {
    throw new ApiError(404, "Valid officer not found");
  }

  if (!grievance.department) {
    throw new ApiError(400, "Grievance has no department assigned");
  }

  // Officers can only manage grievances in their own department.
  if (
    req.user.role === "officer" &&
    (
      !req.user.department ||
      req.user.department.toString() !== grievance.department.toString()
    )
  ) {
    throw new ApiError(403, "You cannot assign grievances outside your department");
  }

  // The assigned officer must belong to the grievance's department.
  if (officer.department?.toString() !== grievance.department.toString()) {
    throw new ApiError(400, "Officer must belong to the grievance department");
  }

  grievance.assignedTo = officer._id;
  grievance.status = "ASSIGNED";
  grievance.statusHistory.push({
    status: "ASSIGNED",
    changedBy: req.user._id,
  });

  await grievance.save();

  await grievance.populate("assignedTo", "name email department");

  res.json({
    message: "Grievance assigned successfully",
    grievance,
  });
});

// @route POST /api/grievances/transcribe  (protected)
// @desc Transcribe a recorded grievance audio clip via the FastAPI AI service
const transcribeGrievanceAudio = asyncHandler(async (req, res) => {
  if (!req.file || !req.file.buffer) {
    throw new ApiError(400, "Please attach an audio recording to transcribe.");
  }

  const result = await transcribeAudio(
    req.file.buffer,
    req.file.originalname,
    req.file.mimetype
  );

  res.json(result);
});

// @route POST /api/grievances/:id/feedback  (citizen owner)
// @desc Submit 1-5 star rating and optional comment after grievance resolution
const submitGrievanceFeedback = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;

  const grievance = await Grievance.findById(req.params.id);
  if (!grievance) {
    throw new ApiError(404, "Grievance not found");
  }

  if (grievance.citizen.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Only the citizen who lodged this grievance can submit feedback.");
  }

  if (!["RESOLVED", "CLOSED"].includes(grievance.status)) {
    throw new ApiError(400, "Feedback can only be submitted after a grievance is resolved or closed.");
  }

  if (grievance.feedback && grievance.feedback.rating != null) {
    throw new ApiError(409, "Feedback has already been submitted for this grievance.");
  }

  grievance.feedback = {
    rating: Number(rating),
    comment: typeof comment === "string" ? comment.trim() : "",
    submittedBy: req.user._id,
    submittedAt: new Date(),
  };

  await grievance.save();

  res.status(201).json({
    message: "Feedback submitted successfully",
    feedback: grievance.feedback,
  });
});

module.exports = {
  createGrievance,
  analyzeGrievancePreview,
  getMyGrievances,
  getGrievanceById,
  getAllGrievances,
  updateGrievanceStatus,
  assignGrievance,
  transcribeGrievanceAudio,
  submitGrievanceFeedback,
};