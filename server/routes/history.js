import express from "express";
import {
  clearHistory,
  listHistory,
  recordWatch,
  removeEntry,
} from "../controllers/history.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { pagination } from "../validators/common.js";
import { videoIdParams } from "../validators/user.js";

const router = express.Router();

router.use(requireAuth);
router.get("/", validate({ query: pagination }), listHistory);
router.delete("/", clearHistory);
router.put("/:videoId", validate({ params: videoIdParams }), recordWatch);
router.delete("/:videoId", validate({ params: videoIdParams }), removeEntry);

export default router;
