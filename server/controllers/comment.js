import Comment from "../models/Comment.js";
import Video from "../models/Video.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createError } from "../utils/httpError.js";
import { paginate } from "../utils/pagination.js";

// Public shape: like counts instead of the list of who liked.
const present = (c, uid, replyCount = 0) => {
  const { likes = [], ...rest } = c.toObject ? c.toObject() : c;
  return {
    ...rest,
    likeCount: likes.length,
    liked: Boolean(uid && likes.includes(uid)),
    replyCount,
  };
};

const findComment = async (id) => {
  const comment = await Comment.findById(id);
  if (!comment) throw createError(404, "Comment not found!");
  return comment;
};

export const addComment = asyncHandler(async (req, res) => {
  const { videoId, parentId, desc } = req.body;
  if (!(await Video.exists({ _id: videoId }))) {
    throw createError(404, "Video not found!");
  }
  if (parentId) {
    const parent = await Comment.findById(parentId).select("videoId parentId");
    if (!parent || parent.videoId !== videoId) {
      throw createError(404, "Comment not found!");
    }
    // One level only: replying to a reply is not allowed.
    if (parent.parentId) {
      throw createError(400, "You can only reply to a top-level comment");
    }
  }
  const comment = await Comment.create({
    videoId,
    desc,
    parentId: parentId ?? null,
    userId: req.user.id,
  });
  res.status(201).json(present(comment, req.user.id));
});

export const editComment = asyncHandler(async (req, res) => {
  const comment = await findComment(req.params.id);
  if (comment.userId !== req.user.id) {
    throw createError(403, "You can edit only your own comment!");
  }
  comment.desc = req.body.desc;
  comment.editedAt = new Date();
  await comment.save();
  res.status(200).json(present(comment, req.user.id));
});

export const deleteComment = asyncHandler(async (req, res) => {
  const comment = await findComment(req.params.id);

  const video = await Video.findById(comment.videoId).select("userId").lean();
  const isAuthor = comment.userId === req.user.id;
  const isVideoOwner = video?.userId === req.user.id;
  if (!isAuthor && !isVideoOwner) {
    throw createError(
      403,
      "Only the comment author or the video owner can delete a comment!"
    );
  }

  // Deleting a top-level comment takes its replies with it.
  const replies = comment.parentId
    ? { deletedCount: 0 }
    : await Comment.deleteMany({ parentId: String(comment._id) });
  await comment.deleteOne();
  res.status(200).json({
    message: "The comment has been deleted!",
    removed: 1 + replies.deletedCount,
  });
});

export const getComments = asyncHandler(async (req, res) => {
  const { skip, limit } = paginate(req.valid.query);
  const uid = req.user?.id;
  const { videoId } = req.params;

  const [comments, total] = await Promise.all([
    Comment.find({ videoId, parentId: null })
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Comment.countDocuments({ videoId }),
  ]);

  const counts = await Comment.aggregate([
    { $match: { parentId: { $in: comments.map((c) => String(c._id)) } } },
    { $group: { _id: "$parentId", n: { $sum: 1 } } },
  ]);
  const replyCounts = new Map(counts.map((r) => [r._id, r.n]));

  res.status(200).json({
    comments: comments.map((c) =>
      present(c, uid, replyCounts.get(String(c._id)) ?? 0)
    ),
    total,
  });
});

export const getReplies = asyncHandler(async (req, res) => {
  const { skip, limit } = paginate(req.valid.query);
  const replies = await Comment.find({ parentId: req.params.id })
    .sort({ createdAt: 1, _id: 1 })
    .skip(skip)
    .limit(limit)
    .lean();
  res.status(200).json(replies.map((c) => present(c, req.user?.id)));
});

const setLike = (on) =>
  asyncHandler(async (req, res) => {
    const comment = await Comment.findByIdAndUpdate(
      req.params.id,
      on
        ? { $addToSet: { likes: req.user.id } }
        : { $pull: { likes: req.user.id } },
      { returnDocument: "after" }
    );
    if (!comment) throw createError(404, "Comment not found!");
    const { likeCount, liked } = present(comment, req.user.id);
    res.status(200).json({ likeCount, liked });
  });

export const likeComment = setLike(true);
export const unlikeComment = setLike(false);
