import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api";
import { EmptyState, ErrorState } from "../components/State";
import Avatar from "../components/ui/Avatar";
import Button from "../components/ui/Button";
import Skeleton from "../components/ui/Skeleton";
import Comments from "../components/watch/Comments";
import Player from "../components/watch/Player";
import ReactionButtons from "../components/watch/ReactionButtons";
import SubscribeButton from "../components/watch/SubscribeButton";
import UpNext from "../components/watch/UpNext";
import { useAuth } from "../context/AuthContext";
import useApi from "../hooks/useApi";
import useChannel from "../hooks/useChannel";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { formatCount, formatViews, timeAgo } from "../utils/format";
import "./watch.css";

function WatchSkeleton() {
  return (
    <div className="watch" aria-busy="true" aria-label="Loading video">
      <div className="watch__main">
        <div className="player skeleton" />
        <div className="watch__pad">
          <Skeleton height={30} width="70%" />
          <Skeleton height={46} width={260} radius={999} />
          <Skeleton height={90} radius={18} />
        </div>
      </div>
    </div>
  );
}

function Description({ video }) {
  const [open, setOpen] = useState(false);
  const long = video.description.length > 220;
  return (
    <div className="desc">
      <p className="desc__stats">
        {formatViews(video.views)} · {timeAgo(video.createdAt)}
        {video.tags?.map((t) => (
          <span key={t} className="desc__tag">
            {" "}
            #{t}
          </span>
        ))}
      </p>
      <p className={`desc__text ${long && !open ? "clamp-3" : ""}`}>
        {video.description}
      </p>
      {long && (
        <button
          type="button"
          className="desc__toggle"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? "Show less" : "Show more"}
        </button>
      )}
    </div>
  );
}

export default function Watch() {
  const { id } = useParams();
  const {
    data: video,
    status,
    error,
    reload,
    setData,
  } = useApi(() => api.get(`/videos/find/${id}`).then((r) => r.data), id);
  const channel = useChannel(video?.userId);
  const { user } = useAuth();
  const uid = user?._id;
  useDocumentTitle(video?.title);

  // Count the view once per visit; the server rate-limits repeats.
  useEffect(() => {
    if (!video?._id) return;
    api
      .put(`/videos/view/${video._id}`)
      .then((res) => setData({ ...video, views: res.data.views }))
      .catch(() => {});
    // Only when a different video has loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video?._id]);

  // Record the watch in history: once per browser session and video.
  useEffect(() => {
    if (!video?._id || !uid) return;
    const KEY = "kinora.watched";
    try {
      const seen = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
      const mark = `${uid}:${video._id}`;
      if (seen.includes(mark)) return;
      sessionStorage.setItem(KEY, JSON.stringify([...seen, mark]));
    } catch {
      // Storage unavailable: fall through and record.
    }
    api.put(`/history/${video._id}`).catch(() => {});
  }, [video?._id, uid]);

  if (status === "error") {
    const code = error?.response?.status;
    return (
      <div className="page">
        {code === 404 || code === 400 ? (
          <EmptyState
            heading="h1"
            icon="film"
            title="Video not found"
            text="It may have been removed, or the link is wrong."
            action={<Button to="/">Back to Home</Button>}
          />
        ) : (
          <ErrorState onRetry={reload} text="This video could not be loaded." />
        )}
      </div>
    );
  }
  if (!video) return <WatchSkeleton />;

  return (
    <div className="watch">
      <div className="watch__main">
        <Player
          key={video._id}
          src={video.videoUrl}
          poster={video.imgUrl}
          title={video.title}
        />
        <div className="watch__pad">
          <h1 className="watch__title">{video.title}</h1>
          <div className="watch__channel">
            <div className="watch__who">
              <Link
                to={`/channel/${video.userId}`}
                tabIndex={-1}
                aria-hidden="true"
              >
                <Avatar
                  name={channel?.name ?? "?"}
                  src={channel?.img}
                  size={46}
                />
              </Link>
              <div className="watch__whotext">
                <p className="watch__name">
                  {channel ? (
                    <Link to={`/channel/${video.userId}`}>{channel.name}</Link>
                  ) : (
                    <Skeleton width={110} height={16} />
                  )}
                </p>
                <p className="watch__subs">
                  {channel ? (
                    `${formatCount(channel.subscribers)} subscribers`
                  ) : (
                    <Skeleton width={80} height={12} />
                  )}
                </p>
              </div>
            </div>
            <SubscribeButton channel={channel} />
            <ReactionButtons video={video} />
          </div>
          <Description video={video} />
          <Comments videoId={video._id} ownerId={video.userId} />
        </div>
      </div>
      <UpNext video={video} />
    </div>
  );
}
