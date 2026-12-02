import mongoose from "mongoose";
import { env } from "./config/env.js";
import { createApp } from "./app.js";

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled rejection:", reason);
});
process.on("uncaughtException", (err) => {
  console.error("Uncaught exception:", err);
  process.exit(1);
});

try {
  await mongoose.connect(env.MONGO, { serverSelectionTimeoutMS: 5000 });
  console.log("connected to db");
} catch (err) {
  console.error("Could not connect to MongoDB:", err.message);
  process.exit(1);
}

const server = createApp().listen(env.PORT, () => {
  console.log(`server listening on port ${env.PORT}`);
});

const shutdown = () =>
  server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
