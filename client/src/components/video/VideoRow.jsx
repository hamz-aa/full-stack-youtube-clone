import { memo } from "react";
import { Link } from "react-router-dom";
import useChannel from "../../hooks/useChannel";
import { formatViews, timeAgo } from "../../utils/format";
import Skeleton from "../ui/Skeleton";
import Thumb from "./Thumb";

// Horizontal video: compact for "Up next", wide for search results.
export default memo(function VideoRow({ video, compact = false }) {
  const channel = useChannel(video.userId);
  return (
    <Link
      to={`/video/${video._id}`}
      className={`row ${compact ? "row--compact" : ""}`}
    >
      <div className="row__thumb">
        <Thumb video={video} small={compact} />
      </div>
      <div className="row__text">
        <h3 className="row__title clamp-2">{video.title}</h3>
        <p className="row__meta">
          {channel ? channel.name : <Skeleton width={80} height={12} />}
        </p>
        <p className="row__meta">
          {formatViews(video.views)} · {timeAgo(video.createdAt)}
        </p>
        {!compact && video.description && (
          <p className="row__desc clamp-2">{video.description}</p>
        )}
      </div>
    </Link>
  );
});

export function VideoRowSkeleton({ compact = false }) {
  return (
    <div className={`row ${compact ? "row--compact" : ""}`} aria-hidden="true">
      <div className="row__thumb">
        <div className="thumb skeleton" />
      </div>
      <div className="row__text">
        <Skeleton height={15} width="85%" />
        <Skeleton height={12} width="45%" />
        <Skeleton height={12} width="60%" />
      </div>
    </div>
  );
}
