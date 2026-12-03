import api from "../api";
import { EmptyState } from "../components/State";
import Button from "../components/ui/Button";
import VideoGrid from "../components/video/VideoGrid";
import useDocumentTitle from "../hooks/useDocumentTitle";
import useFeed from "../hooks/useFeed";
import "./pages.css";

export default function Trending() {
  useDocumentTitle("Trending");
  const feed = useFeed(
    (page, limit) =>
      api.get("/videos/trend", { params: { page, limit } }).then((r) => r.data),
    "trend"
  );
  return (
    <div className="page">
      <header>
        <h1 className="page__title">Trending</h1>
        <p className="page__sub">
          The most watched videos on Kinora right now.
        </p>
      </header>
      <VideoGrid
        feed={feed}
        empty={
          <EmptyState
            icon="trending"
            title="Nothing is trending yet"
            text="Videos show up here as they collect views."
            action={
              <Button to="/upload" icon="plus">
                Upload a video
              </Button>
            }
          />
        }
      />
    </div>
  );
}
