import axios from "axios";
import { TOKEN_STORAGE_KEY } from "../utils/constants";

// In development the Vite proxy forwards /api to Express.
// In production VITE_API_URL points at the deployed Render API.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  headers: { "Content-Type": "application/json" },
});

// Attach the JWT to every request after login.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Convert Axios errors into a small, predictable object for the UI.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const payload = error.response?.data;
    return Promise.reject({
      status: error.response?.status,
      message:
        payload?.message ||
        error.message ||
        "Something went wrong. Please try again.",
      errors: payload?.errors,
    });
  }
);

export default api;
