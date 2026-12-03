import Video from "../models/Video.js";
import Comment from "../models/Comment.js";
import User from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createError } from "../utils/httpError.js";
import { escapeRegex } from "../utils/escapeRegex.js";
import { paginate } from "../utils/pagination.js";
import Save from "../models/Save.js";
import HistoryEntry from "../models/HistoryEntry.js";
import { keyKind, keyOwner, removeFiles, storage } from "../storage/index.js";

// Loads a video and makes sure the caller owns it.
const findOwned = async (req, action) => {
  const video = await Video.findById(req.params.id);
  if (!video) throw createError(404, "Video not found!");
  if (video.userId !== req.user.id) {
    throw createError(403, `You can ${action} only your video!`);
  }
  return video;
};

// Turns uploaded-file keys into URLs. A key must be of the right kind, belong
// to the caller and point at a file that exists.
const resolveKey = async (key, kind, userId, field) => {
  if (keyKind(key) !== kind || keyOwner(key) !== userId) {
    throw createError(400, "Validation failed", [
      { path: `body.${field}`, message: "Unknown or foreign upload" },
    ]);
  }
  if (!(await storage.exists(key))) {
    throw createError(400, "Validation failed", [
      { path: `body.${field}`, message: "Upload not found, upload it again" },
    ]);
  }
  return storage.url(key);
};

const withMedia = async (body, userId) => {
  const data = { ...body };
  if (data.videoKey) {
    data.videoUrl = await resolveKey(
      data.videoKey,
      "video",
      userId,
      "videoKey"
    );
  }
  if (data.imgKey) {
    data.imgUrl = await resolveKey(data.imgKey, "image", userId, "imgKey");
  }
  return data;
};

export const addVideo = asyncHandler(async (req, res) => {
  const data = await withMedia(req.body, req.user.id);
  const video = await Video.create({ ...data, userId: req.user.id });
  res.status(201).json(video);
});

export const updateVideo = asyncHandler(async (req, res) => {
  const current = await findOwned(req, "update");
  const data = await withMedia(req.body, req.user.id);
  const update = { $set: data };
  // A new external thumbnail URL replaces an uploaded one.
  if (data.imgUrl && !data.imgKey) update.$unset = { imgKey: 1 };
  const video = await Video.findByIdAndUpdate(req.params.id, update, {
    returnDocument: "after",
    runValidators: true,
  });
  if (current.imgKey && current.imgKey !== video.imgKey) {
    await removeFiles(current.imgKey);
  }
  res.status(200).json(video);
});

export const deleteVideo = asyncHandler(async (req, res) => {
  const video = await findOwned(req, "delete");
  const id = req.params.id;
  await Promise.all([
    Video.findByIdAndDelete(id),
    Comment.deleteMany({ videoId: id }),
    Save.deleteMany({ videoId: id }),
    HistoryEntry.deleteMany({ videoId: id }),
  ]);
  await removeFiles(video.videoKey, video.imgKey);
  res.status(200).json({ message: "Video deleted successfully!" });
});

// The caller's own uploads, newest first.
export const mine = asyncHandler(async (req, res) => {
  const { skip, limit } = paginate(req.valid.query);
  const videos = await Video.find({ userId: req.user.id })
    .sort({ createdAt: -1, _id: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
  res.status(200).json(videos);
});

// A channel's videos, newest or most viewed first.
export const byUser = asyncHandler(async (req, res) => {
  const { sort, ...page } = req.valid.query;
  const { skip, limit } = paginate(page);
  const order =
    sort === "popular"
      ? { views: -1, createdAt: -1, _id: -1 }
      : { createdAt: -1, _id: -1 };
  const videos = await Video.find({ userId: req.params.id })
    .sort(order)
    .skip(skip)
    .limit(limit)
    .lean();
  res.status(200).json(videos);
});

export const getVideo = asyncHandler(async (req, res) => {
  const video = await Video.findById(req.params.id).lean();
  if (!video) throw createError(404, "Video not found!");
  res.status(200).json(video);
});

export const addView = asyncHandler(async (req, res) => {
  const video = await Video.findByIdAndUpdate(
    req.params.id,
    { $inc: { views: 1 } },
    { returnDocument: "after" }
  );
  if (!video) throw createError(404, "Video not found!");
  res.status(200).json({ views: video.views });
});

export const trend = asyncHandler(async (req, res) => {
  const { skip, limit } = paginate(req.valid.query);
  const videos = await Video.find()
    .sort({ views: -1, createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
  res.status(200).json(videos);
});

export const latest = asyncHandler(async (req, res) => {
  const { skip, limit } = paginate(req.valid.query);
  const videos = await Video.find()
    .sort({ createdAt: -1, _id: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
  res.status(200).json(videos);
});

export const random = asyncHandler(async (req, res) => {
  const { limit } = paginate(req.valid.query);
  const videos = await Video.aggregate([{ $sample: { size: limit } }]);
  res.status(200).json(videos);
});

export const subscribed = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id)
    .select("subscribedUsers")
    .lean();
  if (!user) throw createError(401, "You are not authenticated!");

  const { skip, limit } = paginate(req.valid.query);
  const videos = await Video.find({ userId: { $in: user.subscribedUsers } })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
  res.status(200).json(videos);
});

export const getByTags = asyncHandler(async (req, res) => {
  const { tags, ...page } = req.valid.query;
  const { skip, limit } = paginate(page);
  const videos = await Video.find({ tags: { $in: tags } })
    .sort({ views: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
  res.status(200).json(videos);
});

export const getBySearch = asyncHandler(async (req, res) => {
  const { q, ...page } = req.valid.query;
  const { skip, limit } = paginate(page);
  const videos = await Video.find({
    title: { $regex: escapeRegex(q), $options: "i" },
  })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
  res.status(200).json(videos);
});
