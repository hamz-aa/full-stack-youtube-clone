import HistoryEntry from "../models/HistoryEntry.js";
import Video from "../models/Video.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createError } from "../utils/httpError.js";
import { paginate } from "../utils/pagination.js";
import { hydrate } from "./library.js";

export const listHistory = asyncHandler(async (req, res) => {
  const { skip, limit } = paginate(req.valid.query);
  const rows = await HistoryEntry.find({ userId: req.user.id })
    .sort({ watchedAt: -1, _id: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
  res
    .status(200)
    .json(await hydrate(rows, (r) => ({ watchedAt: r.watchedAt })));
});

// Idempotent: watching a video again moves it to the top.
export const recordWatch = asyncHandler(async (req, res) => {
  const { videoId } = req.params;
  if (!(await Video.exists({ _id: videoId }))) {
    throw createError(404, "Video not found!");
  }
  await HistoryEntry.updateOne(
    { userId: req.user.id, videoId },
    { $set: { watchedAt: new Date() } },
    { upsert: true }
  );
  res.status(200).json({ recorded: true });
});

export const removeEntry = asyncHandler(async (req, res) => {
  await HistoryEntry.deleteOne({
    userId: req.user.id,
    videoId: req.params.videoId,
  });
  res.status(200).json({ message: "Removed from history" });
});

export const clearHistory = asyncHandler(async (req, res) => {
  await HistoryEntry.deleteMany({ userId: req.user.id });
  res.status(200).json({ message: "History cleared" });
});
