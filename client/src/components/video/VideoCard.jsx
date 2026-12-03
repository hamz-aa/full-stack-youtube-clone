import { memo } from "react";
import { Link } from "react-router-dom";
import useChannel from "../../hooks/useChannel";
import { formatViews, timeAgo } from "../../utils/format";
import Avatar from "../ui/Avatar";
import Skeleton from "../ui/Skeleton";
import Thumb from "./Thumb";

// The whole card is clickable through the title link (see .card__link);
// the channel avatar and name are separate links stacked above it.
export default memo(function VideoCard({ video, eager = false }) {
  const channel = useChannel(video.userId);
  return (
    <div className="card">
      <Thumb video={video} eager={eager} />
      <div className="card__body">
        {channel ? (
          <Link
            to={`/channel/${video.userId}`}
            className="card__avatar"
            tabIndex={-1}
            aria-hidden="true"
          >
            <Avatar name={channel.name} src={channel.img} size={36} />
          </Link>
        ) : (
          <Skeleton
            width={36}
            height={36}
            radius="50%"
            style={{ flex: "0 0 36px" }}
          />
        )}
        <div className="card__text">
          <h3 className="card__title clamp-2">
            <Link to={`/video/${video._id}`} className="card__link">
              {video.title}
            </Link>
          </h3>
          <p className="card__meta">
            {channel ? (
              <Link to={`/channel/${video.userId}`} className="chan-link">
                {channel.name}
              </Link>
            ) : (
              <Skeleton width={90} height={12} />
            )}
          </p>
          <p className="card__meta">
            {formatViews(video.views)} · {timeAgo(video.createdAt)}
          </p>
        </div>
      </div>
    </div>
  );
});

export function VideoCardSkeleton() {
  return (
    <div className="card" aria-hidden="true">
      <div className="thumb skeleton" />
      <div className="card__body">
        <Skeleton
          width={36}
          height={36}
          radius="50%"
          style={{ flex: "0 0 36px" }}
        />
        <div className="card__text">
          <Skeleton height={15} width="90%" />
          <Skeleton height={12} width="50%" />
          <Skeleton height={12} width="65%" />
        </div>
      </div>
    </div>
  );
}
