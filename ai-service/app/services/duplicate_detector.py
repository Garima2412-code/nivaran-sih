import os
import logging
from typing import List, Optional

import numpy as np
from fastapi import HTTPException
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.config import settings
from app.schemas.grievance import DuplicateCheckResponse, ExistingComplaint

logger = logging.getLogger("jansahay.duplicate")

_model = None
_model_load_failed = False

_CATEGORY_CANONICAL = {
    "waste management": "solid waste management",
    "solid waste management": "solid waste management",
    "municipal corporation": "solid waste management",
    "electricity board": "electricity / power supply",
    "electricity / power supply": "electricity / power supply",
    "street lighting division": "street lighting",
    "street lighting": "street lighting",
    "water supply board": "water supply",
    "water supply": "water supply",
    "roads & infrastructure": "roads",
    "roads": "roads",
}


def _normalize_group(value: Optional[str]) -> str:
    if not value:
        return ""
    cleaned = str(value).strip().lower()
    return _CATEGORY_CANONICAL.get(cleaned, cleaned)


def _is_compatible_metadata(
    req_cat: Optional[str],
    req_dept: Optional[str],
    cand_cat: Optional[str],
    cand_dept: Optional[str],
) -> bool:
    nc1, nc2 = _normalize_group(req_cat), _normalize_group(cand_cat)
    if nc1 and nc2 and nc1 != nc2:
        return False
    nd1, nd2 = _normalize_group(req_dept), _normalize_group(cand_dept)
    if nd1 and nd2 and nd1 != nd2:
        return False
    return True


def _get_sentence_transformer():
    """Lazily load the sentence-transformers embedding model.

    Tries local HuggingFace cache first (`local_files_only=True`) so already-downloaded
    models start immediately in offline environments without waiting on network retries.
    If not cached locally, attempts normal load and falls back to TF-IDF on failure.
    """
    global _model, _model_load_failed
    if _model is not None or _model_load_failed:
        return _model
    try:
        from sentence_transformers import SentenceTransformer

        try:
            _model = SentenceTransformer(
                settings.EMBEDDING_MODEL_NAME,
                local_files_only=True,
            )
            return _model
        except Exception:
            if os.environ.get("HF_HUB_OFFLINE", "").lower() in ("1", "true", "yes"):
                raise
            _model = SentenceTransformer(settings.EMBEDDING_MODEL_NAME)
    except Exception as exc:  # noqa: BLE001
        logger.warning(
            "sentence-transformers model '%s' unavailable (%s); "
            "falling back to TF-IDF similarity engine.",
            settings.EMBEDDING_MODEL_NAME,
            exc,
        )
        _model_load_failed = True
        _model = None
    return _model


def _tfidf_similarities(query: str, corpus: List[str]) -> np.ndarray:
    vectorizer = TfidfVectorizer().fit([query] + corpus)
    vectors = vectorizer.transform([query] + corpus)
    sims = cosine_similarity(vectors[0:1], vectors[1:]).flatten()
    return sims


def _embedding_similarities(query: str, corpus: List[str]) -> Optional[np.ndarray]:
    model = _get_sentence_transformer()
    if model is None:
        return None
    try:
        embeddings = model.encode([query] + corpus, normalize_embeddings=True)
        sims = cosine_similarity([embeddings[0]], embeddings[1:]).flatten()
        return sims
    except Exception as exc:  # noqa: BLE001
        logger.error("Embedding inference failed: %s", exc)
        return None


def _tfidf_similarity_matrix(texts: List[str]) -> np.ndarray:
    vectorizer = TfidfVectorizer().fit(texts)
    vectors = vectorizer.transform(texts)
    return cosine_similarity(vectors)


def _embedding_similarity_matrix(texts: List[str]) -> Optional[np.ndarray]:
    model = _get_sentence_transformer()
    if model is None:
        return None
    try:
        embeddings = model.encode(texts, normalize_embeddings=True)
        return cosine_similarity(embeddings)
    except Exception as exc:  # noqa: BLE001
        logger.error("Embedding inference failed: %s", exc)
        return None


def get_similarity_matrix(texts: List[str]) -> tuple[np.ndarray, str]:
    """Public helper reused by both duplicate-check and clustering: returns
    an (N x N) pairwise cosine-similarity matrix for `texts`, using
    sentence-transformer embeddings when available and transparently
    falling back to TF-IDF otherwise. Returns (matrix, engine_name)."""
    if not texts:
        return np.zeros((0, 0)), "none"
    matrix = _embedding_similarity_matrix(texts)
    if matrix is not None:
        return matrix, "sentence-transformers"
    return _tfidf_similarity_matrix(texts), "tfidf-fallback"


def check_duplicate(
    complaint: str,
    existing_complaints: List[ExistingComplaint],
    category: Optional[str] = None,
    department: Optional[str] = None,
    similarity_threshold: Optional[float] = None,
) -> DuplicateCheckResponse:
    if not complaint or not complaint.strip():
        raise HTTPException(status_code=422, detail="complaint must not be empty.")

    if not existing_complaints:
        return DuplicateCheckResponse(
            is_duplicate=False,
            similarity_score=0.0,
            matched_grievance_id=None,
            matched_description=None,
            matched_status=None,
            engine_used="none",
            message="No existing grievances to compare against.",
        )

    compatible = [
        c
        for c in existing_complaints
        if _is_compatible_metadata(category, department, c.category, c.department)
    ]
    if not compatible:
        return DuplicateCheckResponse(
            is_duplicate=False,
            similarity_score=0.0,
            matched_grievance_id=None,
            matched_description=None,
            matched_status=None,
            engine_used="metadata-filter",
            message="No existing grievances matched the same category or department.",
        )

    corpus = [c.text for c in compatible]

    try:
        sims = _embedding_similarities(complaint, corpus)
        engine = "sentence-transformers"
        if sims is None:
            sims = _tfidf_similarities(complaint, corpus)
            engine = "tfidf-fallback"
    except Exception as exc:  # noqa: BLE001
        logger.error("Duplicate detection failed entirely: %s", exc)
        raise HTTPException(status_code=502, detail="Similarity computation failed.")

    best_idx = int(np.argmax(sims))
    best_score = max(0.0, min(1.0, float(sims[best_idx])))
    matched = compatible[best_idx]

    if similarity_threshold is not None:
        threshold = similarity_threshold
    else:
        threshold = (
            settings.DUPLICATE_SIMILARITY_THRESHOLD_TFIDF
            if engine == "tfidf-fallback"
            else settings.DUPLICATE_SIMILARITY_THRESHOLD
        )

    is_duplicate = best_score >= threshold
    rounded_score = max(0.0, min(1.0, round(best_score, 4)))

    if is_duplicate:
        status_note = f" Current status: {matched.status}." if matched.status else ""
        message = (
            f"Potential duplicate of {matched.id} "
            f"(similarity {rounded_score:.2f} >= threshold {threshold:.2f}, engine: {engine})."
            f"{status_note}"
        )
    else:
        message = (
            f"No sufficiently similar existing grievance was found "
            f"(highest similarity {rounded_score:.2f} < threshold {threshold:.2f})."
        )

    logger.info(
        "Duplicate check via %s engine: best_score=%.3f threshold=%.3f matched=%s",
        engine,
        best_score,
        threshold,
        matched.id if is_duplicate else "none",
    )

    return DuplicateCheckResponse(
        is_duplicate=is_duplicate,
        similarity_score=rounded_score,
        matched_grievance_id=matched.id if is_duplicate else None,
        matched_description=matched.text if is_duplicate else None,
        matched_status=matched.status if is_duplicate else None,
        engine_used=engine,
        message=message,
    )
