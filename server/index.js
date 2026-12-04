import mongoose from "mongoose";
import { env } from "./config/env.js";
import { createApp } from "./app.js";
import { startCleanup } from "./services/cleanup.js";
import { logger } from "./utils/logger.js";

process.on("unhandledRejection", (reason) => {
  logger.error({ err: reason }, "unhandled rejection");
});
process.on("uncaughtException", (err) => {
  logger.fatal({ err }, "uncaught exception");
  process.exit(1);
});

try {
  await mongoose.connect(env.MONGO, { serverSelectionTimeoutMS: 5000 });
  logger.info({ db: mongoose.connection.name }, "connected to MongoDB");
} catch (err) {
  logger.fatal({ err }, "could not connect to MongoDB");
  process.exit(1);
}

const server = createApp().listen(env.PORT, () => {
  logger.info({ port: env.PORT, env: env.NODE_ENV }, "server listening");
});

const stopCleanup = startCleanup();

// Graceful shutdown: stop accepting connections, let in-flight requests
// finish, close MongoDB, then exit. A timer forces exit if something hangs.
let shuttingDown = false;
const shutdown = (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  stopCleanup();
  logger.info({ signal }, "shutting down");

  const force = setTimeout(() => {
    logger.error("shutdown timed out, forcing exit");
    process.exit(1);
  }, 10_000);
  force.unref();

  server.close(async (err) => {
    try {
      await mongoose.disconnect();
    } catch (e) {
      logger.error({ err: e }, "error closing MongoDB");
    }
    if (err) logger.error({ err }, "error closing HTTP server");
    process.exit(err ? 1 : 0);
  });
  // Drop idle keep-alive sockets so close() is not held open by them.
  server.closeIdleConnections();
};
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
