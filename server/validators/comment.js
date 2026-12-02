import { z } from "zod";
import { objectId, pagination } from "./common.js";

export const createCommentBody = z.object({
  videoId: objectId,
  desc: z.string().trim().min(1).max(1000),
});

export const commentsParams = z.object({ videoId: objectId });

export const commentsQuery = pagination.extend({
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
