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
import "./pages.css";

export default function Library() {
  useDocumentTitle("Library");
  const { user, status } = useAuth();
  const { notify } = useToast();
  const feed = useFeed(
    (page, limit) =>
      user
        ? api.get("/library", { params: { page, limit } }).then((r) => r.data)
        : Promise.resolve([]),
    user?._id ?? "guest",
    10
  );

  // Optimistic: the row disappears at once and comes back if the request fails.
  const remove = async (video) => {
    let index = -1;
    feed.mutate((items) => {
      index = items.findIndex((v) => v._id === video._id);
      return items.filter((v) => v._id !== video._id);
    });
    try {
      await api.delete(`/library/${video._id}`);
      notify("Removed from your Library");
    } catch {
      feed.mutate((items) => {
        const next = [...items];
        next.splice(Math.max(0, Math.min(index, next.length)), 0, video);
        return next;
      });
      notify("Could not remove it. Try again.");
    }
  };

  let body;
  if (status === "loading") {
    body = <VideoGrid feed={{ ...feed, status: "loading" }} rows />;
  } else if (!user) {
    body = (
      <EmptyState
        icon="library"
        title="Sign in to see your Library"
        text="Videos you save show up here, on every device."
        action={<Button to="/signin">Sign in</Button>}
      />
    );
  } else {
    body = (
      <VideoGrid
        feed={feed}
        rows
        renderItem={(video) => (
          <div className="item" key={video._id}>
            <VideoRow video={video} />
            <div className="item__actions">
              <IconButton
                icon="trash"
                variant="ghost"
                label={`Remove ${video.title} from Library`}
                onClick={() => remove(video)}
              />
            </div>
          </div>
        )}
        empty={
          <EmptyState
            icon="library"
            title="Nothing saved yet"
            text="Use Save on any video to keep it here for later."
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

  return (
    <div className="page page--narrow">
      <h1 className="page__title">Library</h1>
      {body}
    </div>
  );
}
