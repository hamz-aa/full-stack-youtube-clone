import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import User, { NAME_COLLATION } from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createError } from "../utils/httpError.js";
import {
  REFRESH_COOKIE,
  clearRefreshCookie,
  setRefreshCookie,
  signAccessToken,
  verifyRefreshToken,
} from "../utils/tokens.js";
import { getFirebaseAuth } from "../utils/firebase.js";

const BCRYPT_ROUNDS = 10;

// Issues the refresh cookie and returns the body for the client.
const startSession = (res, user) => {
  setRefreshCookie(res, user);
  return { user, accessToken: signAccessToken(user) };
};

export const signup = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({ name, email, password: hash });
  res.status(201).json({ user });
});

export const signin = asyncHandler(async (req, res) => {
  const { name, password } = req.body;
  const user = await User.findOne({ name })
    .collation(NAME_COLLATION)
    .select("+password +tokenVersion");

  // Same answer for unknown user, Google-only account and wrong password.
  const ok = user?.password && (await bcrypt.compare(password, user.password));
  if (!ok) throw createError(401, "Wrong credentials!");

  res.status(200).json(startSession(res, user));
});

export const refresh = asyncHandler(async (req, res) => {
  const fail = () => {
    clearRefreshCookie(res);
    return createError(401, "Session expired, please sign in again");
  };

  const token = req.cookies?.[REFRESH_COOKIE];
  if (typeof token !== "string") throw fail();

  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    throw fail();
  }

  const user = await User.findById(payload.id).select("+tokenVersion");
  if (!user || (user.tokenVersion ?? 0) !== payload.v) throw fail();

  res.status(200).json(startSession(res, user));
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (typeof token === "string") {
    try {
      const payload = verifyRefreshToken(token);
      // Revokes every refresh token issued before now for this user.
      await User.updateOne(
        { _id: payload.id, tokenVersion: payload.v ?? 0 },
        { $inc: { tokenVersion: 1 } }
      );
    } catch {
      // Invalid or expired cookie: nothing to revoke.
    }
  }
  clearRefreshCookie(res);
  res.status(200).json({ message: "Logged out" });
});

// Builds a valid unique username from a Google display name.
const uniqueName = async (displayName, email) => {
  const base =
    (displayName || email.split("@")[0])
      .replace(/[^A-Za-z0-9_.-]+/g, "_")
      .slice(0, 22)
      .padEnd(3, "_") || "user";
  let candidate = base;
  for (let i = 0; i < 5; i++) {
    const taken = await User.exists({ name: candidate }).collation(
      NAME_COLLATION
    );
    if (!taken) return candidate;
    candidate = `${base}_${crypto.randomInt(1000, 10000)}`;
  }
  return `${base}_${crypto.randomBytes(3).toString("hex")}`;
};

export const googleAuth = asyncHandler(async (req, res) => {
  const authPromise = getFirebaseAuth();
  if (!authPromise) {
    throw createError(503, "Google sign-in not configured");
  }

  let decoded;
  try {
    decoded = await (await authPromise).verifyIdToken(req.body.idToken);
  } catch {
    throw createError(401, "Invalid Google token");
  }

  const email = decoded.email?.trim().toLowerCase();
  if (!email || decoded.email_verified !== true) {
    throw createError(401, "Google account email is not verified");
  }

  let user = await User.findOne({ email }).select("+tokenVersion");
  if (!user) {
    user = await User.create({
      name: await uniqueName(decoded.name, email),
      email,
      img: decoded.picture,
      fromGoogle: true,
    });
  }

  res.status(200).json(startSession(res, user));
});
