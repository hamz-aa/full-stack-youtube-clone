import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";

const make = (options) =>
  rateLimit({
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skip: () => env.isTest,
    message: {
      success: false,
      status: 429,
      message: "Too many requests, try again later.",
    },
    ...options,
  });

export const globalLimiter = make({ windowMs: 60 * 1000, limit: 300 });

// Sign in / sign up / refresh: strict, to slow down brute force.
export const authLimiter = make({ windowMs: 15 * 60 * 1000, limit: 30 });

// One counted view per client and video every 10 minutes.
export const viewLimiter = make({
  windowMs: 10 * 60 * 1000,
  limit: 1,
  keyGenerator: (req) => `${req.ip}:${req.params.id}`,
  validate: { keyGeneratorIpFallback: false },
});

// File uploads are expensive: cap them per client.
export const uploadLimiter = make({ windowMs: 60 * 60 * 1000, limit: 40 });
