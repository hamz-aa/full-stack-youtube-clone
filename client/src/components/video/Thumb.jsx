import { memo, useState } from "react";
import { formatDuration, gradientFor } from "../../utils/format";

// 16:9 box reserved up front (no layout shift), gradient until the image loads.
export default memo(function Thumb({ video, eager = false, small = false }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="thumb" style={{ background: gradientFor(video._id) }}>
      {!failed && video.imgUrl && (
        <img
          src={video.imgUrl}
          alt=""
          width="640"
          height="360"
          loading={eager ? "eager" : "lazy"}
          fetchpriority={eager ? "high" : undefined}
          decoding="async"
          onError={() => setFailed(true)}
        />
      )}
      {video.duration > 0 && (
        <span className={`thumb__len ${small ? "thumb__len--sm" : ""}`}>
          {formatDuration(video.duration)}
        </span>
      )}
    </div>
  );
});
