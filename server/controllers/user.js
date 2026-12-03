import bcrypt from "bcryptjs";
import User, { PUBLIC_FIELDS } from "../models/User.js";
import Video from "../models/Video.js";
import Comment from "../models/Comment.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createError } from "../utils/httpError.js";
import {
  clearRefreshCookie,
  setRefreshCookie,
  signAccessToken,
} from "../utils/tokens.js";
import Save from "../models/Save.js";
import HistoryEntry from "../models/HistoryEntry.js";
import { keyKind, keyOwner, removeFiles, storage } from "../storage/index.js";

export const update = asyncHandler(async (req, res) => {
  if (req.params.id !== req.user.id) {
    throw createError(403, "You can update only your account!");
  }

  const changes = { ...req.body };
  let oldKey;
  if (changes.imgKey) {
    const key = changes.imgKey;
    if (keyKind(key) !== "image" || keyOwner(key) !== req.user.id) {
      throw createError(400, "Validation failed", [
        { path: "body.imgKey", message: "Unknown or foreign upload" },
      ]);
    }
    if (!(await storage.exists(key))) {
      throw createError(400, "Validation failed", [
        { path: "body.imgKey", message: "Upload not found, upload it again" },
      ]);
    }
    changes.img = storage.url(key);
    oldKey = (await User.findById(req.user.id).select("imgKey").lean())?.imgKey;
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { $set: changes },
    { returnDocument: "after", runValidators: true }
  );
  if (!user) throw createError(404, "User not found!");
  if (oldKey && oldKey !== changes.imgKey) await removeFiles(oldKey);
  res.status(200).json(user);
});

// Needs the current password. A new password signs the user out everywhere
// else (tokenVersion), and this device gets a fresh session.
export const changePassword = asyncHandler(async (req, res) => {
  if (req.params.id !== req.user.id) {
    throw createError(403, "You can change only your own password!");
  }
  const user = await User.findById(req.params.id).select(
    "+password +tokenVersion"
  );
  if (!user) throw createError(404, "User not found!");
  if (!user.password) {
    throw createError(400, "This account signs in with Google");
  }
  const { currentPassword, newPassword } = req.body;
  if (!(await bcrypt.compare(currentPassword, user.password))) {
    throw createError(400, "Validation failed", [
      { path: "body.currentPassword", message: "Current password is wrong" },
    ]);
  }
  user.password = await bcrypt.hash(newPassword, 10);
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();

  setRefreshCookie(res, user);
  res.status(200).json({ user, accessToken: signAccessToken(user) });
});

export const stats = asyncHandler(async (req, res) => {
  const [row] = await Video.aggregate([
    { $match: { userId: req.params.id } },
    {
      $group: {
        _id: null,
        videoCount: { $sum: 1 },
        totalViews: { $sum: "$views" },
      },
    },
  ]);
  res.status(200).json({
    videoCount: row?.videoCount ?? 0,
    totalViews: row?.totalViews ?? 0,
  });
});

export const deleteUser = asyncHandler(async (req, res) => {
  if (req.params.id !== req.user.id) {
    throw createError(403, "You can delete only your account!");
  }

  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) throw createError(404, "User not found!");

  // Keep counters and references consistent.
  const videos = await Video.find({ userId: req.params.id }).select(
    "_id videoKey imgKey"
  );
  const videoIds = videos.map((v) => String(v._id));
  await Promise.all([
    User.updateMany(
      { _id: { $in: user.subscribedUsers } },
      { $inc: { subscribers: -1 } }
    ),
    User.updateMany(
      { subscribedUsers: req.params.id },
      { $pull: { subscribedUsers: req.params.id } }
    ),
    Video.deleteMany({ userId: req.params.id }),
    Save.deleteMany({
      $or: [{ userId: req.params.id }, { videoId: { $in: videoIds } }],
    }),
    HistoryEntry.deleteMany({
      $or: [{ userId: req.params.id }, { videoId: { $in: videoIds } }],
    }),
    removeFiles(user.imgKey, ...videos.flatMap((v) => [v.videoKey, v.imgKey])),
    Comment.deleteMany({
      $or: [{ userId: req.params.id }, { videoId: { $in: videoIds } }],
    }),
  ]);

  clearRefreshCookie(res);
  res.status(200).json({ message: "User has been deleted!" });
});

export const getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select(PUBLIC_FIELDS).lean();
  if (!user) throw createError(404, "User not found!");
  res.status(200).json(user);
});

export const subscribe = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  if (targetId === req.user.id) {
    throw createError(400, "You cannot subscribe to yourself!");
  }
  if (!(await User.exists({ _id: targetId }))) {
    throw createError(404, "User not found!");
  }

  // The filter makes this atomic: the counter moves only if the list changed.
  const { modifiedCount } = await User.updateOne(
    { _id: req.user.id, subscribedUsers: { $ne: targetId } },
    { $addToSet: { subscribedUsers: targetId } }
  );
  if (modifiedCount === 1) {
    await User.updateOne({ _id: targetId }, { $inc: { subscribers: 1 } });
  }
  res.status(200).json({ message: "Subscribed successfully!" });
});

export const unsubscribe = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  const { modifiedCount } = await User.updateOne(
    { _id: req.user.id, subscribedUsers: targetId },
    { $pull: { subscribedUsers: targetId } }
  );
  if (modifiedCount === 1) {
    await User.updateOne(
      { _id: targetId, subscribers: { $gt: 0 } },
      { $inc: { subscribers: -1 } }
    );
  }
  res.status(200).json({ message: "Unsubscribed successfully!" });
});

const react = (add, remove) =>
  asyncHandler(async (req, res) => {
    const id = req.user.id;
    const video = await Video.findByIdAndUpdate(
      req.params.videoId,
      { $addToSet: { [add]: id }, $pull: { [remove]: id } },
      { returnDocument: "after" }
    );
    if (!video) throw createError(404, "Video not found!");
    res.status(200).json({ likes: video.likes, dislikes: video.dislikes });
  });

export const like = react("likes", "dislikes");

// Clears the caller's like or dislike (idempotent).
export const unreact = asyncHandler(async (req, res) => {
  const id = req.user.id;
  const video = await Video.findByIdAndUpdate(
    req.params.videoId,
    { $pull: { likes: id, dislikes: id } },
    { returnDocument: "after" }
  );
  if (!video) throw createError(404, "Video not found!");
  res.status(200).json({ likes: video.likes, dislikes: video.dislikes });
});
export const dislike = react("dislikes", "likes");
