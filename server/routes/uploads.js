import express from "express";
import { uploadImage, uploadVideo } from "../controllers/upload.js";
import { requireAuth } from "../middleware/auth.js";
import { uploadLimiter } from "../middleware/rateLimiters.js";

const router = express.Router();

router.use(requireAuth, uploadLimiter);
router.post("/video", uploadVideo);
router.post("/image", uploadImage);

export default router;
