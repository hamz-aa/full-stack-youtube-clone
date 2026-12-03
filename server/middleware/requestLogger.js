import { randomUUID } from "node:crypto";
import pinoHttp from "pino-http";
import { logger } from "../utils/logger.js";

// Reuses a sane incoming X-Request-Id (set by a proxy) or makes a new one, and
// echoes it back so a user's error report can be matched to a log line.
const SAFE_ID = /^[\w.-]{8,64}$/;

export const requestLogger = pinoHttp({
  logger,
  genReqId: (req, res) => {
    const incoming = req.headers["x-request-id"];
    const id =
      typeof incoming === "string" && SAFE_ID.test(incoming)
        ? incoming
        : randomUUID();
    res.setHeader("X-Request-Id", id);
    return id;
  },
  autoLogging: { ignore: (req) => req.url === "/health" },
  customLogLevel: (_req, res, err) =>
    err || res.statusCode >= 500
      ? "error"
      : res.statusCode >= 400
        ? "warn"
        : "info",
  serializers: {
    req: (req) => ({ id: req.id, method: req.method, url: req.url }),
    res: (res) => ({ statusCode: res.statusCode }),
  },
});
