import api from "./api";

export const getAdminStats = async () => {
  const response = await api.get("/admin/stats");
  return response.data.data;
};

export const getAdminApplications = async (status) => {
  const response = await api.get("/admin/applications", {
    params: status ? { status } : {},
  });
  return response.data.data;
};

export const getAdminApplication = async (applicationId) => {
  const response = await api.get(`/admin/applications/${applicationId}`);
  return response.data.data.application;
};

export const reviewApplication = async (applicationId, payload) => {
  const response = await api.patch(
    `/admin/applications/${applicationId}/review`,
    payload
  );
  return response.data.data.application;
};
