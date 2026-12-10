const axios = require("axios");
const ApiError = require("../middleware/apiError");

const AI_BASE_URL =
  process.env.AI_BACKEND_URL || "http://localhost:8000";

// Calls the JanSahay FastAPI AI service.
// The AI service is responsible for Gemini-based grievance analysis.
// This Node service normalizes the response so the rest of the
// grievance backend does not need to know the AI implementation details.
const analyzeGrievance = async (description, location = {}) => {
  try {
    const payload = {
      complaint: description,
    };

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
        timeout: 15000,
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

      // AI-generated explanation
      summary: data.summary || "",
      reason: data.reason || "",
      duplicateOf: Array.isArray(data.duplicate_of) ? data.duplicate_of : [],
      slaRiskScore: typeof data.sla_risk_score === "number" ? data.sla_risk_score : 0,

      // Extracted information
      location: data.location || null,
      duration: data.duration || null,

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
      summary: "",
      reason: "",
      duplicateOf: [],
      slaRiskScore: 0,
      location: null,
      duration: null,
      confidence: 0,
      language: null,
      languageName: null,
      locationContext: null,
    };
  }
};

// Forwards a recorded audio buffer to the FastAPI AI transcription endpoint
// (POST /api/ai/transcribe) and returns { language, language_name, transcript }.
const transcribeAudio = async (buffer, originalname = "recording.webm", mimetype = "audio/webm") => {
  const formData = new FormData();
  const blob = new Blob([buffer], { type: mimetype || "audio/webm" });
  formData.append("file", blob, originalname || "recording.webm");

  let response;
  try {
    response = await fetch(`${AI_BASE_URL}/api/ai/transcribe`, {
      method: "POST",
      body: formData,
      signal: AbortSignal.timeout(30000),
    });
  } catch (error) {
    console.error("JanSahay AI transcription request failed:", error.message);
    throw new ApiError(503, "AI transcription service is currently unavailable.");
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const detail =
      (typeof data?.detail === "string" && data.detail) ||
      (typeof data?.message === "string" && data.message) ||
      "Transcription service failed.";
    throw new ApiError(response.status, detail);
  }

  return data;
};

module.exports = { analyzeGrievance, transcribeAudio };