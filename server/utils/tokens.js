import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const ACCESS_TTL = "15m";
export const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const REFRESH_COOKIE = "refresh_token";
// The cookie is only sent to the auth routes.
export const REFRESH_COOKIE_PATH = "/api/auth";

const ALG = { algorithm: "HS256" };

export const signAccessToken = (user) =>
  jwt.sign({ id: String(user._id) }, env.JWT, {
    ...ALG,
    expiresIn: ACCESS_TTL,
  });

export const signRefreshToken = (user) =>
  jwt.sign(
    { id: String(user._id), v: user.tokenVersion ?? 0 },
    env.JWT_REFRESH_SECRET,
    { ...ALG, expiresIn: Math.floor(REFRESH_TTL_MS / 1000) }
  );

export const verifyAccessToken = (token) =>
  jwt.verify(token, env.JWT, { algorithms: ["HS256"] });

export const verifyRefreshToken = (token) =>
  jwt.verify(token, env.JWT_REFRESH_SECRET, { algorithms: ["HS256"] });

const cookieBase = () => ({
  httpOnly: true,
  secure: env.cookieSecure,
  ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  sameSite: env.COOKIE_SAMESITE,
  path: REFRESH_COOKIE_PATH,
});

export const setRefreshCookie = (res, user) =>
  res.cookie(REFRESH_COOKIE, signRefreshToken(user), {
    ...cookieBase(),
    maxAge: REFRESH_TTL_MS,
  });

export const clearRefreshCookie = (res) =>
  res.clearCookie(REFRESH_COOKIE, cookieBase());
