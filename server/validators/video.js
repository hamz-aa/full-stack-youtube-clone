import { z } from "zod";
import { httpUrl, pagination } from "./common.js";

const tags = z.array(z.string().trim().toLowerCase().min(1).max(30)).max(10);

const title = z.string().trim().min(1).max(150);
const duration = z.number().min(0).max(86400);
const description = z.string().trim().min(1).max(5000);

const key = z.string().trim().max(200);

// Either a URL or the key of a file uploaded via /api/uploads (preferred).
export const createVideoBody = z
  .object({
    title,
    description,
    imgUrl: httpUrl.optional(),
    videoUrl: httpUrl.optional(),
    imgKey: key.optional(),
    videoKey: key.optional(),
    duration: duration.optional(),
    tags: tags.default([]),
  })
  .refine((v) => v.imgUrl || v.imgKey, {
    message: "A thumbnail is required",
    path: ["imgKey"],
  })
  .refine((v) => v.videoUrl || v.videoKey, {
    message: "A video file is required",
    path: ["videoKey"],
  });

export const updateVideoBody = z
  .object({
    title: title.optional(),
    description: description.optional(),
    imgUrl: httpUrl.optional(),
    videoUrl: httpUrl.optional(),
    imgKey: key.optional(),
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

export const userVideosQuery = pagination.extend({
  sort: z.enum(["new", "popular"]).default("new"),
});
