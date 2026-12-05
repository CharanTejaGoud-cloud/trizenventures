import mongoose from "mongoose";
import {
  APPLICATION_STATUS,
  IDENTITY_DOCUMENT_TYPE,
  SERVICE_CATEGORIES,
} from "../utils/constants.js";
import {
  fileMetaSchema,
  verificationDocumentSchema,
} from "./fileMeta.schema.js";

const { Schema } = mongoose;

const providerProfileSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true, // one profile per user
      index: true,
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    profilePhoto: {
      type: fileMetaSchema,
      default: null,
    },
    serviceCategories: {
      type: [
        {
          type: String,
          enum: SERVICE_CATEGORIES,
        },
      ],
      default: [],
    },
    skills: {
      type: [{ type: String, trim: true, maxlength: 50 }],
      default: [],
    },
    experienceYears: {
      type: Number,
      min: [0, "Experience cannot be negative"],
      max: [60, "Experience cannot exceed 60 years"],
      default: null,
    },
    serviceLocation: {
      city: { type: String, trim: true, default: "" },
      area: { type: String, trim: true, default: "" },
      state: { type: String, trim: true, default: "" },
      pincode: { type: String, trim: true, default: "" },
    },
    verificationDocuments: {
      type: [verificationDocumentSchema],
      default: [],
    },
    applicationStatus: {
      type: String,
      enum: Object.values(APPLICATION_STATUS),
      default: APPLICATION_STATUS.DRAFT,
      index: true,
    },
    rejectionRemarks: {
      type: String,
      trim: true,
      default: "",
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Used by the dashboard completion indicator.
providerProfileSchema.methods.getCompletionPercent = function () {
  const checks = [
    Boolean(this.phone),
    this.serviceCategories.length > 0,
    this.skills.length > 0,
    Number.isFinite(this.experienceYears),
    Boolean(this.serviceLocation?.city),
    Boolean(this.serviceLocation?.area),
    Boolean(this.profilePhoto?.publicId),
    this.verificationDocuments.some(
      (document) => document.docType === IDENTITY_DOCUMENT_TYPE
    ),
  ];

  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
};

export default mongoose.model("ProviderProfile", providerProfileSchema);
