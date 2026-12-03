import api from "../api";
import { EmptyState } from "../components/State";
import Button from "../components/ui/Button";
import VideoGrid from "../components/video/VideoGrid";
import { VideoCardSkeleton } from "../components/video/VideoCard";
import { useAuth } from "../context/AuthContext";
import useDocumentTitle from "../hooks/useDocumentTitle";
import useFeed from "../hooks/useFeed";
import "./pages.css";

export default function Subscriptions() {
  useDocumentTitle("Subscriptions");
  const { user, status } = useAuth();
  const feed = useFeed(
    (page, limit) =>
      user
        ? api
            .get("/videos/sub", { params: { page, limit } })
            .then((r) => r.data)
        : Promise.resolve([]),
    user?._id ?? "guest"
  );

  let body;
  if (status === "loading") {
    body = (
      <div className="feed-grid" aria-busy="true">
        {Array.from({ length: 6 }, (_, i) => (
          <VideoCardSkeleton key={i} />
        ))}
      </div>
    );
  } else if (!user) {
    body = (
      <EmptyState
        icon="subscriptions"
        title="Sign in to see your subscriptions"
        text="New videos from the creators you follow land here."
        action={<Button to="/signin">Sign in</Button>}
      />
    );
  } else {
    body = (
      <VideoGrid
        feed={feed}
        empty={
          <EmptyState
            icon="subscriptions"
            title="No videos from your subscriptions yet"
            text={
              user.subscribedUsers?.length
                ? "The creators you follow have not posted anything yet."
                : "Subscribe to a creator from any video and their uploads will show up here."
            }
            action={
              <Button to="/trending" variant="outline">
                Browse trending
              </Button>
            }
          />
        }
      />
    );
  }

  return (
    <div className="page">
      <h1 className="page__title">Subscriptions</h1>
      {body}
    </div>
  );
}
