import Video from "../models/Video.js";
import Comment from "../models/Comment.js";
import User from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createError } from "../utils/httpError.js";
import { escapeRegex } from "../utils/escapeRegex.js";
import { paginate } from "../utils/pagination.js";

// Loads a video and makes sure the caller owns it.
const findOwned = async (req, action) => {
  const video = await Video.findById(req.params.id);
  if (!video) throw createError(404, "Video not found!");
  if (video.userId !== req.user.id) {
    throw createError(403, `You can ${action} only your video!`);
  }
  return video;
};

export const addVideo = asyncHandler(async (req, res) => {
  const video = await Video.create({ ...req.body, userId: req.user.id });
  res.status(201).json(video);
});

export const updateVideo = asyncHandler(async (req, res) => {
  await findOwned(req, "update");
  const video = await Video.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { returnDocument: "after", runValidators: true }
  );
  res.status(200).json(video);
});

export const deleteVideo = asyncHandler(async (req, res) => {
  await findOwned(req, "delete");
  await Promise.all([
    Video.findByIdAndDelete(req.params.id),
    Comment.deleteMany({ videoId: req.params.id }),
  ]);
  res.status(200).json({ message: "Video deleted successfully!" });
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
