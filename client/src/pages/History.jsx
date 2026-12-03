import { useState } from "react";
import api from "../api";
import { EmptyState } from "../components/State";
import Button from "../components/ui/Button";
import IconButton from "../components/ui/IconButton";
import VideoGrid from "../components/video/VideoGrid";
import VideoRow from "../components/video/VideoRow";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import useDocumentTitle from "../hooks/useDocumentTitle";
import useFeed from "../hooks/useFeed";
import { dayLabel } from "../utils/format";
import "./pages.css";

export default function History() {
  useDocumentTitle("History");
  const { user, status } = useAuth();
  const { notify } = useToast();
  const [confirming, setConfirming] = useState(false);
  const feed = useFeed(
    (page, limit) =>
      user
        ? api.get("/history", { params: { page, limit } }).then((r) => r.data)
        : Promise.resolve([]),
    user?._id ?? "guest",
    15
  );

  const remove = async (video) => {
    let index = -1;
    feed.mutate((items) => {
      index = items.findIndex((v) => v._id === video._id);
      return items.filter((v) => v._id !== video._id);
    });
    try {
      await api.delete(`/history/${video._id}`);
    } catch {
      feed.mutate((items) => {
        const next = [...items];
        next.splice(Math.max(0, Math.min(index, next.length)), 0, video);
        return next;
      });
      notify("Could not remove it. Try again.");
    }
  };

  const clearAll = async () => {
    const before = feed.items;
    setConfirming(false);
    feed.mutate(() => []);
    try {
      await api.delete("/history");
      notify("Watch history cleared");
    } catch {
      feed.mutate(() => before);
      notify("Could not clear your history. Try again.");
    }
  };

  let body;
  if (status === "loading") {
    body = <VideoGrid feed={{ ...feed, status: "loading" }} rows />;
  } else if (!user) {
    body = (
      <EmptyState
        icon="history"
        title="Sign in to see your history"
        text="Pick up where you left off, right from here."
        action={<Button to="/signin">Sign in</Button>}
      />
    );
  } else {
    body = (
      <VideoGrid
        feed={feed}
        rows
        groupBy={(v) => dayLabel(v.watchedAt)}
        renderItem={(video) => (
          <div className="item" key={video._id}>
            <VideoRow video={video} />
            <div className="item__actions">
              <IconButton
                icon="close"
                variant="ghost"
                label={`Remove ${video.title} from history`}
                onClick={() => remove(video)}
              />
            </div>
          </div>
        )}
        empty={
          <EmptyState
            icon="history"
            title="No watch history yet"
            text="Videos you watch are listed here, newest first."
            action={
              <Button to="/" variant="outline">
                Find something to watch
              </Button>
            }
          />
        }
      />
    );
  }

  const hasItems = user && feed.status === "ready" && feed.items.length > 0;

  return (
    <div className="page page--narrow">
      <div className="page__head">
        <h1 className="page__title">Watch history</h1>
        {hasItems &&
          (confirming ? (
            <div className="item__actions" role="group" aria-label="Confirm">
              <Button variant="danger" size="sm" onClick={clearAll}>
                Yes, clear all
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirming(false)}
              >
                Cancel
              </Button>
            </div>
          ) : (
            <Button
              variant="outline"
              size="sm"
              icon="trash"
              onClick={() => setConfirming(true)}
            >
              Clear all history
            </Button>
          ))}
      </div>
      {body}
    </div>
  );
}
