import express from "express";
import {
  listSaved,
  saveVideo,
  savedStatus,
  unsaveVideo,
} from "../controllers/library.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { pagination } from "../validators/common.js";
import { videoIdParams } from "../validators/user.js";

const router = express.Router();

router.use(requireAuth);
router.get("/", validate({ query: pagination }), listSaved);
router.get("/:videoId", validate({ params: videoIdParams }), savedStatus);
router.put("/:videoId", validate({ params: videoIdParams }), saveVideo);
router.delete("/:videoId", validate({ params: videoIdParams }), unsaveVideo);

export default router;
