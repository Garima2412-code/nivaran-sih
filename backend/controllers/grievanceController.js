const Grievance = require("../models/Grievance");
const User = require("../models/User");
const Notification = require("../models/Notification");
const generateGrievanceId = require("../services/generateGrievanceId");
const {
  analyzeGrievance,
  transcribeAudio,
  verifyGrievanceImage,
} = require("../services/aiService");
const { matchDepartment } = require("../services/departmentMatcher");
const { computeSlaRiskScore, withLiveSlaRisk } = require("../services/slaService");
const asyncHandler = require("../middleware/asyncHandler");
const ApiError = require("../middleware/apiError");
const Department = require("../models/Department");

const notifyDepartmentHeads = async (departmentId, grievance, message) => {
  if (!departmentId || !grievance) return;
  try {
    const heads = await User.find({
      role: "department_head",
      department: departmentId,
    }).select("_id");
    if (!heads.length) return;
    await Notification.insertMany(
      heads.map((h) => ({
        recipient: h._id,
        department: departmentId,
        grievance: grievance._id,
        grievanceId: grievance.grievanceId,
        title: `New Grievance Assigned: ${grievance.grievanceId}`,
        message: message || `Grievance "${grievance.title}" has been assigned to your department.`,
        type: "assignment",
      }))
    );
  } catch (err) {
    console.warn("Notification dispatch failed:", err.message);
  }
};

const deriveSuggestedAction = (aiResult) => {
  if (!aiResult?.success) return "";
  const cat = String(aiResult.category || "").toLowerCase();
  const prio = String(aiResult.priority || "MEDIUM").toUpperCase();
  const urgency = prio === "CRITICAL" || prio === "HIGH" ? "Immediate field inspection" : "Scheduled inspection";
  if (cat.includes("water")) return `${urgency} and pipeline/supply restoration check.`;
  if (cat.includes("waste") || cat.includes("solid")) return `${urgency} and sanitation clearance dispatch.`;
  if (cat.includes("electric") || cat.includes("light")) return `${urgency} and electrical safety/feeder check.`;
  if (cat.includes("road")) return `${urgency} and civil engineering patching/barricading.`;
  if (cat.includes("sewer") || cat.includes("drain")) return `${urgency} and desilting/drainage clearance.`;
  return `${urgency} by the assigned department team.`;
};

const ALLOWED_STATUS_TRANSITIONS = {
  SUBMITTED: ["ASSIGNED", "IN_PROGRESS"],
  ASSIGNED: ["IN_PROGRESS", "RESOLVED"],
  IN_PROGRESS: ["RESOLVED", "CLOSED"],
  RESOLVED: ["CLOSED", "IN_PROGRESS"],
  CLOSED: [],
};

const normalizePriorityValue = (priority) => {
  const upper = String(priority || "MEDIUM").toUpperCase();
  if (upper === "HIGH" || upper === "CRITICAL") return "High";
  if (upper === "LOW") return "Low";
  return "Medium";
};

// @route POST /api/grievances/analyze
// @desc Analyze a grievance without saving it
const analyzeGrievancePreview = asyncHandler(async (req, res) => {
  const { title, description, location } = req.body;

  if (!description || description.trim().length < 10) {
    throw new ApiError(400, "Please provide a description of at least 10 characters.");
  }

  const combinedText = title && title.trim() ? `${title.trim()}. ${description.trim()}` : description.trim();
  const aiResult = await analyzeGrievance(combinedText, location || {});

  const departmentDoc = await matchDepartment(aiResult);

  res.json({
    ...aiResult,
    department: departmentDoc?.name || aiResult.department || null,
    departmentId: departmentDoc?._id || null,
    slaHours: departmentDoc?.slaHours ?? null,
  });
});

// @route POST /api/grievances  (citizen)
const createGrievance = asyncHandler(async (req, res) => {
  const { title, description, location } = req.body;

  const combinedText = title && title.trim() ? `${title.trim()}. ${description.trim()}` : description.trim();
  const aiResult = await analyzeGrievance(combinedText, location || {});
  const departmentDoc = await matchDepartment(aiResult);

  let attachments = [];
  if (req.file) {
    const recentWithHashes = await Grievance.find({
      "attachments.imageHash": { $exists: true, $ne: "" },
    })
      .select("grievanceId attachments.imageHash attachments.fileHash")
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();

    const existingHashes = [];
    for (const item of recentWithHashes) {
      for (const att of item.attachments || []) {
        if (att.imageHash) {
          existingHashes.push({
            grievance_id: String(item._id),
            grievance_ref: item.grievanceId,
            image_hash: att.imageHash,
            file_hash: att.fileHash || null,
          });
        }
      }
    }

    const imageVerification = await verifyGrievanceImage({
      filePath: req.file.path,
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      category: aiResult.category,
      description,
      existingHashes,
    });

    attachments = [
      {
        url: `/api/uploads/grievances/${req.file.filename}`,
        filename: req.file.filename,
        originalName: req.file.originalname || "",
        mimetype: req.file.mimetype,
        size: req.file.size,
        imageHash: imageVerification.imageHash,
        fileHash: imageVerification.fileHash,
        verification: imageVerification.verification,
      },
    ];
  }

  const now = new Date();
  const initialSlaRisk = computeSlaRiskScore(
    { createdAt: now, status: "SUBMITTED", department: departmentDoc },
    now.getTime()
  );

  const grievance = await Grievance.create({
    grievanceId: generateGrievanceId(),
    citizen: req.user._id,
    title,
    description,
    category: aiResult.success ? (aiResult.category || "Uncategorized") : "Uncategorized",
    department: departmentDoc ? departmentDoc._id : null,
    priority: normalizePriorityValue(aiResult.priority),
    aiSummary: aiResult.success ? aiResult.summary : "",
    aiSuggestedDepartment: aiResult.success ? (departmentDoc?.name || aiResult.department || "") : "",
    aiSuggestedAction: deriveSuggestedAction(aiResult),
    severity: aiResult.success ? String(aiResult.priority || "MEDIUM").toUpperCase() : "",
    duplicateOf: aiResult.duplicateOf,
    slaRiskScore: initialSlaRisk,
    location: location || {},
    attachments,
    statusHistory: [{ status: "SUBMITTED", changedBy: req.user._id }],
  });

  if (departmentDoc) {
    await notifyDepartmentHeads(
      departmentDoc._id,
      grievance,
      `AI-routed grievance "${grievance.title}" (${grievance.priority} priority) was submitted for your department.`
    );
  }

  await grievance.populate("department", "name category slaHours");

  res.status(201).json({
    ...grievance.toObject(),
    aiProcessed: Boolean(aiResult.success),
  });
});

// @route GET /api/grievances/my  (citizen)
const getMyGrievances = asyncHandler(async (req, res) => {
  const grievances = await Grievance.find({ citizen: req.user._id })
    .populate("department", "name category slaHours")
    .sort({ createdAt: -1 });

  res.json(withLiveSlaRisk(grievances));
});

// @route GET /api/grievances/:id
const getGrievanceById = asyncHandler(async (req, res) => {
  const grievance = await Grievance.findById(req.params.id)
    .populate("department", "name category slaHours")
    .populate("citizen", "name email")
    .populate("assignedTo", "name email department")
    .populate("duplicateOf", "grievanceId title status");

  if (!grievance) {
    throw new ApiError(404, "Grievance not found");
  }

  const isOwner = grievance.citizen._id.toString() === req.user._id.toString();
  const isAdminOrOfficer = ["officer", "admin"].includes(req.user.role);
  const isDeptHead = req.user.role === "department_head";

  if (isDeptHead) {
    if (
      !req.user.department ||
      !grievance.department ||
      grievance.department._id.toString() !== req.user.department.toString()
    ) {
      throw new ApiError(403, "Access denied: grievance belongs to another department");
    }
  } else if (!isOwner && !isAdminOrOfficer) {
    throw new ApiError(403, "Access denied");
  }

  res.json(withLiveSlaRisk(grievance));
});

// @route GET /api/grievances  (admin / department_head / officer)
const getAllGrievances = asyncHandler(async (req, res) => {
  const { status, department, priority, imageStatus } = req.query;

  const filter = {};
  if (req.user.role === "department_head") {
    if (!req.user.department) {
      throw new ApiError(403, "Department head account has no assigned department");
    }
    filter.department = req.user.department;
  } else if (department) {
    filter.department = department;
  }

  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (imageStatus === "flagged") {
    filter["attachments.verification.status"] = {
      $in: ["Needs Review", "Potentially Irrelevant"],
    };
  } else if (imageStatus) {
    filter["attachments.verification.status"] = imageStatus;
  }

  const grievances = await Grievance.find(filter)
    .populate("department", "name category slaHours")
    .populate("citizen", "name email")
    .populate("assignedTo", "name email department")
    .sort({ createdAt: -1 });

  res.json(withLiveSlaRisk(grievances));
});
// @route PATCH /api/grievances/:id/status  (admin / department_head / officer)
const updateGrievanceStatus = asyncHandler(async (req, res) => {
  const { status, resolutionNote, progressRemark, actionsTaken } = req.body;

  const grievance = await Grievance.findById(req.params.id).populate(
    "department",
    "name category slaHours"
  );
  if (!grievance) {
    throw new ApiError(404, "Grievance not found");
  }

  if (req.user.role === "department_head") {
    if (
      !req.user.department ||
      !grievance.department ||
      grievance.department._id.toString() !== req.user.department.toString()
    ) {
      throw new ApiError(403, "Access denied: cannot update grievances outside your department");
    }
  }

  if (grievance.status !== status) {
    const allowed = ALLOWED_STATUS_TRANSITIONS[grievance.status] || [];
    if (!allowed.includes(status)) {
      throw new ApiError(
        400,
        `Invalid status transition from ${grievance.status} to ${status}`
      );
    }
    grievance.status = status;
    grievance.statusHistory.push({
      status,
      note: typeof progressRemark === "string" ? progressRemark.trim() : "",
      changedBy: req.user._id,
    });
  }

  if (typeof resolutionNote === "string" && resolutionNote.trim()) {
    grievance.resolutionNote = resolutionNote.trim();
  }
  if (typeof actionsTaken === "string" && actionsTaken.trim()) {
    grievance.actionsTaken = actionsTaken.trim();
  }
  if (typeof progressRemark === "string" && progressRemark.trim()) {
    grievance.progressRemarks.push({
      remark: progressRemark.trim(),
      addedBy: req.user._id,
      addedByName: req.user.name || "Department Head",
    });
  }

  grievance.slaRiskScore = computeSlaRiskScore(grievance);

  await grievance.save();
  await grievance.populate("department", "name category slaHours");
  await grievance.populate("citizen", "name email");
  await grievance.populate("assignedTo", "name email department");

  res.json(grievance);
});

// @route POST /api/grievances/:id/remarks  (admin / department_head / officer)
const addGrievanceRemark = asyncHandler(async (req, res) => {
  const { remark, actionsTaken } = req.body;

  if ((!remark || !remark.trim()) && (!actionsTaken || !actionsTaken.trim())) {
    throw new ApiError(400, "Please provide a progress remark or actions taken.");
  }

  const grievance = await Grievance.findById(req.params.id).populate(
    "department",
    "name category slaHours"
  );
  if (!grievance) {
    throw new ApiError(404, "Grievance not found");
  }

  if (req.user.role === "department_head") {
    if (
      !req.user.department ||
      !grievance.department ||
      grievance.department._id.toString() !== req.user.department.toString()
    ) {
      throw new ApiError(403, "Access denied: cannot update grievances outside your department");
    }
  }

  if (typeof actionsTaken === "string" && actionsTaken.trim()) {
    grievance.actionsTaken = actionsTaken.trim();
  }
  if (typeof remark === "string" && remark.trim()) {
    grievance.progressRemarks.push({
      remark: remark.trim(),
      addedBy: req.user._id,
      addedByName: req.user.name || "Department Head",
    });
  }

  await grievance.save();
  await grievance.populate("department", "name category slaHours");
  await grievance.populate("citizen", "name email");

  res.status(201).json(grievance);
});

// @route PATCH /api/grievances/:id/assign  (admin only)
// @desc Assign a grievance directly to a department
const assignGrievance = asyncHandler(async (req, res) => {
  const deptId = req.body.departmentId || req.body.department;

  const grievance = await Grievance.findById(req.params.id);
  if (!grievance) {
    throw new ApiError(404, "Grievance not found");
  }

  const department = await Department.findById(deptId);
  if (!department) {
    throw new ApiError(404, "Department not found");
  }

  grievance.department = department._id;
  if (!grievance.category || grievance.category === "Uncategorized") {
    grievance.category = department.category || department.name;
  }

  if (grievance.status === "SUBMITTED") {
    grievance.status = "ASSIGNED";
    grievance.statusHistory.push({
      status: "ASSIGNED",
      changedBy: req.user._id,
    });
  }

  grievance.slaRiskScore = computeSlaRiskScore({
    createdAt: grievance.createdAt,
    status: grievance.status,
    department,
  });

  await grievance.save();

  await notifyDepartmentHeads(
    department._id,
    grievance,
    `Admin assigned grievance "${grievance.title}" (${grievance.priority} priority) to ${department.name}.`
  );

  await grievance.populate("department", "name category slaHours");
  await grievance.populate("citizen", "name email");
  await grievance.populate("assignedTo", "name email department");

  res.json({
    message: "Department assigned successfully",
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
  addGrievanceRemark,
  assignGrievance,
  transcribeGrievanceAudio,
  submitGrievanceFeedback,
};