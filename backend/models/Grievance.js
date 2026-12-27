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
    aiSummary: {
      type: String,
      default: "",
    },
    aiSuggestedDepartment: {
      type: String,
      default: "",
    },
    aiSuggestedAction: {
      type: String,
      default: "",
    },
    severity: {
      type: String,
      default: "",
    },
    resolutionNote: {
      type: String,
      default: "",
    },
    actionsTaken: {
      type: String,
      default: "",
    },
    progressRemarks: [
      {
        remark: { type: String, required: true, trim: true },
        addedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        addedByName: { type: String, default: "" },
        addedAt: { type: Date, default: Date.now },
      },
    ],
    attachments: [
      {
        url: { type: String, required: true },
        filename: { type: String, required: true },
        originalName: { type: String, default: "" },
        mimetype: { type: String, required: true },
        size: { type: Number, required: true },
        uploadedAt: { type: Date, default: Date.now },
        imageHash: { type: String, default: "" },
        fileHash: { type: String, default: "" },
        verification: {
          status: {
            type: String,
            enum: ["Verified", "Needs Review", "Potentially Irrelevant", "Unverified"],
            default: "Unverified",
          },
          summary: { type: String, default: "" },
          reasons: [{ type: String }],
          relevance: {
            status: { type: String, default: "" },
            confidence: { type: Number, default: 0 },
            reason: { type: String, default: "" },
            detectedScene: { type: String, default: null },
          },
          duplicate: {
            isDuplicate: { type: Boolean, default: false },
            matchedGrievanceId: { type: String, default: null },
            matchedGrievanceRef: { type: String, default: null },
            similarityScore: { type: Number, default: 0 },
            hammingDistance: { type: Number, default: null },
          },
          authenticity: {
            assessment: { type: String, default: "" },
            isUncertain: { type: Boolean, default: true },
            disclaimer: { type: String, default: "" },
            note: { type: String, default: "" },
            signals: [{ type: String }],
          },
          metadata: {
            hasExif: { type: Boolean, default: false },
            captureDate: { type: String, default: null },
            gps: {
              lat: { type: Number, default: null },
              lng: { type: Number, default: null },
            },
            cameraMake: { type: String, default: null },
            cameraModel: { type: String, default: null },
            software: { type: String, default: null },
            width: { type: Number, default: null },
            height: { type: Number, default: null },
            format: { type: String, default: null },
            note: { type: String, default: "" },
          },
          engineUsed: { type: String, default: "" },
          checkedAt: { type: Date, default: null },
        },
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
    statusHistory: [
      {
        status: { type: String },
        note: { type: String, default: "" },
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        changedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Grievance", grievanceSchema);