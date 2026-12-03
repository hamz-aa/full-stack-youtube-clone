import { EmptyState } from "../components/State";
import Button from "../components/ui/Button";
import useDocumentTitle from "../hooks/useDocumentTitle";
import "./pages.css";

const COPY = {
  library: {
    icon: "library",
    title: "Your Library is coming soon",
    text: "Saved videos and playlists will live here.",
  },
  history: {
    icon: "history",
    title: "Watch history is coming soon",
    text: "Pick up where you left off, right from here.",
  },
};

export default function ComingSoon({ kind }) {
  const c = COPY[kind];
  useDocumentTitle(kind === "library" ? "Library" : "History");
  return (
    <div className="page">
      <h1 className="sr-only">{kind === "library" ? "Library" : "History"}</h1>
      <EmptyState
        icon={c.icon}
        title={c.title}
        text={c.text}
        action={
          <Button to="/" variant="outline">
            Back to Home
          </Button>
        }
      />
    </div>
  );
}
