import os from "node:os";
import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.js"],
    setupFiles: ["tests/setup.js"],
    hookTimeout: 600000, // first run downloads a mongod binary
    testTimeout: 20000,
    // Fixed values so the suite never depends on (or touches) a real .env.
    env: {
      NODE_ENV: "test",
      // Match the Docker image (mongo:7); the binary is cached after first run.
      MONGOMS_VERSION: "7.0.14",
      MONGO: "mongodb://127.0.0.1:1/unused",
      JWT: "test-access-secret-test-access-secret-0123",
      JWT_REFRESH_SECRET: "test-refresh-secret-test-refresh-secret-01",
      CLIENT_URL: "http://localhost:5173",
      UPLOAD_DIR: path.join(os.tmpdir(), "kinora-test-uploads"),
      FIREBASE_PROJECT_ID: "",
      FIREBASE_CLIENT_EMAIL: "",
      FIREBASE_PRIVATE_KEY: "",
    },
  },
});
