import { env } from "../config/env.js";
import Video from "../models/Video.js";
import User from "../models/User.js";
import { storage } from "../storage/index.js";
import { logger } from "../utils/logger.js";

const BATCH = 500;

// Uploads are stored as soon as they are sent, but only become permanent when
// a video or a profile references them. Anything older than `maxAgeMs` that
// nothing references (an abandoned upload form, a failed publish, a stale
// buffer in .tmp) is deleted. Returns the number of files removed.
export async function cleanupUnpublished({
  maxAgeMs = env.uploadTtlMs,
  store = storage,
  now = Date.now(),
} = {}) {
  if (!store.list) return 0;
  const stale = (await store.list()).filter((f) => now - f.mtimeMs > maxAgeMs);

  let removed = 0;
  for (let i = 0; i < stale.length; i += BATCH) {
    const keys = stale.slice(i, i + BATCH).map((f) => f.key);
    const real = keys.filter((k) => !k.startsWith(".tmp/"));
    const [videos, users] = await Promise.all([
      Video.find({
        $or: [{ videoKey: { $in: real } }, { imgKey: { $in: real } }],
      })
        .select("videoKey imgKey")
        .lean(),
      User.find({ imgKey: { $in: real } })
        .select("imgKey")
        .lean(),
    ]);
    const used = new Set([
      ...videos.flatMap((v) => [v.videoKey, v.imgKey]),
      ...users.map((u) => u.imgKey),
    ]);
    for (const key of keys) {
      if (used.has(key)) continue;
      try {
        await store.remove(key);
        removed++;
      } catch (err) {
        logger.warn({ err, key }, "could not remove unpublished upload");
      }
    }
  }
  return removed;
}

// Runs once now and then on an interval. Returns a function that stops it.
export function startCleanup() {
  const run = () =>
    cleanupUnpublished()
      .then(
        (n) => n && logger.info({ removed: n }, "removed unpublished uploads")
      )
      .catch((err) => logger.error({ err }, "upload cleanup failed"));
  run();
  const timer = setInterval(run, env.cleanupIntervalMs);
  timer.unref();
  return () => clearInterval(timer);
}
