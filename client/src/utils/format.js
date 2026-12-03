const compact = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export const formatCount = (n = 0) => compact.format(n);

export const formatViews = (n = 0) =>
  `${compact.format(n)} ${n === 1 ? "view" : "views"}`;

const UNITS = [
  ["year", 31536000],
  ["month", 2592000],
  ["week", 604800],
  ["day", 86400],
  ["hour", 3600],
  ["minute", 60],
];

export const timeAgo = (date, now = Date.now()) => {
  const seconds = Math.max(0, (now - new Date(date).getTime()) / 1000);
  for (const [unit, size] of UNITS) {
    if (seconds >= size) {
      const n = Math.floor(seconds / size);
      return `${n} ${unit}${n === 1 ? "" : "s"} ago`;
    }
  }
  return "just now";
};

// 75 -> "1:15", 3725 -> "1:02:05"
export const formatDuration = (total) => {
  if (!Number.isFinite(total) || total < 0) return "0:00";
  const s = Math.floor(total % 60);
  const m = Math.floor((total / 60) % 60);
  const h = Math.floor(total / 3600);
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
};

const PALETTE = [
  "#6EE7F9",
  "#FFD166",
  "#B06CFF",
  "#FF8A5B",
  "#4ADE80",
  "#FF5E7E",
];

const hash = (str = "") => {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
};

export const colorFor = (key) => PALETTE[hash(String(key)) % PALETTE.length];

// Placeholder gradient shown while a thumbnail loads (or if it fails).
const GRADIENTS = [
  "linear-gradient(135deg,#36D1DC,#1B2A6B 60%,#0F1226)",
  "linear-gradient(135deg,#FF8A5B,#8E2C5E 55%,#1A1030)",
  "linear-gradient(135deg,#F7C873,#B5532A 50%,#1E1210)",
  "linear-gradient(135deg,#5B7C99,#23303F 60%,#0E1319)",
  "linear-gradient(135deg,#B06CFF,#4A2A8C 55%,#140D2B)",
  "linear-gradient(135deg,#FF5E7E,#8A2A3C 55%,#1F0E14)",
];

export const gradientFor = (key) =>
  GRADIENTS[hash(String(key)) % GRADIENTS.length];

export const apiError = (err, fallback = "Something went wrong") => {
  const data = err?.response?.data;
  if (!err?.response) return "Cannot reach the server. Check your connection.";
  return data?.message || fallback;
};

// Maps zod issues ({ path: "body.name", message }) to { name: message }.
export const fieldErrors = (err) => {
  const out = {};
  for (const e of err?.response?.data?.errors ?? []) {
    const field = String(e.path ?? "")
      .split(".")
      .pop();
    if (field && !out[field]) out[field] = e.message;
  }
  return out;
};

// "Today", "Yesterday", a weekday within the last week, else a date.
export const dayLabel = (date, now = new Date()) => {
  const d = new Date(date);
  const midnight = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate());
  const days = Math.round((midnight(now) - midnight(d)) / 86400000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return d.toLocaleDateString("en", { weekday: "long" });
  return d.toLocaleDateString("en", {
    month: "long",
    day: "numeric",
    year: d.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
};

// "film, Music,film" -> ["film", "music"]
export const parseTags = (text) => [
  ...new Set(
    text
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean)
  ),
];
