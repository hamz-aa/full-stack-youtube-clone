// Determinate progress bar (value 0-100).
export default function Progress({ value, label }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      className="progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
    >
      <span className="progress__bar" style={{ width: `${pct}%` }} />
    </div>
  );
}
