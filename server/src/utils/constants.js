// Shared constants. Keeping these in one place avoids typos across models and validators.

export const ROLES = {
  PROVIDER: "provider",
  ADMIN: "admin",
};

export const APPLICATION_STATUS = {
  DRAFT: "draft",
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
};

export const SERVICE_CATEGORIES = [
  "Cleaning",
  "Home Repairs",
  "Beauty & Wellness",
  "Tutoring",
  "Moving & Packing",
  "Event Services",
  "Healthcare",
  "Photography",
  "Other",
];

export const DOCUMENT_TYPES = ["identity", "certificate"];
export const IDENTITY_DOCUMENT_TYPE = "identity";

export const BCRYPT_ROUNDS = 12;
export const JWT_EXPIRES_IN = "7d";
