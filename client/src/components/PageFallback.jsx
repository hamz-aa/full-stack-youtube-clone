import Skeleton from "./ui/Skeleton";

// Shown while a route chunk loads; keeps the layout from jumping.
export default function PageFallback() {
  return (
    <div className="page" aria-busy="true" aria-label="Loading">
      <Skeleton height={40} width={240} radius={999} />
      <Skeleton height={280} radius={28} />
    </div>
  );
}
