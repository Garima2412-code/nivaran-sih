"""
Deterministic priority safety net with context-aware hazard detection.

The LLM (or fallback classifier) proposes a priority, and this module evaluates
whether the complaint indicates an active public-safety risk. It can only ever
ESCALATE priority, never downgrade it, and inspects nearby negation/benign
context so harmless mentions of safety keywords do not cause false alarms.
"""

import re
from typing import List, Optional, Tuple
from app.data.departments import VALID_PRIORITIES

_PRIORITY_RANK = {p: i for i, p in enumerate(VALID_PRIORITIES)}  # LOW=0 ... CRITICAL=3

_NEGATION_PREFIX = re.compile(
    r"\b(?:no|not|never|without|neither|nor|none|nothing|false alarm|not a|no sign of|"
    r"already resolved|already fixed|repaired|cleared)\b",
    re.IGNORECASE,
)

# Direct critical public-safety hazards (pattern, human-readable hazard label)
_CRITICAL_HAZARDS: List[Tuple[str, str]] = [
    (r"\bopen manhole\b|\bmanhole\b.{0,20}\bopen\b|\buncovered manhole\b|\bmissing manhole cover\b", "open or uncovered manhole"),
    (r"\b(?:exposed|live|naked|hanging|snapped)\s+(?:electric(?:al)?\s+)?wires?\b|\belectrocut\w*\b", "exposed or live electrical wire hazard"),
    (r"\bfallen\s+electric(?:al|ity)?\s+pole\b|\belectric(?:al|ity)?\s+pole\b.{0,20}\b(?:fell|fallen|collaps\w*|leaning)\b", "fallen electrical pole hazard"),
    (r"\b(?:fallen|snapped|broken)\s+(?:high[- ]tension\s+)?power\s+line\b|\bdamaged\s+live\s+wire\b", "damaged or fallen power line"),
    (r"\bgas leak(?:age)?\b", "gas leak emergency"),
    (r"\b(?:collapsed|collapsing|caved[- ]in)\s+(?:building|wall|structure|bridge|roof|ceiling)\b|\bbuilding\s+collaps\w*\b|\bstructural\s+(?:damage|collapse)\b", "structural damage or collapse risk"),
    (r"\bfire\s+hazard\b|\b(?:transformer|electrical|pole|panel|cable)\b.{0,25}\b(?:spark\w*|fire|burn\w*|blast|explod\w*)\b", "electrical or fire hazard"),
    (r"\bcontaminat(?:ed|ion)\s+(?:drinking\s+|tap\s+)?water\b|\b(?:drinking\s+|tap\s+)?water\b.{0,20}\bcontaminat\w*\b|\bsewage\b.{0,25}\b(?:mixing|mixed)\b.{0,25}\bdrinking water\b|\bmuddy\b.{0,20}\bsmells?\s+bad\b", "water contamination risk"),
    (r"\b(?:collapsed|caved[- ]in)\s+road\b|\bsinkhole\b|\broad\s+washout\b", "severe structural road collapse"),
    (r"\bchild(?:ren)?\s+(?:fell|falling|almost fell)\b|\blife[- ]threatening\b|\bimmediate\s+danger\b", "immediate threat to public life"),
    (r"\b(?:death|died|drowning|drown)\b", "life-safety incident"),
]

# Context enhancers (only elevate to CRITICAL when paired with a real civic hazard)
_SENSITIVE_ZONE_PATTERNS = [
    r"\b(?:near|outside|front of)\s+(?:a\s+)?(?:school|hospital|clinic|daycare|college)\b",
    r"\bhospital\b",
]

_ACTIVE_HAZARD_PATTERN = (
    r"\b(?:manhole|wire|cable|pole|spark\w*|fire|leak\w*|contaminat\w*|sewage|pothole|sinkhole|"
    r"collaps\w*|flood\w*|broken|damaged|outage|blackout|overflow\w*|dark(?:ness)?|blocking|fell)\b"
)

_HIGH_HAZARDS: List[Tuple[str, str]] = [
    (r"\bdeep\s+pothole\b|\bsevere\s+road\s+damage\b|\bpothole\b", "severe road or pothole danger"),
    (r"\b(?:almost\s+fell|nearly\s+fell|fell\s+(?:down|into|over))\b|\binjur\w*\b", "physical injury risk"),
    (r"\bno\s+water\s+supply\b|\bleaking\s+for\s+(?:\d+|two|three|four|five|several)\s+days?\b", "prolonged essential water disruption"),
    (r"\bsewage\b.{0,20}\boverflow\w*\b|\boverflow\w*\b|\bblocked\s+drain\b", "drainage overflow or sanitation hazard"),
    (r"\b(?:road\s+safety|safety\s+risk|safety\s+hazard|dangerous)\b", "reported public safety hazard"),
    (r"\b(?:power\s+outage|power\s+cut(?:off)?|no\s+electricity|no\s+power|blackout|electricity.{0,20}(?:cut\w*|outage|interrupt\w*))\b", "prolonged power outage"),
    (r"\b(?:voltage\s+fluctuat\w*|transformer\s+fault|feeder\s+fault|damaged\s+power\s+line)\b", "electrical infrastructure fault"),
    (r"\bfallen\s+tree\b", "fallen tree obstruction"),
]

_MEDIUM_KEYWORDS: List[Tuple[str, str]] = [
    (r"\bnot\s+(?:been\s+)?collected\b|\bgarbage\b|\billegal\s+dumping\b", "sanitation issue"),
    (r"\bstreetlight\b|\bnot\s+working\b", "civic utility outage"),
    (r"\bovergrown\b|\bmosquito\b", "public maintenance issue"),
]


def _has_unnegated_match(text: str, pattern: str) -> bool:
    for match in re.finditer(pattern, text, re.IGNORECASE):
        window_start = max(0, match.start() - 40)
        prefix = text[window_start : match.start()]
        # Ignore matches immediately preceded by negation unless contradicted later
        if _NEGATION_PREFIX.search(prefix):
            continue
        return True
    return False


def _matches_first_hazard(
    text: str, rules: List[Tuple[str, str]]
) -> Optional[str]:
    for pattern, label in rules:
        if _has_unnegated_match(text, pattern):
            return label
    return None


def evaluate_safety_risk(complaint_text: str, llm_priority: str) -> dict:
    """Evaluate safety risk contextually and return escalation details.

    Returns dict with keys:
      - final_priority: str
      - escalated: bool
      - safety_risk: bool
      - safety_priority: str
      - safety_reason: Optional[str]
    """
    text = (complaint_text or "").strip().lower()

    if llm_priority not in _PRIORITY_RANK:
        llm_priority = "MEDIUM"

    rule_priority = "LOW"
    matched_reason: Optional[str] = None
    safety_risk = False

    critical_label = _matches_first_hazard(text, _CRITICAL_HAZARDS) if text else None
    if critical_label:
        rule_priority = "CRITICAL"
        safety_risk = True
        matched_reason = f"Safety hazard detected: {critical_label}."
    elif text and any(_has_unnegated_match(text, p) for p in _SENSITIVE_ZONE_PATTERNS):
        if _has_unnegated_match(text, _ACTIVE_HAZARD_PATTERN):
            rule_priority = "CRITICAL"
            safety_risk = True
            matched_reason = "Active civic hazard reported near a sensitive public zone (school/hospital)."

    if rule_priority == "LOW" and text:
        high_label = _matches_first_hazard(text, _HIGH_HAZARDS)
        if high_label:
            rule_priority = "HIGH"
            # Treat explicit danger/injury/outage hazards as elevated risk;
            # keyword-only non-safety requests remain safety_risk=False unless dangerous.
            if any(
                term in high_label
                for term in ("danger", "injury", "hazard", "sanitation", "fallen tree", "power", "electrical")
            ):
                safety_risk = "danger" in high_label or "injury" in high_label or "hazard" in high_label or "electrical" in high_label or "fallen tree" in high_label
            matched_reason = f"High-priority condition detected: {high_label}."

    if rule_priority == "LOW" and text:
        med_label = _matches_first_hazard(text, _MEDIUM_KEYWORDS)
        if med_label:
            rule_priority = "MEDIUM"

    # Special case: explicit accident danger unless negated
    if rule_priority in ("LOW", "MEDIUM") and text and _has_unnegated_match(text, r"\baccident\b"):
        if not re.search(r"\b(?:prevent|avoid)\s+(?:future\s+)?accidents?\b", text):
            rule_priority = "HIGH"
            safety_risk = True
            matched_reason = "High-priority condition detected: accident risk reported."

    escalated = _PRIORITY_RANK[rule_priority] > _PRIORITY_RANK[llm_priority]
    final_priority = rule_priority if escalated else llm_priority

    return {
        "final_priority": final_priority,
        "escalated": escalated,
        "safety_risk": safety_risk,
        "safety_priority": rule_priority,
        "safety_reason": matched_reason if safety_risk or escalated else None,
    }


def apply_safety_rules(complaint_text: str, llm_priority: str) -> tuple[str, bool]:
    """Backwards-compatible wrapper returning (final_priority, was_escalated)."""
    res = evaluate_safety_risk(complaint_text, llm_priority)
    return res["final_priority"], res["escalated"]
