import { env } from "../config/env.js";

let authPromise;

// Lazily initialises firebase-admin. Returns null when the service account
// env vars are missing, so callers can answer 503 instead of crashing.
export const getFirebaseAuth = () => {
  if (!env.firebaseConfigured) return null;
  authPromise ??= (async () => {
    const [{ initializeApp, cert, getApps }, { getAuth }] = await Promise.all([
      import("firebase-admin/app"),
      import("firebase-admin/auth"),
    ]);
    const app =
      getApps()[0] ??
      initializeApp({
        credential: cert({
          projectId: env.FIREBASE_PROJECT_ID,
          clientEmail: env.FIREBASE_CLIENT_EMAIL,
          privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\n/g, "\n"),
        }),
      });
    return getAuth(app);
  })();
  return authPromise;
};
