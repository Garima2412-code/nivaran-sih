"""
Voice/audio transcription.

Uses the configured Gemini API for speech-to-text transcription.
Validates audio file type and size safely. If the Gemini client is unavailable
or transcription fails, returns a controlled HTTP error instead of fabricating
a transcript.

The text-only `/api/ai/analyze` workflow is completely unaffected.
"""

import logging
import os

from fastapi import HTTPException, UploadFile
from google.genai import types

from app.config import settings
from app.services.grievance_analyzer import _client
from app.services.language_service import detect_language, language_name
from app.schemas.grievance import TranscribeResponse

logger = logging.getLogger("jansahay.transcription")

ALLOWED_AUDIO_EXTENSIONS = {
    ".wav": "audio/wav",
    ".mp3": "audio/mpeg",
    ".m4a": "audio/mp4",
    ".ogg": "audio/ogg",
    ".webm": "audio/webm",
    ".flac": "audio/flac",
    ".aac": "audio/aac",
}

ALLOWED_AUDIO_MIME_TYPES = {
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
}


def _resolve_audio_mime_type(filename: str | None, content_type: str | None) -> str:
    ext = os.path.splitext((filename or "").lower())[1]
    mime = (content_type or "").split(";")[0].strip().lower()

    if mime in ALLOWED_AUDIO_MIME_TYPES:
        return mime
    if (not mime or mime == "application/octet-stream") and ext in ALLOWED_AUDIO_EXTENSIONS:
        return ALLOWED_AUDIO_EXTENSIONS[ext]

    raise HTTPException(
        status_code=415,
        detail=(
            f"Unsupported audio format '{content_type or ext or 'unknown'}'. "
            "Supported formats: wav, mp3, m4a, ogg, webm, flac, aac."
        ),
    )


async def transcribe_audio(file: UploadFile) -> TranscribeResponse:
    if file is None:
        raise HTTPException(status_code=422, detail="Audio file is required.")

    mime_type = _resolve_audio_mime_type(file.filename, file.content_type)

    max_bytes = int(settings.MAX_AUDIO_FILE_SIZE_MB * 1024 * 1024)
    audio_bytes = await file.read(max_bytes + 1)

    if not audio_bytes:
        raise HTTPException(
            status_code=422,
            detail="Uploaded audio file is empty.",
        )

    if len(audio_bytes) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"Audio file exceeds maximum size limit of {settings.MAX_AUDIO_FILE_SIZE_MB} MB.",
        )

    if _client is None:
        raise HTTPException(
            status_code=503,
            detail=(
                "Voice transcription is unavailable: "
                "GEMINI_API_KEY is not configured."
            ),
        )

    try:
        response = _client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=[
                (
                    "Transcribe the speech in this audio file accurately. "
                    "Return only the spoken transcript as plain text. "
                    "Do not add explanations, summaries, labels, or markdown."
                ),
                types.Part.from_bytes(
                    data=audio_bytes,
                    mime_type=mime_type,
                ),
            ],
        )
    except Exception as exc:
        logger.error("Gemini audio transcription error: %s", exc)
        raise HTTPException(
            status_code=502,
            detail="Transcription provider error.",
        )

    transcript = (response.text or "").strip()

    if not transcript:
        raise HTTPException(
            status_code=502,
            detail="Transcription provider returned an empty transcript.",
        )

    lang_code, confidence = detect_language(transcript)

    return TranscribeResponse(
        language=lang_code,
        language_name=language_name(lang_code),
        transcript=transcript,
        status="completed",
        confidence=confidence,
    )