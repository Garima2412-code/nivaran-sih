import json
import re
import logging
from typing import Optional

from fastapi import HTTPException
from google import genai

from app.config import settings
from app.data.departments import (
    VALID_DEPARTMENTS,
    VALID_SUBCATEGORIES,
    VALID_PRIORITIES,
    resolve_department,
)
from app.prompts.grievance_prompt import SYSTEM_PROMPT, build_user_prompt
from app.schemas.grievance import GrievanceAnalyzeResponse, LocationContext
from app.services.priority_engine import evaluate_safety_risk
from app.services.language_service import detect_language, language_name

logger = logging.getLogger("jansahay.analyzer")

_client = None
if settings.GEMINI_API_KEY:
    _client = genai.Client(api_key=settings.GEMINI_API_KEY)
# ---------------------------------------------------------------------------
# Lightweight entity extraction (used by the fallback path, and to fill in
# anything the LLM left null). Deliberately conservative: returns None
# rather than guessing when nothing matches, per the "do not fabricate"
# requirement.
# ---------------------------------------------------------------------------

_DURATION_PATTERN = re.compile(
    r"\b(?:for|since|over)?\s*((?:the\s+)?(?:last|past)?\s*\d+\s*(?:days?|weeks?|months?|hours?|years?))\b",
    re.IGNORECASE,
)
_LOCATION_PATTERN = re.compile(
    r"\b(?:near|outside|opposite|beside|next to|in front of|at)\s+([A-Z][A-Za-z0-9.'\- ]{2,40}?)(?=[.,;]| for | since | and |$)",
)


def _extract_duration(text: str) -> Optional[str]:
    match = _DURATION_PATTERN.search(text)
    if match:
        return re.sub(r"\s+", " ", match.group(1)).strip()
    return None


_NON_LOCATION_PHRASES = {
    "my house",
    "our house",
    "my home",
    "our area",
    "this area",
    "the area",
    "some area",
    "someone",
    "night",
    "day",
}


def _extract_location(text: str) -> Optional[str]:
    match = _LOCATION_PATTERN.search(text)
    if match:
        candidate = match.group(1).strip().rstrip(".")
        if candidate.lower() in _NON_LOCATION_PHRASES:
            return None
        return candidate
    return None


def _extract_issue(sub_category: str) -> str:
    # Cheap, deterministic "issue" phrase derived from the resolved
    # sub-category (used by the fallback path where there is no LLM to
    # phrase a natural issue description).
    return sub_category

# ---------------------------------------------------------------------------
# Fallback (no API key) rule-based classifier
# ---------------------------------------------------------------------------
# Keeps the API fully runnable/demoable without external credentials.
# Real deployments should set GEMINI_API_KEY so the LLM path is used.

_FALLBACK_RULES = [
    # (regex, sub_category, base_priority, base_confidence)
    (r"pothole", "Pothole", "HIGH", 0.75),
    (r"footpath", "Footpath Damage", "MEDIUM", 0.7),
    (r"road.*(obstruct|block)|obstruct.*road", "Road Obstruction", "MEDIUM", 0.65),
    (r"road (is )?damag|broken road|cracked road", "Damaged Road", "MEDIUM", 0.7),

    (r"water.*leak|leak.*water", "Water Leakage", "HIGH", 0.75),
    (r"no water|water supply.*(stop|not)", "No Water Supply", "HIGH", 0.75),
    (r"contaminat|dirty water|smell.*water", "Contaminated Water", "CRITICAL", 0.7),
    (r"low (water )?pressure", "Low Water Pressure", "MEDIUM", 0.65),

    (r"sewage.*overflow|overflow.*sewage", "Sewage Overflow", "HIGH", 0.75),
    (r"open manhole|manhole.*open", "Open Manhole", "CRITICAL", 0.8),
    (r"block(ed)? drain|drain.*block", "Blocked Drain", "MEDIUM", 0.7),
    (r"drainage", "Drainage Problem", "MEDIUM", 0.65),

    (r"garbage.*not.*collect|not.*collect.*garbage", "Garbage Not Collected", "MEDIUM", 0.75),
    (r"illegal dump", "Illegal Dumping", "MEDIUM", 0.75),
    (r"overflow.*(bin|garbage)|garbage bin.*overflow", "Overflowing Garbage Bin", "MEDIUM", 0.7),

    # Electricity / Power Supply
    (r"power outage|power cut|power cutoff|electricity.*(cut|cutoff|outage|fail|interrupt)|no electricity|no power|blackout|बिजली", "Power Outage / Cutoff", "HIGH", 0.85),
    (r"voltage fluctuat|voltage.*(high|low)|fluctuat.*voltage", "Voltage Fluctuation", "HIGH", 0.8),
    (r"fallen power line|damaged power line|broken power line", "Damaged Power Line", "HIGH", 0.85),
    (r"transformer|feeder fault|electrical sparking|live wire|exposed wire", "Transformer / Feeder Fault", "HIGH", 0.85),

    # Street Lighting — only explicit public lighting complaints
    (r"(street\s?light|street\s?lamp|lamp\s?post)s?.*(not work|off|out|flicker|dead)", "Streetlight Not Working", "MEDIUM", 0.75),
    (r"(street\s?light|street\s?lamp|lamp\s?post)s?.*(damag|broken)|(broken|damaged) (street\s?light|street\s?lamp|lamp\s?post)", "Damaged Streetlight", "MEDIUM", 0.7),

    (r"park.*maintenance|maintenance.*park", "Park Maintenance", "LOW", 0.65),
    (r"fallen tree|tree.*fell|tree.*fallen", "Fallen Tree", "HIGH", 0.7),
    (r"overgrown", "Overgrown Vegetation", "LOW", 0.6),

    (r"illegal construction", "Illegal Construction", "MEDIUM", 0.7),
    (r"building violation", "Building Violation", "MEDIUM", 0.65),

    (r"mosquito", "Mosquito Infestation", "MEDIUM", 0.75),
    (r"hygien", "Public Hygiene", "MEDIUM", 0.6),
    (r"health hazard", "Public Health Hazard", "HIGH", 0.65),
]


def _fallback_classify(complaint: str) -> dict:
    text = complaint.lower()
    for pattern, sub_category, priority, confidence in _FALLBACK_RULES:
        if re.search(pattern, text):
            department = resolve_department(sub_category)
            return {
                "category": department,
                "sub_category": sub_category,
                "issue": _extract_issue(sub_category),
                "department": department,
                "priority": priority,
                "summary": complaint.strip()[:120].rstrip(".") + ".",
                "confidence": confidence,
                "reason": (
                    "Matched via deterministic keyword fallback classifier "
                    "(no GEMINI_API_KEY configured)."
                ),
                "location": _extract_location(complaint),
                "duration": _extract_duration(complaint),
                "is_fallback": True,
                "issue_origin": "inferred",
            }
    # Nothing matched -> low-confidence generic bucket
    return {
        "category": "Public Health",
        "sub_category": "Public Health Hazard",
        "issue": "Unclassified issue",
        "department": "Public Health",
        "priority": "LOW",
        "summary": "Complaint is ambiguous and could not be confidently classified.",
        "confidence": 0.3,
        "reason": "No fallback keyword rule matched; complaint text is too vague.",
        "location": _extract_location(complaint),
        "duration": _extract_duration(complaint),
        "is_fallback": True,
        "issue_origin": "inferred",
    }


# ---------------------------------------------------------------------------
# LLM path
# ---------------------------------------------------------------------------

def _extract_json(raw: str) -> dict:
    raw = raw.strip()
    # Strip markdown fences if the model added them anyway.
    if raw.startswith("```"):
        raw = re.sub(r"^```(json)?", "", raw).rstrip("`").strip()
    try:
        parsed = json.loads(raw)
        if not isinstance(parsed, dict):
            raise ValueError("LLM JSON root is not an object.")
        return parsed
    except (json.JSONDecodeError, ValueError):
        match = re.search(r"\{.*\}", raw, re.DOTALL)
        if match:
            try:
                parsed = json.loads(match.group(0))
                if isinstance(parsed, dict):
                    return parsed
            except json.JSONDecodeError:
                pass
        raise HTTPException(
            status_code=502,
            detail="LLM returned invalid JSON that could not be parsed.",
        )


def _call_llm(complaint: str) -> dict:
    if _client is None:
        raise RuntimeError("no client configured")

    try:
        response = _client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=(
                SYSTEM_PROMPT
                + "\n\n"
                + build_user_prompt(complaint)
            ),
        )
    except Exception as exc:
        logger.error("Gemini API error: %s", exc)
        raise HTTPException(
            status_code=502,
            detail="LLM provider error.",
        )

    content = response.text or ""
    return _extract_json(content)


_EMPTY_MARKERS = {
    "null",
    "none",
    "n/a",
    "na",
    "unknown",
    "not mentioned",
    "not provided",
    "not specified",
    "",
}


def _clean_optional_entity(value: object) -> Optional[str]:
    if value is None:
        return None
    cleaned = str(value).strip()
    if cleaned.lower() in _EMPTY_MARKERS:
        return None
    return cleaned


def _sanitize_llm_output(raw: dict, complaint: str) -> dict:
    """Repair/validate whatever the LLM produced against our fixed taxonomy
    so an invalid department/sub_category/priority can never leak out."""
    if not isinstance(raw, dict):
        return _fallback_classify(complaint)

    raw_sub = str(raw.get("sub_category", "")).strip()
    repaired_taxonomy = False
    fallback = None

    if raw_sub in VALID_SUBCATEGORIES:
        sub_category = raw_sub
    else:
        repaired_taxonomy = True
        fallback = _fallback_classify(complaint)
        sub_category = fallback["sub_category"]

    department = resolve_department(sub_category, str(raw.get("department", "")).strip())
    category = department  # category == department name in this taxonomy

    priority = str(raw.get("priority", "MEDIUM")).strip().upper()
    if priority not in VALID_PRIORITIES:
        priority = "MEDIUM"

    try:
        confidence = float(raw.get("confidence", 0.5))
    except (TypeError, ValueError):
        confidence = 0.5
    if confidence != confidence:  # NaN guard
        confidence = 0.5
    confidence = max(0.0, min(1.0, round(confidence, 4)))
    if repaired_taxonomy:
        confidence = min(confidence, fallback["confidence"] if fallback else 0.65)

    summary = str(raw.get("summary", "") or "").strip()
    if not summary or summary.lower() in _EMPTY_MARKERS:
        summary = complaint.strip()[:120].rstrip(".") + "."
    words = summary.split()
    if len(words) > 25:
        summary = " ".join(words[:25])

    reason = str(raw.get("reason", "") or "").strip() or "Classified based on complaint content."
    if repaired_taxonomy:
        reason += " Taxonomy repaired against approved municipal categories."

    raw_issue = _clean_optional_entity(raw.get("issue"))
    issue_origin = "extracted" if raw_issue else "inferred"
    issue = raw_issue or _extract_issue(sub_category)

    location = _clean_optional_entity(raw.get("location"))
    if location is None:
        location = _extract_location(complaint)

    duration = _clean_optional_entity(raw.get("duration"))
    if duration is None:
        duration = _extract_duration(complaint)

    return {
        "category": category,
        "sub_category": sub_category,
        "issue": issue,
        "department": department,
        "priority": priority,
        "summary": summary,
        "confidence": confidence,
        "reason": reason,
        "location": location,
        "duration": duration,
        "is_fallback": False,
        "issue_origin": issue_origin,
    }


def analyze_grievance(
    complaint: str,
    latitude: Optional[float],
    longitude: Optional[float],
    language: Optional[str] = None,
) -> GrievanceAnalyzeResponse:
    if not complaint or not complaint.strip():
        raise HTTPException(status_code=422, detail="complaint must not be empty.")

    if language:
        lang_code = language
        lang_confidence = 1.0  # citizen/app explicitly supplied the language
    else:
        lang_code, lang_confidence = detect_language(complaint)

    if settings.AI_FALLBACK_MODE:
        # No LLM available to translate non-English text; the keyword
        # fallback classifier only understands English patterns, so
        # non-English input will generally land in the low-confidence
        # generic bucket. This is a documented limitation, not silently
        # hidden behind a fake translation.
        result = _fallback_classify(complaint)
    else:
        try:
            raw = _call_llm(complaint)
        except RuntimeError:
            # Defensive: client somehow missing despite key being set.
            raw = None
        except HTTPException as exc:
            if exc.status_code != 502:
                raise
            logger.warning(
                "Gemini unavailable or returned invalid output. "
                "Switching to deterministic fallback classification."
            )
            raw = None
        if raw is None:
            result = _fallback_classify(complaint)
        else:
            result = _sanitize_llm_output(raw, complaint)

    safety = evaluate_safety_risk(complaint, result["priority"])
    final_priority = safety["final_priority"]
    escalated = safety["escalated"]
    safety_risk = bool(safety["safety_risk"])
    safety_reason = safety.get("safety_reason")

    reason = result["reason"]
    if escalated:
        reason += (
            f" Priority escalated to {final_priority} by deterministic public-safety rules."
        )

    extracted_location = result.get("location")
    extracted_duration = result.get("duration")
    field_origins = {
        "issue": result.get("issue_origin", "inferred"),
        "location": "extracted" if extracted_location else "not_provided",
        "duration": "extracted" if extracted_duration else "not_provided",
        "category": "inferred",
        "department": "inferred",
        "priority": "safety_escalated" if escalated else "inferred",
        "summary": "generated",
    }

    return GrievanceAnalyzeResponse(
        category=result["category"],
        sub_category=result["sub_category"],
        issue=result["issue"],
        department=result["department"],
        priority=final_priority,
        safety_risk=safety_risk,
        safety_reason=safety_reason,
        summary=result["summary"],
        location=extracted_location,
        duration=extracted_duration,
        latitude=latitude,
        longitude=longitude,
        confidence=result["confidence"],
        reason=reason,
        language=lang_code,
        language_name=language_name(lang_code),
        is_fallback=bool(result.get("is_fallback", False)),
        field_origins=field_origins,
        location_context=LocationContext(latitude=latitude, longitude=longitude),
    )
