const Grievance = require("../models/Grievance");
const User = require("../models/User");
const generateGrievanceId = require("../services/generateGrievanceId");
const {
  analyzeGrievance,
  checkDuplicate,
  transcribeAudio,
} = require("../services/aiService");
const {
  extractAudioFromRequest,
  validateAudioPayload,
} = require("../services/multipartAudioParser");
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

// Lightweight Node-side safety fallback when Python AI service is unreachable
const evaluateNodeSafetyFallback = (description = "") => {
  const text = String(description || "").toLowerCase();
  const negated = /\b(?:no|not|never|without|false alarm|already fixed|already resolved)\b/;

  const hazardRules = [
    { re: /\b(?:exposed|live|naked|hanging)\s+(?:electric(?:al)?\s+)?wires?\b|\belectrocut/, reason: "Safety hazard detected: exposed or live electrical wire." },
    { re: /\bfallen\s+electric(?:al|ity)?\s+pole\b|\bfallen\s+power\s+line\b/, reason: "Safety hazard detected: fallen electrical pole or power line." },
    { re: /\bopen\s+manhole\b|\buncovered\s+manhole\b/, reason: "Safety hazard detected: open or uncovered manhole." },
    { re: /\bcontaminat(?:ed|ion)\s+(?:drinking\s+)?water\b/, reason: "Safety hazard detected: water contamination risk." },
    { re: /\bgas\s+leak(?:age)?\b|\bfire\s+hazard\b/, reason: "Safety hazard detected: gas leak or fire hazard." },
    { re: /\bcollapsed\s+(?:building|wall|bridge|road)\b|\bstructural\s+(?:damage|collapse)\b|\bsinkhole\b/, reason: "Safety hazard detected: structural or severe road collapse." },
  ];

  for (const rule of hazardRules) {
    const m = rule.re.exec(text);
    if (m) {
      const prefix = text.slice(Math.max(0, m.index - 35), m.index);
      if (!negated.test(prefix)) {
        return { isSafetyRisk: true, reason: rule.reason };
      }
    }
  }
  return { isSafetyRisk: false, reason: "" };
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

// Helper to fetch bounded candidate grievances for duplicate comparison
const findDuplicateCandidates = async ({ departmentDoc, category }) => {
  const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  const query = { createdAt: { $gte: ninetyDaysAgo } };

  if (departmentDoc?._id) {
    query.$or = [{ department: departmentDoc._id }];
    if (category && category !== "Uncategorized") {
      query.$or.push({ category });
    }
  } else if (category && category !== "Uncategorized") {
    query.category = category;
  }

  return Grievance.find(query)
    .select("grievanceId description category department status location")
    .populate("department", "name")
    .sort({ createdAt: -1 })
    .limit(100);
};

// @route POST /api/grievances/transcribe  (protected)
// @desc Transcribe a spoken grievance audio file and detect its language
const transcribeVoiceGrievance = asyncHandler(async (req, res) => {
  let audioPayload;

  if (req.file) {
    if (!req.file.buffer || req.file.buffer.length === 0) {
      throw new ApiError(400, "Please attach an audio recording to transcribe.");
    }
    const rawMime = String(req.file.mimetype || "")
      .split(";")[0]
      .trim()
      .toLowerCase();
    const normalizedMime = rawMime === "video/webm" ? "audio/webm" : rawMime;
    const resolvedMime = validateAudioPayload({
      buffer: req.file.buffer,
      filename: req.file.originalname,
      mimeType: normalizedMime,
    });
    audioPayload = {
      buffer: req.file.buffer,
      filename: req.file.originalname || "recording.webm",
      mimeType: resolvedMime,
    };
  } else {
    audioPayload = extractAudioFromRequest(req);
  }

  const result = await transcribeAudio(audioPayload);

  if (!result.success) {
    throw new ApiError(result.statusCode || 503, result.detail);
  }

  res.json({
    transcript: result.transcript,
    language: result.language,
    language_name: result.language_name,
    languageName: result.languageName,
    status: result.status,
    confidence: result.confidence,
  });
});

// Backwards-compatible alias for P2 route/controller naming
const transcribeGrievanceAudio = transcribeVoiceGrievance;

// @route POST /api/grievances/check-duplicate
// @desc Check whether a grievance description is a semantic duplicate of existing records
const checkDuplicatePreview = asyncHandler(async (req, res) => {
  const { description, category, department } = req.body;

  if (!description || description.trim().length < 5) {
    throw new ApiError(400, "Please provide a description of at least 5 characters.");
  }

  const departmentDoc =
    department || category
      ? await resolveDepartmentDoc({ department, category })
      : null;

  const candidates = await findDuplicateCandidates({
    departmentDoc,
    category: category || departmentDoc?.category,
  });

  const existingPayload = candidates.map((g) => ({
    id: g.grievanceId,
    text: g.description,
    category: g.category,
    department: g.department?.name || null,
    status: g.status,
    location: g.location?.address || null,
  }));

  const dupResult = await checkDuplicate(description.trim(), existingPayload, {
    category: category || departmentDoc?.category,
    department: departmentDoc?.name || department,
  });

  res.json(dupResult);
});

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

  // Determine safety-based priority escalation (AI safety result + Node fallback guard)
  let finalPriority = normalizePriority(aiResult.priority);
  let safetyRisk = Boolean(aiResult.safetyRisk);
  let escalationReason = aiResult.safetyReason || "";

  if (!aiResult.success) {
    const nodeSafety = evaluateNodeSafetyFallback(description);
    if (nodeSafety.isSafetyRisk) {
      safetyRisk = true;
      escalationReason = nodeSafety.reason;
      finalPriority = "High";
    }
  }

  const now = new Date();
  const slaHours = departmentDoc?.slaHours || 72;
  const slaDueAt = new Date(now.getTime() + slaHours * 60 * 60 * 1000);

  const isSafetyEscalated = Boolean(safetyRisk);
  if (isSafetyEscalated && finalPriority !== "High") {
    finalPriority = "High";
  }

  const escalationHistory = [];
  if (isSafetyEscalated) {
    escalationHistory.push({
      level: 1,
      triggerType: "SAFETY",
      reason: escalationReason || "Public safety hazard detected during triage.",
      previousPriority: normalizePriority(aiResult.priority),
      newPriority: finalPriority,
      triggeredAt: now,
      triggeredBy: null,
    });
  }

  // Run duplicate detection against recent relevant grievances
  const candidates = await findDuplicateCandidates({
    departmentDoc,
    category: aiResult.category,
  });
  const candidateByGrievanceId = new Map(
    candidates.map((c) => [c.grievanceId, c])
  );
  const existingPayload = candidates.map((c) => ({
    id: c.grievanceId,
    text: c.description,
    category: c.category,
    department: c.department?.name || null,
    status: c.status,
    location: c.location?.address || null,
  }));

  const dupResult = await checkDuplicate(description, existingPayload, {
    category: aiResult.category,
    department: departmentDoc?.name || aiResult.department,
  });

  const duplicateIds = Array.isArray(aiResult.duplicateOf)
    ? [...aiResult.duplicateOf]
    : [];
  if (dupResult.isDuplicate && dupResult.matchedGrievanceId) {
    const matchedDoc = candidateByGrievanceId.get(dupResult.matchedGrievanceId);
    if (
      matchedDoc &&
      !duplicateIds.some((id) => id.toString() === matchedDoc._id.toString())
    ) {
      duplicateIds.push(matchedDoc._id);
    }
  }

  const validatedConfidence =
    typeof aiResult.confidence === "number" && !Number.isNaN(aiResult.confidence)
      ? Math.max(0, Math.min(1, aiResult.confidence))
      : 0;

  const grievance = await Grievance.create({
    grievanceId: generateGrievanceId(),
    citizen: req.user._id,
    title,
    description,
    category: aiResult.category || "Uncategorized",
    department: departmentDoc ? departmentDoc._id : null,
    priority: finalPriority,
    aiSummary: aiResult.summary || "",
    aiConfidence: validatedConfidence,
    aiMetadata: {
      issue: aiResult.issue || "",
      location: aiResult.location || null,
      duration: aiResult.duration || null,
      subCategory: aiResult.subCategory || null,
      isFallback: Boolean(aiResult.isFallback),
      fieldOrigins: aiResult.fieldOrigins || null,
    },
    duplicateOf: duplicateIds,
    slaRiskScore: typeof aiResult.slaRiskScore === "number" ? aiResult.slaRiskScore : 0,
    slaDueAt,
    slaStatus: "WITHIN_SLA",
    safetyRisk,
    isEscalated: isSafetyEscalated,
    escalatedAt: isSafetyEscalated ? now : null,
    escalationLevel: isSafetyEscalated ? 1 : 0,
    escalationReason: isSafetyEscalated ? escalationReason : "",
    escalationHistory,
    location: location || {},
    attachments,
    statusHistory: [{ status: "SUBMITTED", changedBy: req.user._id }],
  });

  await grievance.populate("department", "name category slaHours");
  await grievance.populate("duplicateOf", "grievanceId title status");

  res.status(201).json({
    ...grievance.toObject(),
    aiProcessed: aiResult.success,
    duplicateDetection: dupResult,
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
  if ((status === "RESOLVED" || status === "CLOSED") && !grievance.resolvedAt) {
    grievance.resolvedAt = new Date();
  }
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
  checkDuplicatePreview,
  transcribeVoiceGrievance,
  getMyGrievances,
  getGrievanceById,
  getAllGrievances,
  updateGrievanceStatus,
  assignGrievance,
  transcribeGrievanceAudio,
  submitGrievanceFeedback,
};