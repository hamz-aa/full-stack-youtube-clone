import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import api, { setAccessToken, setAuthFailureHandler } from "../api";
import { googleIdToken } from "../firebase";

// Marks that this browser probably has a refresh cookie, so the app only asks
// the server to restore a session when there is one to restore.
const SESSION_FLAG = "kinora.session";
const flag = {
  get: () => {
    try {
      return localStorage.getItem(SESSION_FLAG) === "1";
    } catch {
      return false;
    }
  },
  set: (on) => {
    try {
      if (on) localStorage.setItem(SESSION_FLAG, "1");
      else localStorage.removeItem(SESSION_FLAG);
    } catch {
      // ignore
    }
  },
};

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(flag.get() ? "loading" : "ready");

  useEffect(() => {
    setAuthFailureHandler(() => {
      flag.set(false);
      setUser(null);
    });
    if (!flag.get()) return undefined;
    let active = true;
    api
      .post("/auth/refresh")
      .then((res) => {
        if (!active) return;
        setAccessToken(res.data.accessToken);
        setUser(res.data.user);
      })
      .catch(() => flag.set(false))
      .finally(() => active && setStatus("ready"));
    return () => {
      active = false;
    };
  }, []);

  const startSession = useCallback((data) => {
    setAccessToken(data.accessToken);
    flag.set(true);
    setUser(data.user);
    setStatus("ready");
    return data.user;
  }, []);

  const signIn = useCallback(
    async (credentials) =>
      startSession((await api.post("/auth/signin", credentials)).data),
    [startSession]
  );

  const signUp = useCallback(
    async ({ name, email, password }) => {
      await api.post("/auth/signup", { name, email, password });
      // Signing up does not start a session: sign in with the new account.
      return signIn({ name, password });
    },
    [signIn]
  );

  const signInWithGoogle = useCallback(async () => {
    const idToken = await googleIdToken();
    return startSession((await api.post("/auth/google", { idToken })).data);
  }, [startSession]);

  const signOut = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // The local session ends either way.
    }
    setAccessToken(null);
    flag.set(false);
    setUser(null);
  }, []);

  // Local mirror of the server-side subscription list.
  const setSubscribed = useCallback((channelId, on) => {
    setUser((u) => {
      if (!u) return u;
      const rest = (u.subscribedUsers ?? []).filter((id) => id !== channelId);
      return { ...u, subscribedUsers: on ? [...rest, channelId] : rest };
    });
  }, []);

  // Profile edits: replace the stored user.
  const updateUser = useCallback((next) => setUser(next), []);

  // A fresh session from the server (e.g. after a password change).
  const applySession = useCallback(
    (data) => startSession(data),
    [startSession]
  );

  const value = useMemo(
    () => ({
      user,
      status,
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      setSubscribed,
      updateUser,
      applySession,
    }),
    [
      user,
      status,
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      setSubscribed,
      updateUser,
      applySession,
    ]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
