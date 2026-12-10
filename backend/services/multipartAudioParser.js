const ApiError = require("../middleware/apiError");

const ALLOWED_AUDIO_EXTENSIONS = {
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
  ".webm": "audio/webm",
  ".flac": "audio/flac",
  ".aac": "audio/aac",
};

const ALLOWED_MIME_TYPES = new Set([
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/mpeg",
  "audio/mp3",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/ogg",
  "audio/webm",
  "audio/flac",
  "audio/aac",
]);

const getMaxAudioBytes = () => {
  const mb = Number(process.env.MAX_AUDIO_FILE_SIZE_MB || 10);
  return Math.max(1, mb) * 1024 * 1024;
};

const getExtension = (filename = "") => {
  const dot = String(filename).lastIndexOf(".");
  return dot >= 0 ? String(filename).slice(dot).toLowerCase() : "";
};

const validateAudioPayload = ({ buffer, filename, mimeType }) => {
  if (!buffer || buffer.length === 0) {
    throw new ApiError(400, "Uploaded audio file is empty.");
  }

  const maxBytes = getMaxAudioBytes();
  if (buffer.length > maxBytes) {
    const mb = Number(process.env.MAX_AUDIO_FILE_SIZE_MB || 10);
    throw new ApiError(413, `Audio file exceeds maximum size of ${mb} MB.`);
  }

  const cleanMime = String(mimeType || "").split(";")[0].trim().toLowerCase();
  const ext = getExtension(filename);

  if (ALLOWED_MIME_TYPES.has(cleanMime)) {
    return cleanMime;
  }
  if ((!cleanMime || cleanMime === "application/octet-stream") && ALLOWED_AUDIO_EXTENSIONS[ext]) {
    return ALLOWED_AUDIO_EXTENSIONS[ext];
  }

  throw new ApiError(
    415,
    "Unsupported audio format. Supported formats: wav, mp3, m4a, ogg, webm, flac, aac."
  );
};

/**
 * Parses a raw Buffer of multipart/form-data to extract an uploaded audio file part
 * (`name="file"` or `name="audio"` or the first binary file part) without extra dependencies.
 */
const parseMultipartAudio = (rawBuffer, contentTypeHeader) => {
  const boundaryMatch = /boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(contentTypeHeader || "");
  if (!boundaryMatch) {
    throw new ApiError(400, "Missing multipart boundary.");
  }
  const boundary = boundaryMatch[1] || boundaryMatch[2];
  const delimiter = Buffer.from(`--${boundary}`);
  const headerSep = Buffer.from("\r\n\r\n");

  let pos = rawBuffer.indexOf(delimiter);
  while (pos !== -1) {
    const partStart = pos + delimiter.length;
    if (rawBuffer.slice(partStart, partStart + 2).toString() === "--") break;

    const nextPos = rawBuffer.indexOf(delimiter, partStart);
    if (nextPos === -1) break;

    let part = rawBuffer.slice(partStart, nextPos);
    if (part.slice(0, 2).toString() === "\r\n") part = part.slice(2);
    if (part.slice(-2).toString() === "\r\n") part = part.slice(0, -2);

    const sepIdx = part.indexOf(headerSep);
    if (sepIdx !== -1) {
      const headersText = part.slice(0, sepIdx).toString("utf8");
      const bodyBuffer = part.slice(sepIdx + 4);
      const isDisposition = /Content-Disposition:/i.test(headersText);
      const nameMatch = /\bname="([^"]+)"/i.exec(headersText);
      const fileMatch = /\bfilename="([^"]*)"/i.exec(headersText);
      if (isDisposition && nameMatch && fileMatch) {
        const fieldName = nameMatch[1];
        const filename = fileMatch[1] || "audio.wav";
        const typeMatch = /Content-Type:\s*([^\r\n]+)/i.exec(headersText);
        const mimeType = typeMatch ? typeMatch[1].trim() : "application/octet-stream";

        if (fieldName === "file" || fieldName === "audio" || filename) {
          return { buffer: bodyBuffer, filename, mimeType };
        }
      }
    }

    pos = nextPos;
  }

  throw new ApiError(400, "No audio file found in multipart request.");
};

/**
 * Extracts and validates { buffer, filename, mimeType } from Express req
 * supporting multipart/form-data, raw audio/*, or JSON audioBase64 payloads.
 */
const extractAudioFromRequest = (req) => {
  const contentType = String(req.headers["content-type"] || "");

  if (contentType.toLowerCase().includes("multipart/form-data")) {
    if (!Buffer.isBuffer(req.body)) {
      throw new ApiError(400, "Invalid multipart audio body.");
    }
    const parsed = parseMultipartAudio(req.body, contentType);
    const resolvedMime = validateAudioPayload(parsed);
    return { ...parsed, mimeType: resolvedMime };
  }

  if (Buffer.isBuffer(req.body)) {
    const filename = String(req.headers["x-audio-filename"] || "grievance.wav");
    const resolvedMime = validateAudioPayload({
      buffer: req.body,
      filename,
      mimeType: contentType,
    });
    return { buffer: req.body, filename, mimeType: resolvedMime };
  }

  if (req.body && typeof req.body === "object" && req.body.audioBase64) {
    const buffer = Buffer.from(String(req.body.audioBase64), "base64");
    const filename = req.body.filename || "grievance.wav";
    const resolvedMime = validateAudioPayload({
      buffer,
      filename,
      mimeType: req.body.mimeType || "audio/wav",
    });
    return { buffer, filename, mimeType: resolvedMime };
  }

  throw new ApiError(400, "Audio file is required.");
};

module.exports = {
  ALLOWED_AUDIO_EXTENSIONS,
  ALLOWED_MIME_TYPES,
  validateAudioPayload,
  parseMultipartAudio,
  extractAudioFromRequest,
};
