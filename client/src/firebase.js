// Firebase is optional and loaded lazily: without VITE_FIREBASE_* values it is
// never downloaded, Google sign-in and file uploads stay disabled, and the
// rest of the app works.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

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

// Uploads a file to Firebase Storage; reports progress 0-100; resolves with its URL.
export const uploadToStorage = async (file, onProgress) => {
  const app = await getFirebaseApp();
  const { getStorage, ref, uploadBytesResumable, getDownloadURL } =
    await import("firebase/storage");
  const storageRef = ref(getStorage(app), `${Date.now()}-${file.name}`);
  const task = uploadBytesResumable(storageRef, file);
  return new Promise((resolve, reject) => {
    task.on(
      "state_changed",
      (s) =>
        onProgress?.(Math.round((s.bytesTransferred / s.totalBytes) * 100)),
      reject,
      () => getDownloadURL(task.snapshot.ref).then(resolve, reject)
    );
  });
};
