import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import swaggerUi from "swagger-ui-express";
import cookieParser from "cookie-parser";
import { sanitize } from "./middleware/sanitize.js";
import mongoose from "mongoose";
import { env } from "./config/env.js";
import authRoute from "./routes/auth.js";
import userRoute from "./routes/users.js";
import videoRoute from "./routes/videos.js";
import commentRoute from "./routes/comments.js";
import libraryRoute from "./routes/library.js";
import historyRoute from "./routes/history.js";
import uploadRoute from "./routes/uploads.js";
import { storage } from "./storage/index.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { requestLogger } from "./middleware/requestLogger.js";
import { openapi } from "./docs/openapi.js";
import { globalLimiter } from "./middleware/rateLimiters.js";

export const createApp = () => {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", env.TRUST_PROXY);

  app.use(requestLogger);
  app.use(helmet());
  app.use(compression());
  app.use(
    cors({
      origin: (origin, cb) =>
        // Requests without an Origin header (curl, same-origin) are not CORS.
        cb(null, !origin || env.clientOrigins.includes(origin)),
      credentials: true,
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    })
  );

  app.get("/health", (_req, res) => {
    const db = mongoose.connection.readyState === 1;
    res.status(db ? 200 : 503).json({ status: db ? "ok" : "degraded", db });
  });

  // Uploaded files (local driver), before the rate limiter: a player makes
  // many range requests while seeking.
  if (storage.middleware) app.use("/api/files", storage.middleware());

  app.use(globalLimiter);
  app.use(express.json({ limit: "10kb" }));
  app.use(cookieParser());
  app.use(sanitize);

  // API reference (OpenAPI 3). Raw spec at /api/openapi.json.
  app.get("/api/openapi.json", (_req, res) => res.json(openapi));
  app.use(
    "/api/docs",
    swaggerUi.serve,
    swaggerUi.setup(openapi, { customSiteTitle: "Kinora API" })
  );

  app.use("/api/auth", authRoute);
  app.use("/api/users", userRoute);
  app.use("/api/videos", videoRoute);
  app.use("/api/comments", commentRoute);
  app.use("/api/uploads", uploadRoute);
  app.use("/api/library", libraryRoute);
  app.use("/api/history", historyRoute);

  app.use(notFound);
  app.use(errorHandler);
  return app;
};
