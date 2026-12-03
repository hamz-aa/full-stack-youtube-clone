export default function Skeleton({
  width,
  height = 14,
  radius,
  style,
  className = "",
}) {
  return (
    <span
      className={`skeleton ${className}`.trim()}
      aria-hidden="true"
      style={{ width, height, borderRadius: radius, ...style }}
    />
  );
}
