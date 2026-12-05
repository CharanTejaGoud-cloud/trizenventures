export const TOKEN_STORAGE_KEY = "trizen_token";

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

export const DOCUMENT_TYPES = {
  IDENTITY: "identity",
  CERTIFICATE: "certificate",
};

export const DOCUMENT_TYPE_OPTIONS = [
  { value: DOCUMENT_TYPES.IDENTITY, label: "Identity document" },
  { value: DOCUMENT_TYPES.CERTIFICATE, label: "Certificate" },
];

export const DOCUMENT_TYPE_LABELS = {
  [DOCUMENT_TYPES.IDENTITY]: "Identity document",
  [DOCUMENT_TYPES.CERTIFICATE]: "Certificate",
};

export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
export const ALLOWED_DOCUMENT_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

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

export const MAX_PROFILE_CATEGORIES = 5;
export const MAX_PROFILE_SKILLS = 20;
export const MAX_PROFILE_PHOTO_BYTES = 5 * 1024 * 1024;
export const ALLOWED_PROFILE_PHOTO_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export const homeForRole = (role) =>
  role === ROLES.ADMIN ? "/admin" : "/dashboard";
