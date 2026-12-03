import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

// Saved state of one video for the signed-in user. Toggling is optimistic
// and rolls back (with a toast) when the request fails.
export default function useSaved(videoId) {
  const { user } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [saved, setSaved] = useState(false);
  const uid = user?._id;

  useEffect(() => {
    if (!uid || !videoId) {
      // Signed out: nothing is saved.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSaved(false);
      return undefined;
    }
    let active = true;
    api
      .get(`/library/${videoId}`)
      .then((r) => active && setSaved(r.data.saved))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [uid, videoId]);

  const toggle = useCallback(async () => {
    if (!uid) {
      navigate("/signin", { state: { from: location.pathname } });
      return;
    }
    const next = !saved;
    setSaved(next);
    try {
      await (next
        ? api.put(`/library/${videoId}`)
        : api.delete(`/library/${videoId}`));
      notify(next ? "Saved to your Library" : "Removed from your Library");
    } catch {
      setSaved(!next);
      notify("Could not update your Library. Try again.");
    }
  }, [uid, saved, videoId, navigate, location.pathname, notify]);

  return { saved, toggle };
}
