// The single place that reads and validates build-time environment values
// (VITE_*). Nothing else should touch import.meta.env directly.
const env = import.meta.env;
const errors = [];

const isAbsoluteHttp = (v) => {
  try {
    return ["http:", "https:"].includes(new URL(v).protocol);
  } catch {
    return false;
  }
};

// Only dev and test builds get a default; a production build must be told.
let apiUrl = (env.VITE_API_URL ?? "").trim();
if (!apiUrl && !env.PROD) apiUrl = "http://localhost:8080/api";
if (!apiUrl) {
  errors.push("VITE_API_URL is required (e.g. https://api.example.com/api).");
} else if (!apiUrl.startsWith("/") && !isAbsoluteHttp(apiUrl)) {
  errors.push(
    `VITE_API_URL must be an http(s) URL or a path like /api (got "${apiUrl}").`
  );
}
apiUrl = apiUrl.replace(/\/+$/, "");

// Firebase is optional, but a half-filled config is almost always a mistake.
const firebase = {
  apiKey: env.VITE_FIREBASE_API_KEY || "",
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || "",
  projectId: env.VITE_FIREBASE_PROJECT_ID || "",
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: env.VITE_FIREBASE_APP_ID || "",
};
const firebaseConfigured = Boolean(
  firebase.apiKey && firebase.projectId && firebase.appId
);
if (!firebaseConfigured && Object.values(firebase).some(Boolean)) {
  errors.push(
    "Firebase is partly configured: set VITE_FIREBASE_API_KEY, VITE_FIREBASE_PROJECT_ID and VITE_FIREBASE_APP_ID, or clear all VITE_FIREBASE_* values."
  );
}

export const config = Object.freeze({
  apiUrl,
  firebase,
  firebaseConfigured,
  errors,
});
