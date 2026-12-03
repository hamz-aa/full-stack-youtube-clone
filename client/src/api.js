import axios from "axios";
import { config } from "./config";

// Single axios instance for all API calls.
// config.apiUrl (VITE_API_URL) includes the /api prefix, e.g. http://localhost:8080/api
//
// The short-lived access token lives only in memory (never localStorage).
// The refresh token is an httpOnly cookie managed by the server.
const api = axios.create({
  baseURL: config.apiUrl,
  withCredentials: true,
});

let accessToken = null;
let onAuthFailure = () => {};

export const setAccessToken = (token) => {
  accessToken = token || null;
};

// Called when a silent refresh fails (session over). Used to clear redux.
export const setAuthFailureHandler = (fn) => {
  onAuthFailure = fn;
};

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

// Share one refresh request between concurrent 401s.
let refreshing = null;
const refreshAccessToken = () => {
  refreshing ??= api
    .post("/auth/refresh")
    .then((res) => {
      setAccessToken(res.data.accessToken);
      return res.data;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
};

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const isAuthRoute = original?.url?.startsWith("/auth/");
    if (error.response?.status !== 401 || original._retry || isAuthRoute) {
      return Promise.reject(error);
    }
    original._retry = true;
    try {
      await refreshAccessToken();
    } catch {
      setAccessToken(null);
      onAuthFailure();
      return Promise.reject(error);
    }
    return api(original);
  }
);

export default api;
