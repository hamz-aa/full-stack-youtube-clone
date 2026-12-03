import express from "express";
import {
  addComment,
  deleteComment,
  editComment,
  getComments,
  getReplies,
  likeComment,
  unlikeComment,
} from "../controllers/comment.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { idParams } from "../validators/common.js";
import {
  commentsParams,
  commentsQuery,
  createCommentBody,
  editCommentBody,
} from "../validators/comment.js";

const router = express.Router();

router.post(
  "/",
  requireAuth,
  validate({ body: createCommentBody }),
  addComment
);
router.put(
  "/:id",
  requireAuth,
  validate({ params: idParams, body: editCommentBody }),
  editComment
);
router.delete(
  "/:id",
  requireAuth,
  validate({ params: idParams }),
  deleteComment
);
router.put(
  "/:id/like",
  requireAuth,
  validate({ params: idParams }),
  likeComment
);
router.put(
  "/:id/unlike",
  requireAuth,
  validate({ params: idParams }),
  unlikeComment
);
router.get(
  "/:id/replies",
  optionalAuth,
  validate({ params: idParams, query: commentsQuery }),
  getReplies
);
router.get(
  "/:videoId",
  optionalAuth,
  validate({ params: commentsParams, query: commentsQuery }),
  getComments
);

export default router;
