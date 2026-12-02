import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import mongoSanitize from "express-mongo-sanitize";
import mongoose from "mongoose";
import { env } from "./config/env.js";
import authRoute from "./routes/auth.js";
import userRoute from "./routes/users.js";
import videoRoute from "./routes/videos.js";
import commentRoute from "./routes/comments.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { globalLimiter } from "./middleware/rateLimiters.js";

export const createApp = () => {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", env.TRUST_PROXY);

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, cb) =>
        // Requests without an Origin header (curl, same-origin) are not CORS.
        cb(null, !origin || env.clientOrigins.includes(origin)),
      credentials: true,
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    })
  );
  if (env.NODE_ENV === "development") app.use(morgan("dev"));
  else if (env.isProd) app.use(morgan("combined"));

  app.get("/health", (_req, res) => {
    const db = mongoose.connection.readyState === 1;
    res.status(db ? 200 : 503).json({ status: db ? "ok" : "degraded", db });
  });

  app.use(globalLimiter);
  app.use(express.json({ limit: "10kb" }));
  app.use(cookieParser());
  app.use(mongoSanitize());

  app.use("/api/auth", authRoute);
  app.use("/api/users", userRoute);
  app.use("/api/videos", videoRoute);
  app.use("/api/comments", commentRoute);

  app.use(notFound);
  app.use(errorHandler);
  return app;
};
