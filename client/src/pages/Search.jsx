import { useSearchParams } from "react-router-dom";
import api from "../api";
import { EmptyState } from "../components/State";
import VideoGrid from "../components/video/VideoGrid";
import useDocumentTitle from "../hooks/useDocumentTitle";
import useFeed from "../hooks/useFeed";
import "./pages.css";

export default function Search() {
  const [params] = useSearchParams();
  const q = (params.get("q") ?? "").trim();
  useDocumentTitle(q ? `Search: ${q}` : "Search");

  const feed = useFeed(
    (page, limit) =>
      q
        ? api
            .get("/videos/search", { params: { q, page, limit } })
            .then((r) => r.data)
        : Promise.resolve([]),
    q,
    10
  );

  return (
    <div className="page page--narrow">
      <header>
        <h1 className="page__title">{q ? `Results for “${q}”` : "Search"}</h1>
      </header>
      {q ? (
        <VideoGrid
          rows
          feed={feed}
          empty={
            <EmptyState
              icon="search"
              title="No matches found"
              text={`We could not find any videos with “${q}” in the title. Check the spelling or try a broader word.`}
            />
          }
        />
      ) : (
        <EmptyState
          icon="search"
          title="Search Kinora"
          text="Type a title, a creator or a topic in the search bar."
        />
      )}
    </div>
  );
}
