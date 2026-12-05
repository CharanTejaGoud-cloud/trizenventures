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

export const homeForRole = (role) =>
  role === ROLES.ADMIN ? "/admin" : "/dashboard";
