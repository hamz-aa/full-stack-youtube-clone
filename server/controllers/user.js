import bcrypt from "bcryptjs";
import User, { PUBLIC_FIELDS } from "../models/User.js";
import Video from "../models/Video.js";
import Comment from "../models/Comment.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createError } from "../utils/httpError.js";
import { clearRefreshCookie } from "../utils/tokens.js";

export const update = asyncHandler(async (req, res) => {
  if (req.params.id !== req.user.id) {
    throw createError(403, "You can update only your account!");
  }

  const changes = { ...req.body };
  const update = { $set: changes };
  if (changes.password) {
    changes.password = await bcrypt.hash(changes.password, 10);
    // A new password signs the user out everywhere.
    update.$inc = { tokenVersion: 1 };
  }

  const user = await User.findByIdAndUpdate(req.params.id, update, {
    returnDocument: "after",
    runValidators: true,
  });
  if (!user) throw createError(404, "User not found!");
  res.status(200).json(user);
});

export const deleteUser = asyncHandler(async (req, res) => {
  if (req.params.id !== req.user.id) {
    throw createError(403, "You can delete only your account!");
  }

  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) throw createError(404, "User not found!");

  // Keep counters and references consistent.
  const videoIds = (
    await Video.find({ userId: req.params.id }).select("_id")
  ).map((v) => String(v._id));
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
