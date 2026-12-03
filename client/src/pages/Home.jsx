import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api";
import { EmptyState } from "../components/State";
import Button from "../components/ui/Button";
import Chip from "../components/ui/Chip";
import { Hero, HeroSkeleton } from "../components/video/Hero";
import VideoGrid from "../components/video/VideoGrid";
import useApi from "../hooks/useApi";
import useDocumentTitle from "../hooks/useDocumentTitle";
import useFeed from "../hooks/useFeed";
import { takeHeroPrefetch } from "../prefetch";
import "./pages.css";

const CATEGORIES = [
  "All",
  "Music",
  "Design",
  "Coding",
  "Film",
  "Food",
  "Learning",
];

export default function Home() {
  useDocumentTitle("");
  const [params, setParams] = useSearchParams();
  const selected =
    CATEGORIES.find(
      (c) => c.toLowerCase() === params.get("tag")?.toLowerCase()
    ) ?? "All";
  const all = selected === "All";

  const hero = useApi(async () => {
    if (!all) return null;
    const list =
      (await takeHeroPrefetch()) ??
      (await api.get("/videos/trend", { params: { limit: 1 } })).data;
    return list[0] ?? null;
  }, all);

  const feed = useFeed(
    (page, limit) =>
      (all
        ? api.get("/videos/latest", { params: { page, limit } })
        : api.get("/videos/tags", {
            params: { tags: selected.toLowerCase(), page, limit },
          })
      ).then((r) => r.data),
    selected
  );

  const heroVideo = all ? hero.data : null;
  const visible = useMemo(
    () => ({
      ...feed,
      items: feed.items.filter((v) => v._id !== heroVideo?._id),
    }),
    [feed, heroVideo]
  );

  const pick = (c) => setParams(c === "All" ? {} : { tag: c.toLowerCase() });

  return (
    <div className="page">
      <h1 className="sr-only">Kinora home</h1>
      <div className="chips" role="group" aria-label="Categories">
        {CATEGORIES.map((c) => (
          <Chip key={c} selected={c === selected} onClick={() => pick(c)}>
            {c}
          </Chip>
        ))}
      </div>

      {all &&
        (hero.status === "loading" ? (
          <HeroSkeleton />
        ) : (
          heroVideo && <Hero video={heroVideo} />
        ))}

      <section
        className="section"
        aria-label={all ? "Recommended videos" : `${selected} videos`}
      >
        <h2 className="page__title">
          {all ? "Recommended for you" : selected}
        </h2>
        <VideoGrid
          feed={visible}
          empty={
            <EmptyState
              title={all ? "No videos yet" : `No ${selected} videos yet`}
              text={
                all
                  ? "Be the first to share something worth watching."
                  : "Nothing is tagged with this category yet. Try another one."
              }
              action={
                all ? (
                  <Button to="/upload" icon="plus">
                    Upload a video
                  </Button>
                ) : (
                  <Button variant="outline" onClick={() => pick("All")}>
                    Show all videos
                  </Button>
                )
              }
            />
          }
        />
      </section>
    </div>
  );
}
