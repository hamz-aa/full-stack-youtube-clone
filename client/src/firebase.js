// Firebase is optional and loaded lazily: without VITE_FIREBASE_* values it is
// never downloaded, Google sign-in stays disabled, and the rest of the app
// works. File uploads go through the API (server-side storage driver), not
// through the browser SDK.
import { config } from "./config";

const firebaseConfig = config.firebase;
export const isFirebaseConfigured = config.firebaseConfigured;

let appPromise;
export const getFirebaseApp = () => {
  if (!isFirebaseConfigured)
    return Promise.reject(new Error("Firebase is not configured"));
  appPromise ??= import("firebase/app").then(({ initializeApp }) =>
    initializeApp(firebaseConfig)
  );
  return appPromise;
};

// Opens the Google popup and returns a Firebase ID token for the server.
export const googleIdToken = async () => {
  const app = await getFirebaseApp();
  const { getAuth, GoogleAuthProvider, signInWithPopup } =
    await import("firebase/auth");
  const result = await signInWithPopup(getAuth(app), new GoogleAuthProvider());
  return result.user.getIdToken();
};
