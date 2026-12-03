import { useState } from "react";
import { Link } from "react-router-dom";
import { useToast } from "../../context/ToastContext";
import useChannel from "../../hooks/useChannel";
import { formatViews, gradientFor, timeAgo } from "../../utils/format";
import { formatDuration } from "../../utils/format";
import Button from "../ui/Button";
import Icon from "../ui/Icon";
import Skeleton from "../ui/Skeleton";

export function Hero({ video }) {
  const channel = useChannel(video.userId);
  const { notify } = useToast();
  const [failed, setFailed] = useState(false);
  return (
    <section className="hero" aria-label="Featured">
      <Link
        to={`/video/${video._id}`}
        className="hero__media"
        aria-label={`Play ${video.title}${video.duration > 0 ? `, ${formatDuration(video.duration)}` : ""}`}
        style={{ background: gradientFor(video._id) }}
      >
        {!failed && video.imgUrl && (
          <img
            src={video.imgUrl}
            alt=""
            width="1280"
            height="720"
            fetchpriority="high"
            decoding="async"
            onError={() => setFailed(true)}
          />
        )}
        <span className="hero__play">
          <Icon name="play" size={30} />
        </span>
        {video.duration > 0 && (
          <span className="thumb__len hero__len">
            {formatDuration(video.duration)}
          </span>
        )}
      </Link>
      <div className="hero__body">
        <span className="hero__pill">Featured</span>
        <h2 className="hero__title">{video.title}</h2>
        <p className="hero__desc clamp-2">{video.description}</p>
        <p className="hero__meta">
          {channel ? channel.name : "…"} · {formatViews(video.views)} ·{" "}
          {timeAgo(video.createdAt)}
        </p>
        <div className="hero__actions">
          <Button to={`/video/${video._id}`} size="lg">
            Watch now
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() =>
              notify("Saving is coming soon, along with your Library.")
            }
          >
            Save for later
          </Button>
        </div>
      </div>
    </section>
  );
}

export function HeroSkeleton() {
  return (
    <div className="hero" aria-hidden="true">
      <div className="hero__media skeleton" style={{ borderRadius: 0 }} />
      <div className="hero__body">
        <Skeleton width={90} height={24} radius={999} />
        <Skeleton height={40} width="85%" />
        <Skeleton height={14} width="100%" />
        <Skeleton height={14} width="60%" />
      </div>
    </div>
  );
}
