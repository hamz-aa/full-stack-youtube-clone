import { createError } from "../utils/httpError.js";
import { verifyAccessToken } from "../utils/tokens.js";

// Access tokens are read only from the Authorization header, never the body.
export const requireAuth = (req, _res, next) => {
  const header = req.headers.authorization;
  const match = typeof header === "string" && /^Bearer (\S+)$/.exec(header);
  if (!match) return next(createError(401, "You are not authenticated!"));

  try {
    const payload = verifyAccessToken(match[1]);
    if (typeof payload.id !== "string") throw new Error("bad payload");
    req.user = { id: payload.id };
    next();
  } catch (err) {
    const message =
      err.name === "TokenExpiredError"
        ? "Token expired"
        : "Token is not valid!";
    next(createError(401, message));
  }
};

// Like requireAuth, but anonymous requests (and bad tokens) just continue
// without req.user. For public reads that personalize when signed in.
export const optionalAuth = (req, _res, next) => {
  const header = req.headers.authorization;
  const match = typeof header === "string" && /^Bearer (\S+)$/.exec(header);
  if (match) {
    try {
      const payload = verifyAccessToken(match[1]);
      if (typeof payload.id === "string") req.user = { id: payload.id };
    } catch {
      // Treated as signed out.
    }
  }
  next();
};
