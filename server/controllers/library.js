import Save from "../models/Save.js";
import Video from "../models/Video.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createError } from "../utils/httpError.js";
import { paginate } from "../utils/pagination.js";

// Loads the videos of `rows` (each with a videoId) in the same order,
// attaching `extra(row)` to each. Rows whose video is gone are skipped.
export const hydrate = async (rows, extra) => {
  const videos = await Video.find({ _id: { $in: rows.map((r) => r.videoId) } })
    .lean()
    .then((list) => new Map(list.map((v) => [String(v._id), v])));
  return rows
    .filter((r) => videos.has(r.videoId))
    .map((r) => ({ ...videos.get(r.videoId), ...extra(r) }));
};

export const listSaved = asyncHandler(async (req, res) => {
  const { skip, limit } = paginate(req.valid.query);
  const rows = await Save.find({ userId: req.user.id })
    .sort({ createdAt: -1, _id: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
  res.status(200).json(await hydrate(rows, (r) => ({ savedAt: r.createdAt })));
});

export const savedStatus = asyncHandler(async (req, res) => {
  const saved = Boolean(
    await Save.exists({ userId: req.user.id, videoId: req.params.videoId })
  );
  res.status(200).json({ saved });
});

export const saveVideo = asyncHandler(async (req, res) => {
  const { videoId } = req.params;
  if (!(await Video.exists({ _id: videoId }))) {
    throw createError(404, "Video not found!");
  }
  await Save.updateOne(
    { userId: req.user.id, videoId },
    { $setOnInsert: { userId: req.user.id, videoId } },
    { upsert: true }
  );
  res.status(200).json({ saved: true });
});

export const unsaveVideo = asyncHandler(async (req, res) => {
  await Save.deleteOne({ userId: req.user.id, videoId: req.params.videoId });
  res.status(200).json({ saved: false });
});
