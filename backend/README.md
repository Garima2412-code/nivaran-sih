# JanSahayAI — AI, Automation, Voice & Analytics API Documentation

## 1. Environment Variables

### AI Service (`ai-service/.env.example`)
- `GEMINI_API_KEY`: Gemini API key (leave blank for deterministic fallback mode)
- `GEMINI_MODEL`: Gemini model identifier (default: `gemini-3.6-flash`)
- `EMBEDDING_MODEL_NAME`: Sentence-Transformers model (default: `all-MiniLM-L6-v2`)
- `DUPLICATE_SIMILARITY_THRESHOLD` (default: `0.80`) & `DUPLICATE_SIMILARITY_THRESHOLD_TFIDF` (default: `0.45`)
- `CLUSTER_SIMILARITY_THRESHOLD` (default: `0.75`) & `CLUSTER_SIMILARITY_THRESHOLD_TFIDF` (default: `0.35`)
- `REQUEST_TIMEOUT_SECONDS` (default: `20`)
- `MAX_AUDIO_FILE_SIZE_MB` (default: `10`)

### Node Backend (`backend/.env.example`)
- `PORT` (default: `5000`)
- `MONGO_URI`
- `JWT_SECRET`
- `AI_BACKEND_URL` (default: `http://localhost:8000`)
- `AI_REQUEST_TIMEOUT_MS` (default: `15000`)
- `SLA_APPROACHING_THRESHOLD` (default: `0.7`)
- `MAX_AUDIO_FILE_SIZE_MB` (default: `10`)

---

## 2. AI & Backend Endpoints

### `POST /api/ai/analyze` (FastAPI) & `POST /api/grievances/analyze` (Node)
**Sample Request (`POST /api/ai/analyze`)**
```json
{
  "complaint": "Exposed live electrical wire hanging near Sector 4 Gate for 2 days.",
  "latitude": 12.9716,
  "longitude": 77.5946
}
```
**Sample Response**
```json
{
  "category": "Electricity / Power Supply",
  "sub_category": "Damaged Power Line",
  "issue": "Damaged Power Line",
  "department": "Electricity / Power Supply",
  "priority": "CRITICAL",
  "safety_risk": true,
  "safety_reason": "Safety hazard detected: exposed or live electrical wire hazard.",
  "summary": "Exposed live electrical wire hanging near Sector 4 Gate for 2 days.",
  "location": "Sector 4 Gate",
  "duration": "2 days",
  "latitude": 12.9716,
  "longitude": 77.5946,
  "confidence": 0.85,
  "reason": "...",
  "language": "en",
  "language_name": "English",
  "is_fallback": true,
  "field_origins": {
    "issue": "inferred",
    "location": "extracted",
    "duration": "extracted",
    "category": "inferred",
    "department": "inferred",
    "priority": "safety_escalated",
    "summary": "generated"
  },
  "location_context": { "latitude": 12.9716, "longitude": 77.5946 }
}
```

### `POST /api/ai/check-duplicate` (FastAPI) & `POST /api/grievances/check-duplicate` (Node)
**Sample Request**
```json
{
  "complaint": "Dangerous pothole near ABC School on Main Road.",
  "category": "Roads",
  "existing_complaints": [
    {
      "id": "GRV-1001",
      "text": "Large pothole outside ABC School Main Road.",
      "category": "Roads",
      "status": "SUBMITTED"
    }
  ]
}
```
**Sample Response**
```json
{
  "is_duplicate": true,
  "similarity_score": 0.8924,
  "matched_grievance_id": "GRV-1001",
  "matched_description": "Large pothole outside ABC School Main Road.",
  "matched_status": "SUBMITTED",
  "engine_used": "sentence-transformers",
  "message": "Potential duplicate of GRV-1001 (similarity 0.89 >= threshold 0.80, engine: sentence-transformers). Current status: SUBMITTED."
}
```

### `POST /api/ai/cluster` (FastAPI) & `GET /api/analytics/clusters` (Node, officer/admin)
**Sample Request (`POST /api/ai/cluster`)**
```json
{
  "complaints": [
    {
      "id": "GRV-1",
      "text": "Power cutoff in Indiranagar 100ft Road since morning.",
      "category": "Electricity / Power Supply",
      "department": "Electricity Board",
      "location": "Indiranagar 100ft Road"
    },
    {
      "id": "GRV-2",
      "text": "Electricity outage in Indiranagar 100ft Road all day.",
      "category": "Electricity / Power Supply",
      "department": "Electricity Board",
      "location": "Indiranagar 100ft Road"
    }
  ]
}
```
**Sample Response**
```json
{
  "clusters": [
    {
      "cluster_id": "CLUSTER-001",
      "count": 2,
      "grievance_ids": ["GRV-1", "GRV-2"],
      "similarity_scores": { "GRV-1": 0.88, "GRV-2": 0.88 },
      "common_issue_summary": "Power cutoff in Indiranagar 100ft Road since morning.",
      "category": "Electricity / Power Supply",
      "department": "Electricity Board",
      "location": "Indiranagar 100ft Road",
      "locations": ["Indiranagar 100ft Road"]
    }
  ],
  "unclustered_ids": [],
  "engine_used": "sentence-transformers"
}
```

### `POST /api/ai/transcribe` (FastAPI) & `POST /api/grievances/transcribe` (Node, protected)
Accepts `multipart/form-data` audio upload (`wav`, `mp3`, `m4a`, `ogg`, `webm`, `flac`, `aac`, max `MAX_AUDIO_FILE_SIZE_MB`).
**Sample Response**
```json
{
  "language": "en",
  "language_name": "English",
  "transcript": "There is no water supply in Sector 5 since yesterday morning.",
  "status": "completed",
  "confidence": 0.99
}
```

### `GET /api/grievances-sla/summary`, `/at-risk`, `POST /api/grievances-sla/recalculate`
Tracks `WITHIN_SLA`, `APPROACHING_DEADLINE`, `BREACHED`, and `ESCALATED` states, automatically escalating overdue open grievances once with an `escalationHistory` audit trail via `cronJobs.js`.

### `GET /api/analytics/overview` & `GET /api/analytics/trends` (Node, officer/admin)
Supports query filters: `startDate`, `endDate`, `department`, `interval` (`day` | `week` | `month`).
**Sample Response (`GET /api/analytics/overview`)**
```json
{
  "totals": {
    "total": 12,
    "resolved": 4,
    "pending": 8,
    "overdue": 2,
    "escalated": 3,
    "safetyEscalated": 2,
    "recurring": 3
  },
  "byDepartment": [],
  "byStatus": [],
  "byPriority": [],
  "recurring": { "linkedDuplicatesCount": 3 },
  "trends": [],
  "filters": { "startDate": null, "endDate": null, "department": null, "interval": "day" }
}
```
