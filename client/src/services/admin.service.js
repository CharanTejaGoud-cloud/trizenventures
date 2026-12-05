import api from "./api";

export const getAdminStats = async () => {
  const response = await api.get("/admin/stats");
  return response.data.data;
};

export const getAdminApplications = async (query = {}) => {
  const params = {};

  if (query.status) params.status = query.status;
  if (query.search) params.search = query.search;
  if (query.page) params.page = query.page;
  if (query.limit) params.limit = query.limit;

  const response = await api.get("/admin/applications", { params });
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
