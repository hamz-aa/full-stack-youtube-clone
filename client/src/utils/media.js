// Reads a video file in the browser: its length and, when the codec can be
// decoded, a JPEG of an early frame to use as the thumbnail.
export const inspectVideo = (file) =>
  new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const el = document.createElement("video");
    el.muted = true;
    el.playsInline = true;
    el.preload = "auto";
    let duration;
    let done = false;

    const finish = (frame = null) => {
      if (done) return;
      done = true;
      URL.revokeObjectURL(url);
      el.removeAttribute("src");
      el.load();
      resolve({ duration, frame });
    };

    el.onerror = () => finish();
    el.onloadedmetadata = () => {
      duration = Number.isFinite(el.duration)
        ? Math.max(1, Math.round(el.duration))
        : undefined;
      el.currentTime = Math.min(1, (el.duration || 1) / 10);
    };
    el.onseeked = () => {
      try {
        const scale = Math.min(1, 1280 / (el.videoWidth || 1280));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round((el.videoWidth || 1280) * scale);
        canvas.height = Math.round((el.videoHeight || 720) * scale);
        canvas
          .getContext("2d")
          .drawImage(el, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => finish(blob), "image/jpeg", 0.85);
      } catch {
        finish();
      }
    };
    // Never hang the form on a file the browser cannot decode.
    setTimeout(() => finish(), 8000);
    el.src = url;
  });

export const formatBytes = (n) => {
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
};
