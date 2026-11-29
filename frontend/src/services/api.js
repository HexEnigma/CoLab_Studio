import axios from "axios";
import { useAuthStore } from "../store/authStore";

// In dev, VITE_API_URL is unset and the relative path "/api/v1/" goes
// through the Vite dev proxy (vite.config.js -> localhost:8000).
// In production, VITE_API_URL points at the Render backend origin.
const API_BASE_URL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api/v1/`
  : "/api/v1/";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Automatically attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().accessToken;
    const isAuthRequest = config.url?.startsWith("auth/");

    // Login, registration, and token-refresh endpoints must remain usable even
    // when local storage contains an expired or malformed JWT.
    if (token && !isAuthRequest) {
      config.headers.Authorization = `Bearer ${token}`;
    } else if (isAuthRequest) {
      delete config.headers.Authorization;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Basic logging for debugging network/auth issues
api.interceptors.request.use(
  (config) => {
    try {
      console.log("[api] Request ->", config.method, config.baseURL + config.url, config.data);
    } catch (e) {
      // swallow
    }
    return config;
  },
  (err) => {
    console.error("[api] Request error", err);
    return Promise.reject(err);
  }
);

api.interceptors.response.use(
  (response) => {
    try {
      console.log("[api] Response <-", response.status, response.config.url, response.data);
    } catch (e) {}
    return response;
  },
  (error) => {
    try {
      console.error("[api] Response error", error.message, error.response ? { status: error.response.status, data: error.response.data } : null, error.request ? "request-sent" : "no-request");
    } catch (e) {}
    return Promise.reject(error);
  }
);

export default api;
