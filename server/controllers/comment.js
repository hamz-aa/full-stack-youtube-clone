import Comment from "../models/Comment.js";
import Video from "../models/Video.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createError } from "../utils/httpError.js";
import { paginate } from "../utils/pagination.js";

export const addComment = asyncHandler(async (req, res) => {
  if (!(await Video.exists({ _id: req.body.videoId }))) {
    throw createError(404, "Video not found!");
  }
  const comment = await Comment.create({
    videoId: req.body.videoId,
    desc: req.body.desc,
    userId: req.user.id,
  });
  res.status(201).json(comment);
});

export const deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment) throw createError(404, "Comment not found!");

  const video = await Video.findById(comment.videoId).select("userId").lean();
  const isAuthor = comment.userId === req.user.id;
  const isVideoOwner = video?.userId === req.user.id;
  if (!isAuthor && !isVideoOwner) {
    throw createError(
      403,
      "Only the comment author or the video owner can delete a comment!"
    );
  }

  await comment.deleteOne();
  res.status(200).json({ message: "The comment has been deleted!" });
});

export const getComments = asyncHandler(async (req, res) => {
  const { skip, limit } = paginate(req.valid.query);
  const comments = await Comment.find({ videoId: req.params.videoId })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();
  res.status(200).json(comments);
});
