const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const ApiError = require("./apiError");

const GRIEVANCE_UPLOAD_DIR = path.join(__dirname, "..", "uploads", "grievances");
fs.mkdirSync(GRIEVANCE_UPLOAD_DIR, { recursive: true });

const ALLOWED_IMAGE_MIMES = new Set(["image/jpeg", "image/jpg", "image/png"]);
const ALLOWED_IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png"]);
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const photoStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, GRIEVANCE_UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const safeExt = ALLOWED_IMAGE_EXTS.has(ext) ? ext : ".jpg";
    cb(null, `${Date.now()}-${crypto.randomUUID()}${safeExt}`);
  },
});

const photoFileFilter = (_req, file, cb) => {
  const mime = (file.mimetype || "").toLowerCase();
  const ext = path.extname(file.originalname || "").toLowerCase();
  if (ALLOWED_IMAGE_MIMES.has(mime) && ALLOWED_IMAGE_EXTS.has(ext)) {
    return cb(null, true);
  }
  return cb(new ApiError(400, "Only JPG, JPEG, and PNG image files are allowed."));
};

const uploadGrievancePhoto = multer({
  storage: photoStorage,
  limits: { fileSize: MAX_IMAGE_SIZE_BYTES },
  fileFilter: photoFileFilter,
}).single("photo");

// Parses JSON-encoded `location` when submitted via multipart/form-data so
// express-validator checks on location.lat / location.lng work identically.
const parseMultipartLocation = (req, _res, next) => {
  if (typeof req.body?.location === "string") {
    try {
      req.body.location = JSON.parse(req.body.location);
    } catch {
      return next(new ApiError(400, "Invalid location payload format."));
    }
  }
  return next();
};

const ALLOWED_AUDIO_EXTS = new Set([
  ".wav",
  ".mp3",
  ".m4a",
  ".ogg",
  ".webm",
  ".flac",
  ".aac",
]);
const MAX_AUDIO_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

const audioFileFilter = (_req, file, cb) => {
  const mime = (file.mimetype || "").split(";")[0].trim().toLowerCase();
  const ext = path.extname(file.originalname || "").toLowerCase();

  if (ext && !ALLOWED_AUDIO_EXTS.has(ext)) {
    return cb(new ApiError(415, "Unsupported audio format."));
  }

  if (
    mime.startsWith("audio/") ||
    mime === "video/webm" ||
    ((!mime || mime === "application/octet-stream") && ALLOWED_AUDIO_EXTS.has(ext))
  ) {
    return cb(null, true);
  }

  return cb(new ApiError(415, "Unsupported audio format."));
};

const uploadAudio = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_AUDIO_SIZE_BYTES },
  fileFilter: audioFileFilter,
}).single("file");

module.exports = {
  uploadGrievancePhoto,
  parseMultipartLocation,
  uploadAudio,
};
