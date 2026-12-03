import { z } from "zod";
import { objectId, pagination } from "./common.js";

const desc = z.string().trim().min(1).max(1000);

export const createCommentBody = z.object({
  videoId: objectId,
  parentId: objectId.optional(),
  desc,
});

export const editCommentBody = z.object({ desc });

export const commentsParams = z.object({ videoId: objectId });

export const commentsQuery = pagination.extend({
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
