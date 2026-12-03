import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../../api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { patchChannel } from "../../hooks/useChannel";
import Button from "../ui/Button";

// Optimistic: the button flips at once and rolls back if the request fails.
export default function SubscribeButton({ channel }) {
  const { user, setSubscribed } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);

  if (!channel || user?._id === channel._id) return null;
  const subscribed = Boolean(user?.subscribedUsers?.includes(channel._id));

  const apply = (on) => {
    setSubscribed(channel._id, on);
    patchChannel(channel._id, {
      subscribers: Math.max(0, (channel.subscribers ?? 0) + (on ? 1 : -1)),
    });
  };

  const toggle = async () => {
    if (!user) {
      navigate("/signin", { state: { from: location.pathname } });
      return;
    }
    const next = !subscribed;
    apply(next);
    setBusy(true);
    try {
      await api.put(`/users/${next ? "sub" : "unsub"}/${channel._id}`);
    } catch {
      setSubscribed(channel._id, subscribed);
      patchChannel(channel._id, { subscribers: channel.subscribers ?? 0 });
      notify("Could not update your subscription. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      variant="light"
      pressed={subscribed}
      onClick={toggle}
      disabled={busy}
    >
      {subscribed ? "Subscribed" : "Subscribe"}
    </Button>
  );
}
