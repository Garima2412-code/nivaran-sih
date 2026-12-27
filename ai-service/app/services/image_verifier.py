"""
Grievance image verification service.

Performs four non-blocking checks on uploaded citizen grievance photos:
  1. Image relevance verification against the grievance category/description
     (uses Gemini Vision when configured; graceful offline fallback otherwise).
  2. Perceptual duplicate detection (64-bit dHash + SHA-256) against
     previously submitted grievance images.
  3. Uncertain authenticity / manipulation heuristics (EXIF software tags,
     image statistics, and optional Gemini Vision assessment — always framed
     as an uncertain estimate, never a definitive accusation).
  4. EXIF metadata extraction (capture date, GPS coordinates, camera/software)
     where missing EXIF is treated as normal and never suspicious on its own.
"""

from __future__ import annotations

import hashlib
import io
import json
import logging
import re
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from fastapi import UploadFile
from PIL import ExifTags, Image, ImageOps

from app.config import settings
from app.schemas.grievance import (
    ExistingImageHash,
    ImageAuthenticityResult,
    ImageDuplicateResult,
    ImageGpsMetadata,
    ImageMetadataResult,
    ImageRelevanceResult,
    ImageVerifyResponse,
)

logger = logging.getLogger("jansahay.image_verifier")

try:
    from google import genai
    from google.genai import types
except ImportError:  # pragma: no cover - optional in minimal test envs
    genai = None
    types = None

_client = None
if genai is not None and settings.GEMINI_API_KEY:
    try:
        _client = genai.Client(api_key=settings.GEMINI_API_KEY)
    except Exception as exc:  # noqa: BLE001
        logger.warning("Failed to initialize Gemini client for image verification: %s", exc)

_RESAMPLE_LANCZOS = getattr(getattr(Image, "Resampling", Image), "LANCZOS", Image.BICUBIC)
_DUPLICATE_HAMMING_THRESHOLD = 8
_AUTHENTICITY_DISCLAIMER = (
    "Automated authenticity checks are uncertain estimates, "
    "not definitive proof of manipulation or AI generation."
)
_SUSPECT_SOFTWARE_KEYWORDS = (
    "midjourney",
    "stable diffusion",
    "dall-e",
    "dalle",
    "comfyui",
    "automatic1111",
    "firefly",
    "bing image creator",
    "leonardo",
)


def compute_sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def compute_dhash(img: Image.Image, hash_size: int = 8) -> str:
    """Compute a 64-bit difference hash (dHash) as a 16-char hex string."""
    gray = ImageOps.exif_transpose(img).convert("L").resize(
        (hash_size + 1, hash_size),
        _RESAMPLE_LANCZOS,
    )
    pixels = np.asarray(gray, dtype=np.int16)
    diff = pixels[:, 1:] > pixels[:, :-1]
    bits = 0
    for bit in diff.flatten():
        bits = (bits << 1) | int(bool(bit))
    return f"{bits:0{(hash_size * hash_size) // 4}x}"


def hamming_distance(hash1: str, hash2: str) -> Optional[int]:
    if not hash1 or not hash2 or len(hash1) != len(hash2):
        return None
    try:
        return bin(int(hash1, 16) ^ int(hash2, 16)).count("1")
    except ValueError:
        return None


def _to_float(value: Any) -> Optional[float]:
    try:
        if isinstance(value, tuple) and len(value) == 2:
            num, den = value
            return float(num) / float(den) if den else None
        return float(value)
    except (TypeError, ValueError, ZeroDivisionError):
        return None


def _dms_to_decimal(dms: Any, ref: Any) -> Optional[float]:
    if not isinstance(dms, (list, tuple)) or len(dms) != 3:
        return None
    deg = _to_float(dms[0])
    minutes = _to_float(dms[1])
    seconds = _to_float(dms[2])
    if deg is None or minutes is None or seconds is None:
        return None
    decimal = deg + (minutes / 60.0) + (seconds / 3600.0)
    ref_str = str(ref or "").strip().upper()
    if ref_str in ("S", "W"):
        decimal = -abs(decimal)
    return round(decimal, 6)


def extract_exif_metadata(img: Image.Image) -> ImageMetadataResult:
    """Read available EXIF metadata without penalizing missing metadata."""
    width, height = img.size
    img_format = img.format

    exif = None
    try:
        exif = img.getexif()
    except Exception:  # noqa: BLE001
        exif = None

    if not exif:
        return ImageMetadataResult(
            has_exif=False,
            width=width,
            height=height,
            format=img_format,
            note="No EXIF metadata found (common when stripped by browsers or messaging apps; not suspicious on its own).",
        )

    tag_map: Dict[str, Any] = {}
    for tag_id, value in exif.items():
        tag_name = ExifTags.TAGS.get(tag_id, str(tag_id))
        tag_map[tag_name] = value

    # Sub-IFDs (ExifIFD = 0x8769, GPSInfo = 0x8825)
    exif_ifd: Dict[str, Any] = {}
    try:
        raw_exif_ifd = exif.get_ifd(0x8769)
        for tid, val in raw_exif_ifd.items():
            exif_ifd[ExifTags.TAGS.get(tid, str(tid))] = val
    except Exception:  # noqa: BLE001
        pass

    gps_coords: Optional[ImageGpsMetadata] = None
    try:
        raw_gps = exif.get_ifd(0x8825)
        if not raw_gps and isinstance(tag_map.get("GPSInfo"), dict):
            raw_gps = tag_map["GPSInfo"]
        if raw_gps:
            gps_named = {
                ExifTags.GPSTAGS.get(k, str(k)): v for k, v in raw_gps.items()
            }
            lat = _dms_to_decimal(
                gps_named.get("GPSLatitude"),
                gps_named.get("GPSLatitudeRef"),
            )
            lng = _dms_to_decimal(
                gps_named.get("GPSLongitude"),
                gps_named.get("GPSLongitudeRef"),
            )
            if lat is not None and lng is not None and -90 <= lat <= 90 and -180 <= lng <= 180:
                gps_coords = ImageGpsMetadata(lat=lat, lng=lng)
    except Exception:  # noqa: BLE001
        gps_coords = None

    capture_date_raw = (
        exif_ifd.get("DateTimeOriginal")
        or exif_ifd.get("DateTimeDigitized")
        or tag_map.get("DateTime")
    )
    capture_date = str(capture_date_raw).strip() if capture_date_raw else None
    camera_make = str(tag_map.get("Make")).strip() if tag_map.get("Make") else None
    camera_model = str(tag_map.get("Model")).strip() if tag_map.get("Model") else None
    software = str(tag_map.get("Software")).strip() if tag_map.get("Software") else None

    has_meaningful = any([capture_date, gps_coords, camera_make, camera_model, software])
    note = (
        "EXIF metadata extracted from image."
        if has_meaningful
        else "Minimal EXIF header present; no camera or GPS fields found (not suspicious on its own)."
    )

    return ImageMetadataResult(
        has_exif=has_meaningful,
        capture_date=capture_date,
        gps=gps_coords,
        camera_make=camera_make,
        camera_model=camera_model,
        software=software,
        width=width,
        height=height,
        format=img_format,
        note=note,
    )


def check_duplicate_image(
    image_hash: str,
    file_hash: str,
    existing_hashes: List[ExistingImageHash],
) -> ImageDuplicateResult:
    best_match: Optional[ExistingImageHash] = None
    best_distance: Optional[int] = None
    best_similarity = 0.0

    for item in existing_hashes:
        if item.file_hash and item.file_hash == file_hash:
            return ImageDuplicateResult(
                is_duplicate=True,
                matched_grievance_id=item.grievance_id,
                matched_grievance_ref=item.grievance_ref,
                similarity_score=1.0,
                hamming_distance=0,
                image_hash=image_hash,
                file_hash=file_hash,
            )

        dist = hamming_distance(image_hash, item.image_hash)
        if dist is None:
            continue
        similarity = round(max(0.0, 1.0 - (dist / 64.0)), 3)
        if best_distance is None or dist < best_distance:
            best_distance = dist
            best_similarity = similarity
            best_match = item

    is_dup = best_distance is not None and best_distance <= _DUPLICATE_HAMMING_THRESHOLD
    return ImageDuplicateResult(
        is_duplicate=is_dup,
        matched_grievance_id=best_match.grievance_id if is_dup and best_match else None,
        matched_grievance_ref=best_match.grievance_ref if is_dup and best_match else None,
        similarity_score=best_similarity if is_dup else 0.0,
        hamming_distance=best_distance if is_dup else None,
        image_hash=image_hash,
        file_hash=file_hash,
    )


def _assess_heuristic_authenticity(
    img: Image.Image,
    metadata: ImageMetadataResult,
) -> Tuple[str, List[str], float]:
    """Conservative, non-accusatory local heuristics using PIL + numpy."""
    signals: List[str] = []
    assessment = "no_strong_signals"

    gray = np.asarray(img.convert("L"), dtype=np.float32)
    std_dev = float(np.std(gray))

    if metadata.software:
        sw_lower = metadata.software.lower()
        if any(kw in sw_lower for kw in _SUSPECT_SOFTWARE_KEYWORDS):
            signals.append(
                f"Image Software metadata references an AI/generative tool ({metadata.software})."
            )
            assessment = "possible_synthetic_signals"

    if (
        metadata.format == "PNG"
        and not metadata.has_exif
        and metadata.width in (512, 1024)
        and metadata.height in (512, 1024)
    ):
        signals.append(
            f"Square {metadata.width}x{metadata.height} PNG without camera metadata (weak heuristic only)."
        )
        if assessment == "no_strong_signals":
            assessment = "uncertain_signals"

    return assessment, signals, std_dev


def _parse_json_object(raw_text: str) -> Optional[Dict[str, Any]]:
    text = (raw_text or "").strip()
    if not text:
        return None
    fenced = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", text, re.DOTALL)
    if fenced:
        text = fenced.group(1)
    try:
        parsed = json.loads(text)
        return parsed if isinstance(parsed, dict) else None
    except json.JSONDecodeError:
        return None


def _assess_with_gemini(
    image_bytes: bytes,
    mime_type: str,
    category: str,
    description: str,
) -> Optional[Dict[str, Any]]:
    if _client is None or types is None:
        return None

    prompt = (
        "You are assisting municipal grievance staff in reviewing a citizen-submitted photo.\n"
        f"Selected grievance category: {category or 'Uncategorized'}\n"
        f"Citizen complaint description: {description or '(none provided)'}\n\n"
        "Evaluate two things carefully and conservatively:\n"
        "1. Relevance: Does this image plausibly depict a civic/public-infrastructure issue "
        "related to the selected category or complaint description? Only mark "
        "'potentially_irrelevant' if the image is clearly unrelated (e.g., selfie, meme, blank screen, indoor food). "
        "If unclear or ambiguous, use 'uncertain'.\n"
        "2. Authenticity (uncertain estimate only): Are there obvious visual signs of AI generation "
        "or heavy synthetic manipulation? Never claim certainty. Use 'no_strong_signals', "
        "'uncertain_signals', or 'possible_synthetic_signals'.\n\n"
        "Return ONLY valid JSON with these exact keys:\n"
        "{\n"
        '  "relevance_status": "relevant" | "uncertain" | "potentially_irrelevant",\n'
        '  "relevance_confidence": 0.0 to 1.0,\n'
        '  "relevance_reason": "one concise sentence",\n'
        '  "detected_scene": "short phrase describing what is visible",\n'
        '  "authenticity_assessment": "no_strong_signals" | "uncertain_signals" | "possible_synthetic_signals",\n'
        '  "authenticity_note": "one concise cautious sentence"\n'
        "}"
    )

    try:
        response = _client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=[
                prompt,
                types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
            ],
        )
        return _parse_json_object(response.text or "")
    except Exception as exc:  # noqa: BLE001
        logger.warning("Gemini Vision verification failed, falling back to local checks: %s", exc)
        return None


async def verify_grievance_image(
    file: UploadFile,
    category: str = "Uncategorized",
    description: str = "",
    existing_hashes: Optional[List[ExistingImageHash]] = None,
) -> ImageVerifyResponse:
    image_bytes = await file.read()
    if not image_bytes:
        raise ValueError("Uploaded image file is empty.")

    checked_at = datetime.now(timezone.utc).isoformat()
    file_hash = compute_sha256(image_bytes)
    existing = existing_hashes or []

    try:
        img = Image.open(io.BytesIO(image_bytes))
        img.load()
    except Exception:  # noqa: BLE001
        return ImageVerifyResponse(
            status="Potentially Irrelevant",
            summary="Uploaded file could not be decoded as a valid image.",
            reasons=["The uploaded file could not be read as a valid JPG/PNG image."],
            relevance=ImageRelevanceResult(
                status="potentially_irrelevant",
                confidence=0.95,
                reason="Uploaded file could not be decoded as a valid image.",
                detected_scene=None,
            ),
            duplicate=ImageDuplicateResult(
                is_duplicate=False,
                image_hash="",
                file_hash=file_hash,
            ),
            authenticity=ImageAuthenticityResult(
                assessment="uncertain_signals",
                is_uncertain=True,
                disclaimer=_AUTHENTICITY_DISCLAIMER,
                note="Authenticity could not be assessed because the image could not be decoded.",
                signals=[],
            ),
            metadata=ImageMetadataResult(
                has_exif=False,
                note="No metadata available because the image could not be decoded.",
            ),
            engine_used="local-heuristic",
            checked_at=checked_at,
        )

    image_hash = compute_dhash(img)
    metadata = extract_exif_metadata(img)
    duplicate = check_duplicate_image(image_hash, file_hash, existing)
    heuristic_auth, heuristic_signals, std_dev = _assess_heuristic_authenticity(img, metadata)

    # Blank / uniform image check before calling LLM
    if std_dev < 3.0:
        relevance = ImageRelevanceResult(
            status="potentially_irrelevant",
            confidence=0.9,
            reason="Uploaded image appears blank or solid-colored and does not clearly show a civic issue.",
            detected_scene="Uniform or blank image",
        )
        authenticity = ImageAuthenticityResult(
            assessment=heuristic_auth,
            is_uncertain=True,
            disclaimer=_AUTHENTICITY_DISCLAIMER,
            note="Image has minimal pixel variation; visual authenticity cannot be reliably assessed.",
            signals=heuristic_signals,
        )
        reasons = [relevance.reason]
        if duplicate.is_duplicate:
            reasons.append(
                f"Image visually matches a previously submitted grievance ({duplicate.matched_grievance_ref or duplicate.matched_grievance_id})."
            )
        return ImageVerifyResponse(
            status="Potentially Irrelevant",
            summary="Image appears blank or uniform and may not show the reported issue.",
            reasons=reasons,
            relevance=relevance,
            duplicate=duplicate,
            authenticity=authenticity,
            metadata=metadata,
            engine_used="local-heuristic",
            checked_at=checked_at,
        )

    mime_type = file.content_type or "image/jpeg"
    gemini_result = _assess_with_gemini(image_bytes, mime_type, category, description)

    if gemini_result:
        engine_used = "gemini-vision"
        rel_status = str(gemini_result.get("relevance_status") or "uncertain")
        if rel_status not in ("relevant", "uncertain", "potentially_irrelevant"):
            rel_status = "uncertain"
        rel_conf_raw = _to_float(gemini_result.get("relevance_confidence"))
        rel_conf = min(1.0, max(0.0, rel_conf_raw if rel_conf_raw is not None else 0.7))
        relevance = ImageRelevanceResult(
            status=rel_status,
            confidence=round(rel_conf, 3),
            reason=str(
                gemini_result.get("relevance_reason")
                or "Visual relevance evaluated against the grievance category."
            ),
            detected_scene=gemini_result.get("detected_scene"),
        )

        llm_auth = str(gemini_result.get("authenticity_assessment") or "no_strong_signals")
        if llm_auth not in ("no_strong_signals", "uncertain_signals", "possible_synthetic_signals"):
            llm_auth = "uncertain_signals"

        # Combine conservatively
        rank = {"no_strong_signals": 0, "uncertain_signals": 1, "possible_synthetic_signals": 2}
        combined_auth = llm_auth if rank[llm_auth] >= rank[heuristic_auth] else heuristic_auth
        auth_note = str(
            gemini_result.get("authenticity_note")
            or "Uncertain visual assessment completed; no definitive determination made."
        )
        authenticity = ImageAuthenticityResult(
            assessment=combined_auth,
            is_uncertain=True,
            disclaimer=_AUTHENTICITY_DISCLAIMER,
            note=auth_note,
            signals=heuristic_signals,
        )
    else:
        engine_used = "local-heuristic"
        relevance = ImageRelevanceResult(
            status="uncertain",
            confidence=0.5,
            reason="Image format and quality are valid; visual category matching requires AI vision.",
            detected_scene=None,
        )
        auth_note = (
            "Metadata or format signals warrant staff review (uncertain estimate)."
            if heuristic_auth != "no_strong_signals"
            else "No strong synthetic signals detected by local metadata/format checks (uncertain estimate)."
        )
        authenticity = ImageAuthenticityResult(
            assessment=heuristic_auth,
            is_uncertain=True,
            disclaimer=_AUTHENTICITY_DISCLAIMER,
            note=auth_note,
            signals=heuristic_signals,
        )

    reasons: List[str] = []
    if duplicate.is_duplicate:
        ref = duplicate.matched_grievance_ref or duplicate.matched_grievance_id
        reasons.append(
            f"Visually similar to an image already submitted in grievance {ref} "
            f"(similarity {round(duplicate.similarity_score * 100)}%)."
        )
    if relevance.status == "potentially_irrelevant":
        reasons.append(relevance.reason)
    elif relevance.status == "uncertain":
        reasons.append(relevance.reason)

    if authenticity.assessment == "possible_synthetic_signals":
        reasons.append(f"Uncertain authenticity signal: {authenticity.note}")
    elif authenticity.assessment == "uncertain_signals" and authenticity.signals:
        reasons.extend(authenticity.signals)

    if relevance.status == "potentially_irrelevant":
        overall_status = "Potentially Irrelevant"
        summary = "Uploaded photo may not match the selected grievance category."
    elif (
        duplicate.is_duplicate
        or authenticity.assessment == "possible_synthetic_signals"
        or relevance.status == "uncertain"
    ):
        overall_status = "Needs Review"
        if duplicate.is_duplicate:
            summary = "Flagged for staff review: visually similar to a previously submitted image."
        elif authenticity.assessment == "possible_synthetic_signals":
            summary = "Flagged for staff review: uncertain authenticity signals detected."
        else:
            summary = "Flagged for staff review: visual relevance could not be automatically confirmed."
    else:
        overall_status = "Verified"
        summary = "Image appears relevant to the grievance category with no duplicate or strong synthetic signals."

    return ImageVerifyResponse(
        status=overall_status,
        summary=summary,
        reasons=reasons,
        relevance=relevance,
        duplicate=duplicate,
        authenticity=authenticity,
        metadata=metadata,
        engine_used=engine_used,
        checked_at=checked_at,
    )
