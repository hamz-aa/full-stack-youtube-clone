import { useEffect, useState } from "react";

// "mobile" < 768px, "rail" 768-1099px, "full" >= 1100px.
const QUERIES = {
  full: "(min-width: 1100px)",
  rail: "(min-width: 768px)",
};

const read = () => {
  if (typeof window === "undefined" || !window.matchMedia) return "full";
  if (window.matchMedia(QUERIES.full).matches) return "full";
  if (window.matchMedia(QUERIES.rail).matches) return "rail";
  return "mobile";
};

export default function useBreakpoint() {
  const [bp, setBp] = useState(read);
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const lists = Object.values(QUERIES).map((q) => window.matchMedia(q));
    const update = () => setBp(read());
    lists.forEach((l) => l.addEventListener("change", update));
    update();
    return () => lists.forEach((l) => l.removeEventListener("change", update));
  }, []);
  return bp;
}
