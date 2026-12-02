import express from "express";
import {
  googleAuth,
  logout,
  refresh,
  signin,
  signup,
} from "../controllers/auth.js";
import { validate } from "../middleware/validate.js";
import { authLimiter } from "../middleware/rateLimiters.js";
import { env } from "../config/env.js";
import { createError } from "../utils/httpError.js";
import { googleBody, signinBody, signupBody } from "../validators/auth.js";

const router = express.Router();

router.use(authLimiter);

router.post("/signup", validate({ body: signupBody }), signup);
router.post("/signin", validate({ body: signinBody }), signin);
router.post("/refresh", refresh);
router.post("/logout", logout);

// Answers 503 before anything else when Firebase Admin is not configured.
const requireGoogleConfigured = (_req, _res, next) =>
  env.firebaseConfigured
    ? next()
    : next(createError(503, "Google sign-in not configured"));

router.post(
  "/google",
  requireGoogleConfigured,
  validate({ body: googleBody }),
  googleAuth
);

export default router;
