import crypto from "node:crypto";
import fs from "node:fs/promises";
import multer from "multer";
import { env } from "../config/env.js";
import { storage } from "../storage/index.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createError } from "../utils/httpError.js";
import { detectFileType } from "../utils/fileType.js";

// Buffers one file in the driver's temp folder, rejecting by declared type
// first (cheap) and by real content afterwards (authoritative).
const receive = (kind, maxBytes) => {
  const parser = multer({
    dest: storage.tmpDir,
    limits: { fileSize: maxBytes, files: 1, fields: 0, parts: 2 },
    fileFilter: (_req, file, cb) =>
      file.mimetype.startsWith(`${kind}/`)
        ? cb(null, true)
        : cb(createError(415, `Only ${kind} files are allowed`)),
  }).single("file");
  return (req, res) =>
    new Promise((resolve, reject) =>
      parser(req, res, (err) => (err ? reject(err) : resolve()))
    );
};

const make = (kind, maxBytes) => {
  const parse = receive(kind, maxBytes);
  return asyncHandler(async (req, res) => {
    await parse(req, res);
    const file = req.file;
    if (!file) throw createError(400, "No file was uploaded");
    try {
      const type = await detectFileType(file.path);
      if (!type || type.kind !== kind) {
        throw createError(415, `That is not a valid ${kind} file`);
      }
      const key = `${kind}s/${req.user.id}/${crypto.randomUUID()}.${type.ext}`;
      await storage.save({ path: file.path, key, contentType: type.mime });
      res.status(201).json({
        key,
        url: storage.url(key),
        size: file.size,
        type: type.mime,
      });
    } finally {
      // Gone already when saved; removes rejected uploads.
      await fs.rm(file.path, { force: true });
    }
  });
};

export const uploadVideo = make("video", env.maxVideoBytes);
export const uploadImage = make("image", env.maxImageBytes);
