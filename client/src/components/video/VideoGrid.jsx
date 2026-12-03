import { useEffect, useRef } from "react";
import Button from "../ui/Button";
import { ErrorState } from "../State";
import VideoCard, { VideoCardSkeleton } from "./VideoCard";
import VideoRow, { VideoRowSkeleton } from "./VideoRow";

// Renders a useFeed() result as a responsive grid with infinite scroll.
// The "Load more" button is the keyboard/no-observer fallback.
export default function VideoGrid({
  feed,
  empty,
  rows = false,
  renderItem,
  groupBy,
  skeletons = rows ? 5 : 9,
}) {
  const { items, status, hasMore, loadingMore, loadMore, retry } = feed;
  const sentinel = useRef(null);

  useEffect(() => {
    const node = sentinel.current;
    if (!node || !hasMore || typeof IntersectionObserver === "undefined")
      return undefined;
    const io = new IntersectionObserver(
      (entries) => entries[0].isIntersecting && loadMore(),
      { rootMargin: "600px 0px" }
    );
    io.observe(node);
    return () => io.disconnect();
  }, [hasMore, loadMore, items.length]);

  if (status === "loading") {
    return (
      <div
        className={rows ? "stack" : "feed-grid"}
        aria-busy="true"
        aria-label="Loading videos"
      >
        {Array.from({ length: skeletons }, (_, i) =>
          rows ? <VideoRowSkeleton key={i} /> : <VideoCardSkeleton key={i} />
        )}
      </div>
    );
  }
  if (status === "error") return <ErrorState onRetry={retry} />;
  if (!items.length) return empty;

  const renderOne = (v, i) =>
    renderItem ? (
      renderItem(v)
    ) : rows ? (
      <VideoRow key={v._id} video={v} />
    ) : (
      <VideoCard key={v._id} video={v} eager={i < 2} />
    );

  // Optional sections, e.g. history by day. Items arrive in display order.
  const groups = groupBy
    ? items.reduce((acc, v) => {
        const label = groupBy(v);
        const last = acc[acc.length - 1];
        if (last?.label === label) last.items.push(v);
        else acc.push({ label, items: [v] });
        return acc;
      }, [])
    : null;

  const skeletonsMore = loadingMore && (
    <div className="stack">
      {Array.from({ length: 3 }, (_, i) =>
        rows ? (
          <VideoRowSkeleton key={`s${i}`} />
        ) : (
          <VideoCardSkeleton key={`s${i}`} />
        )
      )}
    </div>
  );

  return (
    <>
      {groups ? (
        <div className="stack stack--groups">
          {groups.map((g) => (
            <section key={g.label} aria-label={g.label} className="group">
              <h2 className="group__title">{g.label}</h2>
              <div className="stack stack--rows">{g.items.map(renderOne)}</div>
            </section>
          ))}
          {skeletonsMore}
        </div>
      ) : (
        <div className={rows ? "stack stack--rows" : "feed-grid"}>
          {items.map(renderOne)}
          {loadingMore &&
            Array.from({ length: 3 }, (_, i) =>
              rows ? (
                <VideoRowSkeleton key={`s${i}`} />
              ) : (
                <VideoCardSkeleton key={`s${i}`} />
              )
            )}
        </div>
      )}
      {hasMore && (
        <div ref={sentinel} className="feed-more">
          <Button variant="outline" onClick={loadMore} disabled={loadingMore}>
            {loadingMore ? "Loading…" : "Load more"}
          </Button>
        </div>
      )}
    </>
  );
}
