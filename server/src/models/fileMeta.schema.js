import mongoose from "mongoose";
import { DOCUMENT_TYPES } from "../utils/constants.js";

const { Schema } = mongoose;

// Metadata for a file stored in Cloudinary.
// We never store the actual file bytes in MongoDB.
export const fileMetaSchema = new Schema(
  {
    publicId: { type: String, required: true },
    url: { type: String, required: true },
    originalName: { type: String, default: "" },
    mimeType: { type: String, default: "" },
    bytes: { type: Number, default: 0 },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

// Verification documents need a category so admins know what they are viewing.
export const verificationDocumentSchema = new Schema(
  {
    docType: { type: String, enum: DOCUMENT_TYPES, required: true },
    publicId: { type: String, required: true },
    url: { type: String, required: true },
    originalName: { type: String, default: "" },
    mimeType: { type: String, default: "" },
    bytes: { type: Number, default: 0 },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);
