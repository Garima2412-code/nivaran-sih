const fs = require("fs");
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

// Forwards an uploaded grievance photo to FastAPI (/api/ai/verify-image).
// Never throws on AI service errors so citizen grievance submission is never blocked.
const verifyGrievanceImage = async ({
  filePath,
  originalname = "photo.jpg",
  mimetype = "image/jpeg",
  category = "Uncategorized",
  description = "",
  existingHashes = [],
}) => {
  const buildFallback = (reason) => ({
    imageHash: "",
    fileHash: "",
    verification: {
      status: "Needs Review",
      summary: "Automated image verification is currently unavailable; flagged for manual staff review.",
      reasons: [reason],
      relevance: {
        status: "uncertain",
        confidence: 0,
        reason,
        detectedScene: null,
      },
      duplicate: {
        isDuplicate: false,
        matchedGrievanceId: null,
        matchedGrievanceRef: null,
        similarityScore: 0,
        hammingDistance: null,
      },
      authenticity: {
        assessment: "uncertain_signals",
        isUncertain: true,
        disclaimer:
          "Automated authenticity checks are uncertain estimates, not definitive proof of manipulation or AI generation.",
        note: "Authenticity could not be evaluated because the AI verification service was unavailable.",
        signals: [],
      },
      metadata: {
        hasExif: false,
        captureDate: null,
        gps: { lat: null, lng: null },
        cameraMake: null,
        cameraModel: null,
        software: null,
        width: null,
        height: null,
        format: null,
        note: "Metadata not checked because the AI verification service was unavailable.",
      },
      engineUsed: "unavailable-fallback",
      checkedAt: new Date(),
    },
  });

  try {
    const buffer = await fs.promises.readFile(filePath);
    const formData = new FormData();
    const blob = new Blob([buffer], { type: mimetype || "image/jpeg" });
    formData.append("file", blob, originalname || "photo.jpg");
    formData.append("category", category || "Uncategorized");
    formData.append("description", description || "");
    formData.append("existing_hashes", JSON.stringify(existingHashes || []));

    const response = await fetch(`${AI_BASE_URL}/api/ai/verify-image`, {
      method: "POST",
      body: formData,
      signal: AbortSignal.timeout(20000),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      console.warn(
        `JanSahay AI image verification returned ${response.status}: ${errText}`
      );
      return buildFallback("AI image verification service returned an error.");
    }

    const data = await response.json();
    const rel = data.relevance || {};
    const dup = data.duplicate || {};
    const auth = data.authenticity || {};
    const meta = data.metadata || {};

    return {
      imageHash: dup.image_hash || "",
      fileHash: dup.file_hash || "",
      verification: {
        status: data.status || "Needs Review",
        summary: data.summary || "",
        reasons: Array.isArray(data.reasons) ? data.reasons : [],
        relevance: {
          status: rel.status || "uncertain",
          confidence: typeof rel.confidence === "number" ? rel.confidence : 0,
          reason: rel.reason || "",
          detectedScene: rel.detected_scene ?? null,
        },
        duplicate: {
          isDuplicate: Boolean(dup.is_duplicate),
          matchedGrievanceId: dup.matched_grievance_id ?? null,
          matchedGrievanceRef: dup.matched_grievance_ref ?? null,
          similarityScore:
            typeof dup.similarity_score === "number" ? dup.similarity_score : 0,
          hammingDistance:
            typeof dup.hamming_distance === "number" ? dup.hamming_distance : null,
        },
        authenticity: {
          assessment: auth.assessment || "uncertain_signals",
          isUncertain: auth.is_uncertain !== false,
          disclaimer:
            auth.disclaimer ||
            "Automated authenticity checks are uncertain estimates, not definitive proof of manipulation or AI generation.",
          note: auth.note || "",
          signals: Array.isArray(auth.signals) ? auth.signals : [],
        },
        metadata: {
          hasExif: Boolean(meta.has_exif),
          captureDate: meta.capture_date ?? null,
          gps: {
            lat: typeof meta.gps?.lat === "number" ? meta.gps.lat : null,
            lng: typeof meta.gps?.lng === "number" ? meta.gps.lng : null,
          },
          cameraMake: meta.camera_make ?? null,
          cameraModel: meta.camera_model ?? null,
          software: meta.software ?? null,
          width: typeof meta.width === "number" ? meta.width : null,
          height: typeof meta.height === "number" ? meta.height : null,
          format: meta.format ?? null,
          note: meta.note || "",
        },
        engineUsed: data.engine_used || "",
        checkedAt: data.checked_at ? new Date(data.checked_at) : new Date(),
      },
    };
  } catch (error) {
    console.warn("JanSahay AI image verification failed, using fallback:", error.message);
    return buildFallback("AI image verification service was unavailable at submission time.");
  }
};

module.exports = { analyzeGrievance, transcribeAudio, verifyGrievanceImage };