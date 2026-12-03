import { z } from "zod";
import { httpUrl, pagination } from "./common.js";

const tags = z.array(z.string().trim().toLowerCase().min(1).max(30)).max(10);

const title = z.string().trim().min(1).max(150);
const duration = z.number().min(0).max(86400);
const description = z.string().trim().min(1).max(5000);

export const createVideoBody = z.object({
  title,
  description,
  imgUrl: httpUrl,
  videoUrl: httpUrl,
  duration: duration.optional(),
  tags: tags.default([]),
});

export const updateVideoBody = z
  .object({
    title: title.optional(),
    description: description.optional(),
    imgUrl: httpUrl.optional(),
    videoUrl: httpUrl.optional(),
    duration: duration.optional(),
    tags: tags.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");

export const feedQuery = pagination;

export const tagsQuery = pagination.extend({
  tags: z
    .string()
    .min(1)
    .max(300)
    .transform((s) =>
      s
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 10)
    ),
});

export const searchQuery = pagination.extend({
  q: z.string().trim().min(1).max(100),
});
