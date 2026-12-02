import express from "express";
import {
  addComment,
  deleteComment,
  getComments,
} from "../controllers/comment.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { idParams } from "../validators/common.js";
import {
  commentsParams,
  commentsQuery,
  createCommentBody,
} from "../validators/comment.js";

const router = express.Router();

router.post(
  "/",
  requireAuth,
  validate({ body: createCommentBody }),
  addComment
);
router.delete(
  "/:id",
  requireAuth,
  validate({ params: idParams }),
  deleteComment
);
router.get(
  "/:videoId",
  validate({ params: commentsParams, query: commentsQuery }),
  getComments
);

export default router;
