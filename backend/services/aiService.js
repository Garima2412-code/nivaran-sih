const axios = require("axios");
const ApiError = require("../middleware/apiError");

const AI_BASE_URL =
  process.env.AI_BACKEND_URL || "http://localhost:8000";
const AI_TIMEOUT_MS = Number(process.env.AI_REQUEST_TIMEOUT_MS || 15000);

// Calls the JanSahay FastAPI AI service.
// The AI service is responsible for Gemini-based grievance analysis.
// This Node service normalizes the response so the rest of the
// grievance backend does not need to know the AI implementation details.
const analyzeGrievance = async (description, location = {}, language = null) => {
  try {
    const payload = {
      complaint: description,
    };

    if (language) {
      payload.language = language;
    }

    // Forward location coordinates when available.
    // The AI service can use these for location context.
    if (
      location &&
      typeof location.lat === "number" &&
      typeof location.lng === "number"
    ) {
      payload.latitude = location.lat;
      payload.longitude = location.lng;
    }

    const response = await axios.post(
      `${AI_BASE_URL}/api/ai/analyze`,
      payload,
      {
        timeout: AI_TIMEOUT_MS,
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    const data = response.data || {};

    return {
      success: true,

      // AI classification
      category: data.category || "Uncategorized",
      subCategory: data.sub_category || null,
      department: data.department || null,
      issue: data.issue || "",
      priority: data.priority || "MEDIUM",
      safetyRisk: Boolean(data.safety_risk),
      safetyReason: data.safety_reason || null,

      // AI-generated explanation
      summary: data.summary || "",
      reason: data.reason || "",
      duplicateOf: Array.isArray(data.duplicate_of) ? data.duplicate_of : [],
      slaRiskScore: typeof data.sla_risk_score === "number" ? data.sla_risk_score : 0,

      // Extracted information
      location: data.location || null,
      duration: data.duration || null,
      fieldOrigins: data.field_origins || null,
      isFallback: Boolean(data.is_fallback),

      // AI confidence/language
      confidence:
        typeof data.confidence === "number" ? data.confidence : 0,
      language: data.language || null,
      languageName: data.language_name || null,

      // Additional context returned by JanSahay
      locationContext: data.location_context || null,
    };
  } catch (error) {
    console.error(
      "JanSahay AI backend call failed, using fallback:",
      error.response?.data || error.message
    );

    return {
      success: false,
      category: "Uncategorized",
      subCategory: null,
      department: null,
      issue: "",
      priority: "MEDIUM",
      safetyRisk: false,
      safetyReason: null,
      summary: "",
      reason: "",
      duplicateOf: [],
      slaRiskScore: 0,
      location: null,
      duration: null,
      fieldOrigins: null,
      isFallback: true,
      confidence: 0,
      language: null,
      languageName: null,
      locationContext: null,
    };
  }
};

const checkDuplicate = async (
  description,
  existingComplaints = [],
  metadata = {}
) => {
  try {
    const payload = {
      complaint: description,
      existing_complaints: existingComplaints,
    };
    if (metadata.category) payload.category = metadata.category;
    if (metadata.department) payload.department = metadata.department;
    if (typeof metadata.similarityThreshold === "number") {
      payload.similarity_threshold = metadata.similarityThreshold;
    }

    const response = await axios.post(
      `${AI_BASE_URL}/api/ai/check-duplicate`,
      payload,
      {
        timeout: AI_TIMEOUT_MS,
        headers: { "Content-Type": "application/json" },
      }
    );

    const data = response.data || {};
    return {
      success: true,
      isDuplicate: Boolean(data.is_duplicate),
      similarityScore:
        typeof data.similarity_score === "number" ? data.similarity_score : 0,
      matchedGrievanceId: data.matched_grievance_id || null,
      matchedDescription: data.matched_description || null,
      matchedStatus: data.matched_status || null,
      engineUsed: data.engine_used || "unknown",
      message: data.message || "",
    };
  } catch (error) {
    console.error(
      "JanSahay AI duplicate check failed, skipping without blocking:",
      error.response?.data || error.message
    );
    return {
      success: false,
      isDuplicate: false,
      similarityScore: 0,
      matchedGrievanceId: null,
      matchedDescription: null,
      matchedStatus: null,
      engineUsed: "unavailable",
      message: "Duplicate detection service temporarily unavailable.",
    };
  }
};

const clusterGrievances = async (complaints = [], similarityThreshold = null) => {
  try {
    const payload = { complaints };
    if (typeof similarityThreshold === "number") {
      payload.similarity_threshold = similarityThreshold;
    }

    const response = await axios.post(
      `${AI_BASE_URL}/api/ai/cluster`,
      payload,
      {
        timeout: AI_TIMEOUT_MS,
        headers: { "Content-Type": "application/json" },
      }
    );

    const data = response.data || {};
    return {
      success: true,
      clusters: Array.isArray(data.clusters) ? data.clusters : [],
      unclusteredIds: Array.isArray(data.unclustered_ids)
        ? data.unclustered_ids
        : [],
      engineUsed: data.engine_used || "none",
    };
  } catch (error) {
    console.error(
      "JanSahay AI clustering failed:",
      error.response?.data || error.message
    );
    return {
      success: false,
      clusters: [],
      unclusteredIds: complaints.map((c) => c.id),
      engineUsed: "unavailable",
    };
  }
};

// Forwards a recorded audio buffer to the FastAPI AI transcription endpoint
// (POST /api/ai/transcribe). Accepts either ({ buffer, filename, mimeType })
// or positional (buffer, originalname, mimetype) for full compatibility.
const transcribeAudio = async (
  inputOrBuffer,
  originalnameArg = "recording.webm",
  mimetypeArg = "audio/webm"
) => {
  const isOptionsObj =
    inputOrBuffer &&
    typeof inputOrBuffer === "object" &&
    !Buffer.isBuffer(inputOrBuffer);

  const buffer = isOptionsObj ? inputOrBuffer.buffer : inputOrBuffer;
  const filename =
    (isOptionsObj ? inputOrBuffer.filename : originalnameArg) || "recording.webm";
  const mimeType =
    (isOptionsObj ? inputOrBuffer.mimeType : mimetypeArg) || "audio/webm";

  try {
    const formData = new FormData();
    const blob = new Blob([buffer], { type: mimeType });
    formData.append("file", blob, filename);

    const response = await fetch(`${AI_BASE_URL}/api/ai/transcribe`, {
      method: "POST",
      body: formData,
      signal: AbortSignal.timeout(Math.max(AI_TIMEOUT_MS, 30000)),
    });

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const detail =
        (typeof data?.detail === "string" && data.detail) ||
        (typeof data?.message === "string" && data.message) ||
        "Voice transcription service failed.";
      return {
        success: false,
        statusCode: response.status,
        detail,
      };
    }

    const langCode = data?.language || "en";
    const langName = data?.language_name || "English";
    return {
      success: true,
      transcript: data?.transcript || "",
      language: langCode,
      language_name: langName,
      languageName: langName,
      status: data?.status || "completed",
      confidence: typeof data?.confidence === "number" ? data.confidence : null,
    };
  } catch (error) {
    console.error("JanSahay AI transcription call failed:", error.message);
    return {
      success: false,
      statusCode: 503,
      detail: "Voice transcription service is currently unavailable.",
    };
  }
};

module.exports = {
  analyzeGrievance,
  checkDuplicate,
  clusterGrievances,
  transcribeAudio,
};
