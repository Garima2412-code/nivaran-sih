const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { Duplex } = require("node:stream");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const axios = require("axios");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-key";

const Grievance = require("../models/Grievance");
const Department = require("../models/Department");
const User = require("../models/User");
const {
  evaluateSlaForGrievance,
  recalculateSlaRisk,
} = require("../services/slaService");
const { parseAnalyticsFilters } = require("../services/analyticsService");
const app = require("../server");

const createTestToken = (userId) =>
  jwt.sign({ id: userId.toString() }, process.env.JWT_SECRET, {
    expiresIn: "1h",
  });

/**
 * Dispatches a request through the full Express 5 app in-memory (including
 * middleware, body parsers, auth, validators, controllers, and error handlers)
 * without opening a TCP port.
 */
const dispatchRequest = async ({ method = "GET", path = "/", headers = {}, body = null }) => {
  let rawBuffer = Buffer.alloc(0);
  const reqHeaders = {};
  for (const [k, v] of Object.entries(headers)) {
    reqHeaders[k.toLowerCase()] = v;
  }

  if (body instanceof FormData) {
    const reqInit = new Request("http://localhost" + path, { method, body });
    reqHeaders["content-type"] = reqInit.headers.get("content-type");
    rawBuffer = Buffer.from(await reqInit.arrayBuffer());
  } else if (Buffer.isBuffer(body)) {
    rawBuffer = body;
  } else if (body && typeof body === "object") {
    rawBuffer = Buffer.from(JSON.stringify(body), "utf8");
    if (!reqHeaders["content-type"]) reqHeaders["content-type"] = "application/json";
  }

  if (rawBuffer.length > 0 && !reqHeaders["content-length"]) {
    reqHeaders["content-length"] = String(rawBuffer.length);
  }

  const fakeSocket = new Duplex({
    read() {},
    write(_chunk, _encoding, cb) {
      cb();
    },
  });
  fakeSocket.remoteAddress = "127.0.0.1";
  fakeSocket.encrypted = false;
  fakeSocket.setTimeout = () => fakeSocket;

  const req = new http.IncomingMessage(fakeSocket);
  req.method = method;
  req.url = path;
  req.originalUrl = path;
  req.headers = reqHeaders;
  req.push(rawBuffer.length > 0 ? rawBuffer : null);
  if (rawBuffer.length > 0) req.push(null);
  req.complete = true;

  const res = new http.ServerResponse(req);
  res.assignSocket(fakeSocket);
  const chunks = [];
  const origWrite = res.write.bind(res);
  res.write = (chunk, encoding, cb) => {
    if (chunk) {
      chunks.push(
        Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), encoding)
      );
    }
    return origWrite(chunk, encoding, cb);
  };

  return await new Promise((resolve, reject) => {
    const origEnd = res.end.bind(res);
    res.end = (chunk, encoding, cb) => {
      if (chunk && typeof chunk !== "function") {
        chunks.push(
          Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), encoding)
        );
      }
      origEnd(chunk, encoding, cb);
      // http.ServerResponse prepends raw HTTP status+headers onto socket writes,
      // while our chunks array captures only the body payloads written to res.
      const text = Buffer.concat(chunks).toString("utf8");
      let parsed = null;
      try {
        parsed = text ? JSON.parse(text) : null;
      } catch {
        parsed = text;
      }
      resolve({
        status: res.statusCode,
        headers: res.getHeaders(),
        body: parsed,
        text,
      });
    };
    app.handle(req, res, reject);
  });
};

// ---------------------------------------------------------------------------
// 1. SLA Monitoring & Escalation Unit Tests
// ---------------------------------------------------------------------------

test("SLA evaluation distinguishes within SLA, approaching deadline, overdue escalation, and prevents duplicate escalation", async () => {
  const now = new Date("2026-12-10T12:00:00.000Z");

  const within = evaluateSlaForGrievance(
    {
      status: "SUBMITTED",
      priority: "Low",
      createdAt: new Date(now.getTime() - 10 * 3600000), // 10h elapsed / 72h SLA
      department: { slaHours: 72 },
      slaRiskScore: 0,
      escalationHistory: [],
    },
    now
  );
  assert.equal(within.slaStatus, "WITHIN_SLA");
  assert.equal(within.shouldEscalate, false);
  assert.ok(within.riskScore < 0.7);

  const approaching = evaluateSlaForGrievance(
    {
      status: "ASSIGNED",
      priority: "Medium",
      createdAt: new Date(now.getTime() - 56 * 3600000), // 56h / 72h (~0.78)
      department: { slaHours: 72 },
      slaRiskScore: 0.5,
      escalationHistory: [],
    },
    now
  );
  assert.equal(approaching.slaStatus, "APPROACHING_DEADLINE");
  assert.equal(approaching.shouldEscalate, false);
  assert.ok(approaching.riskScore >= 0.7 && approaching.riskScore < 1);

  const overdue = evaluateSlaForGrievance(
    {
      status: "IN_PROGRESS",
      priority: "Low",
      createdAt: new Date(now.getTime() - 80 * 3600000), // past 72h
      department: { slaHours: 72 },
      slaRiskScore: 0.8,
      escalationLevel: 0,
      escalationHistory: [],
    },
    now
  );
  assert.equal(overdue.slaStatus, "ESCALATED");
  assert.equal(overdue.shouldEscalate, true);
  assert.equal(overdue.riskScore, 1);
  assert.equal(overdue.newEscalationEntry.triggerType, "SLA_BREACH");
  assert.equal(overdue.newEscalationEntry.newPriority, "High");

  // Already escalated -> no duplicate escalation entry
  const alreadyEscalated = evaluateSlaForGrievance(
    {
      status: "IN_PROGRESS",
      priority: "High",
      createdAt: new Date(now.getTime() - 100 * 3600000),
      department: { slaHours: 72 },
      slaRiskScore: 1,
      slaStatus: "ESCALATED",
      isEscalated: true,
      escalationLevel: 1,
      escalationHistory: [overdue.newEscalationEntry],
    },
    now
  );
  assert.equal(alreadyEscalated.slaStatus, "ESCALATED");
  assert.equal(alreadyEscalated.shouldEscalate, false);
  assert.equal(alreadyEscalated.newEscalationEntry, null);
});

test("recalculateSlaRisk persists escalation updates on overdue DB records once", async () => {
  const origFind = Grievance.find;
  let savedCount = 0;
  const mockDoc = {
    status: "SUBMITTED",
    priority: "Medium",
    createdAt: new Date(Date.now() - 100 * 3600000),
    department: { slaHours: 48 },
    slaRiskScore: 0.4,
    slaStatus: "WITHIN_SLA",
    isEscalated: false,
    escalationLevel: 0,
    escalationHistory: [],
    async save() {
      savedCount++;
      return this;
    },
  };

  Grievance.find = () => ({
    populate: async () => [mockDoc],
  });

  try {
    const firstRun = await recalculateSlaRisk();
    assert.equal(firstRun.checked, 1);
    assert.equal(firstRun.newlyEscalated, 1);
    assert.equal(mockDoc.priority, "High");
    assert.equal(mockDoc.slaStatus, "ESCALATED");
    assert.equal(mockDoc.isEscalated, true);
    assert.equal(mockDoc.escalationHistory.length, 1);
    assert.equal(savedCount, 1);

    const secondRun = await recalculateSlaRisk();
    assert.equal(secondRun.newlyEscalated, 0);
    assert.equal(mockDoc.escalationHistory.length, 1);
    assert.equal(savedCount, 1);
  } finally {
    Grievance.find = origFind;
  }
});

// ---------------------------------------------------------------------------
// 2. Backend Grievance Workflow Integration (Duplicate + Safety + Fallback)
// ---------------------------------------------------------------------------

test("POST /api/grievances integrates AI extraction, duplicate detection, safety escalation, and safe AI fallback", async () => {
  const citizenId = new mongoose.Types.ObjectId();
  const deptId = new mongoose.Types.ObjectId();
  const existingGrievanceObjId = new mongoose.Types.ObjectId();
  const token = createTestToken(citizenId);

  const origUserFindById = User.findById;
  const origDeptFindOne = Department.findOne;
  const origGrievanceFind = Grievance.find;
  const origGrievanceCreate = Grievance.create;
  const origAxiosPost = axios.post;

  let createdPayload = null;

  User.findById = async () => ({
    _id: citizenId,
    name: "Test Citizen",
    email: "citizen@example.com",
    role: "citizen",
  });
  Department.findOne = async () => ({
    _id: deptId,
    name: "Electricity Board",
    category: "Electricity / Power Supply",
    slaHours: 48,
  });
  Grievance.find = () => ({
    select: () => ({
      populate: () => ({
        sort: () => ({
          limit: async () => [
            {
              _id: existingGrievanceObjId,
              grievanceId: "GRV-EXIST-01",
              description: "Exposed live electrical wire near Main Gate.",
              category: "Electricity / Power Supply",
              department: { name: "Electricity Board" },
              status: "SUBMITTED",
              location: { address: "Main Gate" },
            },
          ],
        }),
      }),
    }),
  });
  Grievance.create = async (doc) => {
    createdPayload = doc;
    return {
      ...doc,
      _id: new mongoose.Types.ObjectId(),
      createdAt: new Date(),
      async populate() {
        return this;
      },
      toObject() {
        return { ...this };
      },
    };
  };

  try {
    // Case A: AI service returns safety hazard + duplicate match
    axios.post = async (url) => {
      if (url.endsWith("/api/ai/analyze")) {
        return {
          data: {
            category: "Electricity / Power Supply",
            sub_category: "Damaged Power Line",
            department: "Electricity / Power Supply",
            issue: "Exposed electrical wire",
            priority: "CRITICAL",
            safety_risk: true,
            safety_reason: "Safety hazard detected: exposed or live electrical wire hazard.",
            summary: "Exposed wire hazard reported near Main Gate.",
            confidence: 0.91,
            location: "Main Gate",
            duration: "2 days",
            language: "en",
            language_name: "English",
            is_fallback: false,
            field_origins: { location: "extracted", duration: "extracted" },
          },
        };
      }
      if (url.endsWith("/api/ai/check-duplicate")) {
        return {
          data: {
            is_duplicate: true,
            similarity_score: 0.94,
            matched_grievance_id: "GRV-EXIST-01",
            matched_description: "Exposed live electrical wire near Main Gate.",
            matched_status: "SUBMITTED",
            engine_used: "sentence-transformers",
            message: "Potential duplicate of GRV-EXIST-01.",
          },
        };
      }
      throw new Error(`Unexpected URL: ${url}`);
    };

    const resp1 = await dispatchRequest({
      method: "POST",
      path: "/api/grievances",
      headers: { Authorization: `Bearer ${token}` },
      body: {
        title: "Exposed wire near Main Gate",
        description: "There is an exposed live electrical wire hanging near Main Gate for 2 days.",
        location: { address: "Main Gate" },
      },
    });
    assert.equal(resp1.status, 201);
    const body = resp1.body;
    assert.equal(body.aiProcessed, true);
    assert.equal(body.duplicateDetection.isDuplicate, true);
    assert.equal(body.duplicateDetection.matchedGrievanceId, "GRV-EXIST-01");
    assert.equal(createdPayload.priority, "High");
    assert.equal(createdPayload.safetyRisk, true);
    assert.equal(createdPayload.isEscalated, true);
    assert.equal(createdPayload.slaStatus, "WITHIN_SLA");
    assert.equal(createdPayload.duplicateOf.length, 1);
    assert.equal(
      createdPayload.duplicateOf[0].toString(),
      existingGrievanceObjId.toString()
    );

    // Case B: AI service unavailable -> Node backend does NOT crash and Node safety fallback activates
    axios.post = async () => {
      throw new Error("ECONNREFUSED");
    };
    Department.findOne = async () => null;
    Grievance.find = () => ({
      select: () => ({
        populate: () => ({
          sort: () => ({
            limit: async () => [],
          }),
        }),
      }),
    });

    const resp2 = await dispatchRequest({
      method: "POST",
      path: "/api/grievances",
      headers: { Authorization: `Bearer ${token}` },
      body: {
        title: "Open manhole outside gate",
        description: "There is an open manhole on the main pedestrian road.",
      },
    });
    assert.equal(resp2.status, 201);
    assert.equal(resp2.body.aiProcessed, false);
    assert.equal(createdPayload.priority, "High");
    assert.equal(createdPayload.safetyRisk, true);
  } finally {
    User.findById = origUserFindById;
    Department.findOne = origDeptFindOne;
    Grievance.find = origGrievanceFind;
    Grievance.create = origGrievanceCreate;
    axios.post = origAxiosPost;
  }
});

// ---------------------------------------------------------------------------
// 3. Voice Transcription Backend Route Tests
// ---------------------------------------------------------------------------

test("POST /api/grievances/transcribe handles valid multipart audio, invalid types, empty audio, and AI failure", async () => {
  const citizenId = new mongoose.Types.ObjectId();
  const token = createTestToken(citizenId);
  const origUserFindById = User.findById;
  const origFetch = global.fetch;

  User.findById = async () => ({
    _id: citizenId,
    name: "Voice Citizen",
    email: "voice@example.com",
    role: "citizen",
  });

  try {
    // Mock AI service fetch (forward only localhost/ai URL)
    global.fetch = async (url, opts) => {
      if (String(url).includes("/api/ai/transcribe")) {
        return new Response(
          JSON.stringify({
            transcript: "Water supply stopped in Block C.",
            language: "en",
            language_name: "English",
            status: "completed",
            confidence: 0.99,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return origFetch(url, opts);
    };

    // Valid wav multipart upload
    const fd = new FormData();
    fd.append(
      "file",
      new Blob([Buffer.from("RIFF0000WAVEfmt ")], { type: "audio/wav" }),
      "complaint.wav"
    );
    const okResp = await dispatchRequest({
      method: "POST",
      path: "/api/grievances/transcribe",
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    });
    assert.equal(okResp.status, 200);
    assert.equal(okResp.body.transcript, "Water supply stopped in Block C.");
    assert.equal(okResp.body.language, "en");
    assert.equal(okResp.body.status, "completed");

    // Unsupported file type -> 415
    const badFd = new FormData();
    badFd.append(
      "file",
      new Blob([Buffer.from("plain text")], { type: "text/plain" }),
      "note.txt"
    );
    const badResp = await dispatchRequest({
      method: "POST",
      path: "/api/grievances/transcribe",
      headers: { Authorization: `Bearer ${token}` },
      body: badFd,
    });
    assert.equal(badResp.status, 415);

    // Empty file -> 400
    const emptyFd = new FormData();
    emptyFd.append(
      "file",
      new Blob([Buffer.alloc(0)], { type: "audio/wav" }),
      "empty.wav"
    );
    const emptyResp = await dispatchRequest({
      method: "POST",
      path: "/api/grievances/transcribe",
      headers: { Authorization: `Bearer ${token}` },
      body: emptyFd,
    });
    assert.equal(emptyResp.status, 400);

    // Downstream transcription service unavailable -> 503
    global.fetch = async (url, opts) => {
      if (String(url).includes("/api/ai/transcribe")) {
        return new Response(
          JSON.stringify({ detail: "GEMINI_API_KEY missing" }),
          { status: 503, headers: { "Content-Type": "application/json" } }
        );
      }
      return origFetch(url, opts);
    };
    const fdRetry = new FormData();
    fdRetry.append(
      "file",
      new Blob([Buffer.from("RIFF0000WAVEfmt ")], { type: "audio/wav" }),
      "complaint.wav"
    );
    const unavailableResp = await dispatchRequest({
      method: "POST",
      path: "/api/grievances/transcribe",
      headers: { Authorization: `Bearer ${token}` },
      body: fdRetry,
    });
    assert.equal(unavailableResp.status, 503);
  } finally {
    User.findById = origUserFindById;
    global.fetch = origFetch;
  }
});

// ---------------------------------------------------------------------------
// 4. Analytics APIs & Query Validation Tests
// ---------------------------------------------------------------------------

test("parseAnalyticsFilters validates dates, interval, department, and threshold", () => {
  const valid = parseAnalyticsFilters({
    startDate: "2026-12-01",
    endDate: "2026-12-10",
    interval: "week",
    department: new mongoose.Types.ObjectId().toString(),
  });
  assert.equal(valid.interval, "week");
  assert.ok(valid.matchStage.createdAt.$gte instanceof Date);
  assert.ok(valid.matchStage.department instanceof mongoose.Types.ObjectId);

  assert.throws(() => parseAnalyticsFilters({ startDate: "not-a-date" }), /Invalid startDate/);
  assert.throws(
    () => parseAnalyticsFilters({ startDate: "2026-12-10", endDate: "2026-12-01" }),
    /earlier than or equal/
  );
  assert.throws(() => parseAnalyticsFilters({ department: "bad-id" }), /Invalid department/);
  assert.throws(() => parseAnalyticsFilters({ interval: "hourly" }), /Invalid interval/);
});

test("GET /api/analytics/overview and /clusters enforce RBAC, handle empty DB and populated aggregations", async () => {
  const citizenId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();
  const citizenToken = createTestToken(citizenId);
  const adminToken = createTestToken(adminId);

  const origUserFindById = User.findById;
  const origAggregate = Grievance.aggregate;
  const origFind = Grievance.find;
  const origAxiosPost = axios.post;

  User.findById = async (id) => ({
    _id: id,
    name: id.toString() === adminId.toString() ? "Admin" : "Citizen",
    role: id.toString() === adminId.toString() ? "admin" : "citizen",
  });

  try {
    // Unauthenticated -> 401
    const unauth = await dispatchRequest({
      method: "GET",
      path: "/api/analytics/overview",
    });
    assert.equal(unauth.status, 401);

    // Citizen forbidden -> 403
    const forbidden = await dispatchRequest({
      method: "GET",
      path: "/api/analytics/overview",
      headers: { Authorization: `Bearer ${citizenToken}` },
    });
    assert.equal(forbidden.status, 403);

    // Admin + Empty DB -> clean zeroes
    Grievance.aggregate = async () => [
      { totals: [], byStatus: [], byPriority: [], byDepartment: [], trends: [] },
    ];
    const emptyResp = await dispatchRequest({
      method: "GET",
      path: "/api/analytics/overview",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(emptyResp.status, 200);
    assert.equal(emptyResp.body.totals.total, 0);
    assert.deepEqual(emptyResp.body.byDepartment, []);

    // Admin + Populated multi-department aggregation & date filter
    let seenPipeline = null;
    Grievance.aggregate = async (pipeline) => {
      seenPipeline = pipeline;
      return [
        {
          totals: [
            {
              total: 12,
              resolved: 4,
              pending: 8,
              overdue: 2,
              escalated: 3,
              safetyEscalated: 2,
              recurringLinkedCount: 3,
            },
          ],
          byStatus: [
            { _id: "SUBMITTED", count: 5 },
            { _id: "RESOLVED", count: 4 },
            { _id: "IN_PROGRESS", count: 3 },
          ],
          byPriority: [
            { _id: "High", count: 6 },
            { _id: "Medium", count: 4 },
            { _id: "Low", count: 2 },
          ],
          byDepartment: [
            {
              departmentId: new mongoose.Types.ObjectId(),
              departmentName: "Electricity Board",
              category: "Electricity / Power Supply",
              count: 7,
              pending: 5,
              resolved: 2,
              escalated: 2,
            },
            {
              departmentId: new mongoose.Types.ObjectId(),
              departmentName: "Water Supply Board",
              category: "Water Supply",
              count: 5,
              pending: 3,
              resolved: 2,
              escalated: 1,
            },
          ],
          trends: [
            { _id: "2026-12-09", total: 5, resolved: 2, pending: 3 },
            { _id: "2026-12-10", total: 7, resolved: 2, pending: 5 },
          ],
        },
      ];
    };

    const popResp = await dispatchRequest({
      method: "GET",
      path: "/api/analytics/overview?startDate=2026-12-01&endDate=2026-12-10&interval=day",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(popResp.status, 200);
    const popBody = popResp.body;
    assert.equal(popBody.totals.total, 12);
    assert.equal(popBody.totals.overdue, 2);
    assert.equal(popBody.totals.escalated, 3);
    assert.equal(popBody.byDepartment.length, 2);
    assert.equal(popBody.trends.length, 2);
    assert.ok(seenPipeline[0].$match.createdAt.$gte instanceof Date);

    // Invalid query parameter -> 400
    const badQuery = await dispatchRequest({
      method: "GET",
      path: "/api/analytics/overview?startDate=invalid",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(badQuery.status, 400);

    // Clusters endpoint
    Grievance.find = () => ({
      select: () => ({
        populate: () => ({
          sort: () => ({
            limit: async () => [
              {
                grievanceId: "GRV-1",
                title: "Pothole",
                description: "Large pothole near Market",
                category: "Roads",
                department: { name: "Roads & Infrastructure" },
                location: { address: "Market" },
              },
              {
                grievanceId: "GRV-2",
                title: "Pothole",
                description: "Big pothole at Market road",
                category: "Roads",
                department: { name: "Roads & Infrastructure" },
                location: { address: "Market" },
              },
            ],
          }),
        }),
      }),
    });
    axios.post = async () => ({
      data: {
        clusters: [
          {
            cluster_id: "CLUSTER-001",
            count: 2,
            grievance_ids: ["GRV-1", "GRV-2"],
            common_issue_summary: "Large pothole near Market.",
            category: "Roads",
            department: "Roads & Infrastructure",
            location: "Market",
            locations: ["Market"],
          },
        ],
        unclustered_ids: [],
        engine_used: "sentence-transformers",
      },
    });

    const clustersResp = await dispatchRequest({
      method: "GET",
      path: "/api/analytics/clusters",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(clustersResp.status, 200);
    const clustersBody = clustersResp.body;
    assert.equal(clustersBody.clusterCount, 1);
    assert.equal(clustersBody.recurringGrievanceCount, 2);
    assert.equal(clustersBody.clusters[0].cluster_id, "CLUSTER-001");
  } finally {
    User.findById = origUserFindById;
    Grievance.aggregate = origAggregate;
    Grievance.find = origFind;
    axios.post = origAxiosPost;
  }
});
