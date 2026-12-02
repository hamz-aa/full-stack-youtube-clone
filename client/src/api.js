import axios from "axios";

// Single axios instance for all API calls.
// VITE_API_URL should include the /api prefix, e.g. http://localhost:8080/api
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

export default api;
