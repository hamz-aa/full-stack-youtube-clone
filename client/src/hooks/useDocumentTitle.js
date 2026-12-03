import { useEffect } from "react";

export default function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title
      ? `${title} · Kinora`
      : "Kinora: stories, projected.";
  }, [title]);
}
