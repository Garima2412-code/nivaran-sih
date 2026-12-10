const mongoose = require("mongoose");

const grievanceSchema = new mongoose.Schema(
  {
    grievanceId: {
      type: String,
      unique: true,
      required: true, // generated in the controller before save
    },
    citizen: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
    },
    department: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Department",
  default: null,
},
    category: {
      type: String,
      trim: true,
      default: "Uncategorized", // filled by AI backend, or manually as fallback
    },
   assignedTo: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "User",
  default: null,
},
    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium",
    },
    status: {
      type: String,
      enum: ["SUBMITTED", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "CLOSED"],
      default: "SUBMITTED",
    },
    location: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      address: { type: String, trim: true, default: "" },
    },
    duplicateOf: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Grievance",
      },
    ],
    slaRiskScore: {
      type: Number, // 0 to 1, higher = closer to breaching SLA
      default: 0,
    },
    slaDueAt: {
      type: Date,
      default: null,
    },
    slaStatus: {
      type: String,
      enum: ["WITHIN_SLA", "APPROACHING_DEADLINE", "BREACHED", "ESCALATED"],
      default: "WITHIN_SLA",
    },
    isEscalated: {
      type: Boolean,
      default: false,
    },
    escalatedAt: {
      type: Date,
      default: null,
    },
    escalationLevel: {
      type: Number,
      default: 0,
    },
    escalationReason: {
      type: String,
      default: "",
    },
    safetyRisk: {
      type: Boolean,
      default: false,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    aiConfidence: {
      type: Number,
      default: null,
    },
    aiMetadata: {
      issue: { type: String, default: "" },
      location: { type: String, default: null },
      duration: { type: String, default: null },
      subCategory: { type: String, default: null },
      isFallback: { type: Boolean, default: false },
      fieldOrigins: { type: mongoose.Schema.Types.Mixed, default: null },
    },
    aiSummary: {
      type: String,
      default: "",
    },
    resolutionNote: {
      type: String,
      default: "",
    },
    attachments: [
      {
        url: { type: String, required: true },
        filename: { type: String, required: true },
        originalName: { type: String, default: "" },
        mimetype: { type: String, required: true },
        size: { type: Number, required: true },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    feedback: {
      rating: { type: Number, min: 1, max: 5, default: null },
      comment: { type: String, trim: true, maxlength: 1000, default: "" },
      submittedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
      submittedAt: { type: Date, default: null },
    },
    escalationHistory: [
      {
        level: { type: Number, default: 1 },
        triggerType: {
          type: String,
          enum: ["SLA_BREACH", "SAFETY", "MANUAL"],
        },
        reason: { type: String, default: "" },
        previousPriority: { type: String },
        newPriority: { type: String },
        triggeredAt: { type: Date, default: Date.now },
        triggeredBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          default: null,
        },
      },
    ],
    statusHistory: [
      {
        status: { type: String },
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        changedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Grievance", grievanceSchema);