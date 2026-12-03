import api from "../../api";
import useApi from "../../hooks/useApi";
import { ErrorState } from "../State";
import VideoRow, { VideoRowSkeleton } from "../video/VideoRow";

// Same-tag videos first, topped up with the newest ones.
const fetchUpNext = async (video) => {
  const [tagged, latest] = await Promise.all([
    video.tags?.length
      ? api
          .get("/videos/tags", {
            params: { tags: video.tags.join(","), limit: 10 },
          })
          .then((r) => r.data)
      : [],
    api.get("/videos/latest", { params: { limit: 12 } }).then((r) => r.data),
  ]);
  const seen = new Set([video._id]);
  return [...tagged, ...latest]
    .filter((v) => !seen.has(v._id) && seen.add(v._id))
    .slice(0, 10);
};

export default function UpNext({ video }) {
  const { data, status, reload } = useApi(() => fetchUpNext(video), video._id);
  return (
    <aside className="upnext" aria-label="Up next">
      <h2 className="upnext__title">Up next</h2>
      {status === "loading" &&
        [0, 1, 2, 3].map((i) => <VideoRowSkeleton key={i} compact />)}
      {status === "error" && (
        <ErrorState onRetry={reload} text="Suggestions could not be loaded." />
      )}
      {status === "ready" && data.length === 0 && (
        <p className="comments__empty">No other videos yet.</p>
      )}
      {status === "ready" &&
        data.map((v) => <VideoRow key={v._id} video={v} compact />)}
    </aside>
  );
}
