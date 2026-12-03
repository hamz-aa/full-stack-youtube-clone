import express from "express";
import {
  addVideo,
  addView,
  byUser,
  deleteVideo,
  getBySearch,
  getByTags,
  getVideo,
  latest,
  mine,
  random,
  subscribed,
  trend,
  updateVideo,
} from "../controllers/video.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { viewLimiter } from "../middleware/rateLimiters.js";
import { idParams } from "../validators/common.js";
import {
  createVideoBody,
  feedQuery,
  searchQuery,
  tagsQuery,
  updateVideoBody,
  userVideosQuery,
} from "../validators/video.js";

const router = express.Router();

router.post("/", requireAuth, validate({ body: createVideoBody }), addVideo);
router.put(
  "/:id",
  requireAuth,
  validate({ params: idParams, body: updateVideoBody }),
  updateVideo
);
router.delete("/:id", requireAuth, validate({ params: idParams }), deleteVideo);

router.get("/mine", requireAuth, validate({ query: feedQuery }), mine);
router.get(
  "/user/:id",
  validate({ params: idParams, query: userVideosQuery }),
  byUser
);
router.get("/find/:id", validate({ params: idParams }), getVideo);
router.put("/view/:id", validate({ params: idParams }), viewLimiter, addView);

router.get("/trend", validate({ query: feedQuery }), trend);
router.get("/latest", validate({ query: feedQuery }), latest);
router.get("/random", validate({ query: feedQuery }), random);
router.get("/sub", requireAuth, validate({ query: feedQuery }), subscribed);
router.get("/tags", validate({ query: tagsQuery }), getByTags);
router.get("/search", validate({ query: searchQuery }), getBySearch);

export default router;
