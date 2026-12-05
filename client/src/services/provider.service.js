import api from "./api";

export const getMyProfile = async () => {
  const response = await api.get("/providers/me");
  return response.data.data.profile;
};

export const updateMyProfile = async (payload) => {
  const response = await api.put("/providers/profile", payload);
  return response.data.data.profile;
};

export const uploadMyProfilePhoto = async (file) => {
  const formData = new FormData();
  formData.append("photo", file);

  // Do not set Content-Type manually. The browser adds the multipart boundary.
  const response = await api.post("/providers/photo", formData);
  return response.data.data.profile;
};

export const uploadVerificationDocument = async (file, docType) => {
  const formData = new FormData();
  formData.append("document", file);
  formData.append("docType", docType);

  // Do not set Content-Type manually. The browser adds the multipart boundary.
  const response = await api.post("/providers/documents", formData);
  return response.data.data.profile;
};

export const deleteVerificationDocument = async (documentId) => {
  const response = await api.delete(`/providers/documents/${documentId}`);
  return response.data.data.profile;
};

export const submitApplication = async () => {
  const response = await api.post("/providers/submit");
  return response.data.data.profile;
};

export const getApplicationStatus = async () => {
  const response = await api.get("/providers/status");
  return response.data.data;
};
