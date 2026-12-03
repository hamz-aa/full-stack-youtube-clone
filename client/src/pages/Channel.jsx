import { useSearchParams, useParams } from "react-router-dom";
import api from "../api";
import { EmptyState } from "../components/State";
import Avatar from "../components/ui/Avatar";
import Button from "../components/ui/Button";
import Chip from "../components/ui/Chip";
import Skeleton from "../components/ui/Skeleton";
import VideoGrid from "../components/video/VideoGrid";
import SubscribeButton from "../components/watch/SubscribeButton";
import { useAuth } from "../context/AuthContext";
import useApi from "../hooks/useApi";
import useChannel from "../hooks/useChannel";
import useDocumentTitle from "../hooks/useDocumentTitle";
import useFeed from "../hooks/useFeed";
import { formatCount, formatViews } from "../utils/format";
import "./pages.css";
import "./channel.css";

const SORTS = [
  { id: "new", label: "Newest" },
  { id: "popular", label: "Most viewed" },
];
const TABS = [
  { id: "videos", label: "Videos" },
  { id: "about", label: "About" },
];

const joined = (date) =>
  new Date(date).toLocaleDateString("en", { month: "long", year: "numeric" });

function VideosTab({ id, own }) {
  const [params, setParams] = useSearchParams();
  const sort = params.get("sort") === "popular" ? "popular" : "new";
  const feed = useFeed(
    (page, limit) =>
      api
        .get(`/videos/user/${id}`, { params: { sort, page, limit } })
        .then((r) => r.data),
    `${id}:${sort}`
  );
  const pick = (next) => {
    const p = new URLSearchParams(params);
    if (next === "new") p.delete("sort");
    else p.set("sort", next);
    setParams(p, { replace: true });
  };

  return (
    <section aria-label="Videos" className="section">
      <div className="chips" role="group" aria-label="Sort videos">
        {SORTS.map((s) => (
          <Chip key={s.id} selected={s.id === sort} onClick={() => pick(s.id)}>
            {s.label}
          </Chip>
        ))}
      </div>
      <VideoGrid
        feed={feed}
        empty={
          <EmptyState
            icon="film"
            title="No videos yet"
            text={
              own
                ? "Upload your first video and it will show up here."
                : "This channel has not uploaded anything yet."
            }
            action={
              own && (
                <Button to="/upload" icon="plus">
                  Upload a video
                </Button>
              )
            }
          />
        }
      />
    </section>
  );
}

function AboutTab({ channel, stats }) {
  return (
    <section aria-label="About" className="about">
      <h2 className="about__title">About</h2>
      <p className="about__text">
        {channel.about || "This channel has not added a description yet."}
      </p>
      <dl className="about__stats">
        <div>
          <dt>Joined</dt>
          <dd>{joined(channel.createdAt)}</dd>
        </div>
        <div>
          <dt>Subscribers</dt>
          <dd>{formatCount(channel.subscribers)}</dd>
        </div>
        <div>
          <dt>Videos</dt>
          <dd>{stats ? formatCount(stats.videoCount) : "…"}</dd>
        </div>
        <div>
          <dt>Total views</dt>
          <dd>{stats ? formatViews(stats.totalViews) : "…"}</dd>
        </div>
      </dl>
    </section>
  );
}

export default function Channel() {
  const { id } = useParams();
  const { user } = useAuth();
  const channel = useChannel(id);
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "about" ? "about" : "videos";
  const { data: stats } = useApi(
    () => api.get(`/users/stats/${id}`).then((r) => r.data),
    id
  );
  useDocumentTitle(channel && !channel.missing ? channel.name : "Channel");

  if (channel?.missing) {
    return (
      <div className="page">
        <EmptyState
          heading="h1"
          icon="user"
          title="Channel not found"
          text="It may have been removed, or the link is wrong."
          action={<Button to="/">Back to Home</Button>}
        />
      </div>
    );
  }

  const own = Boolean(user && user._id === id);
  const setTab = (next) => {
    const p = new URLSearchParams();
    if (next !== "videos") p.set("tab", next);
    setParams(p, { replace: true });
  };

  return (
    <div className="page channel">
      <header className="channel__head">
        <Avatar
          name={channel?.name ?? "?"}
          src={channel?.img}
          size={96}
          self={Boolean(channel && own && !channel.img)}
        />
        <div className="channel__info">
          {channel ? (
            <h1 className="channel__name">{channel.name}</h1>
          ) : (
            <Skeleton width={200} height={32} />
          )}
          <p className="channel__meta">
            {channel ? (
              <>
                {formatCount(channel.subscribers)} subscribers
                {stats && ` · ${formatCount(stats.videoCount)} videos`}
                {" · Joined "}
                {joined(channel.createdAt)}
              </>
            ) : (
              <Skeleton width={260} height={14} />
            )}
          </p>
          {channel?.about && (
            <p className="channel__about clamp-2">{channel.about}</p>
          )}
        </div>
        <div className="channel__actions">
          {own ? (
            <>
              <Button to="/manage" icon="grid">
                Manage videos
              </Button>
              <Button to="/settings" variant="outline" icon="settings">
                Settings
              </Button>
            </>
          ) : (
            <SubscribeButton channel={channel} />
          )}
        </div>
      </header>

      <div className="tabs" role="tablist" aria-label="Channel sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls="channel-panel"
            tabIndex={tab === t.id ? 0 : -1}
            className="tabs__tab"
            onClick={() => setTab(t.id)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault();
                const next = TABS.find((x) => x.id !== t.id);
                setTab(next.id);
                document.getElementById(`tab-${next.id}`)?.focus();
              }
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div id="channel-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === "videos" ? (
          <VideosTab id={id} own={own} />
        ) : channel ? (
          <AboutTab channel={channel} stats={stats} />
        ) : null}
      </div>
    </div>
  );
}
