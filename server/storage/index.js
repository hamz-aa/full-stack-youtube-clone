// Storage driver interface (what a new driver must implement):
//
//   name: string
//   url(key): string                       public URL of a stored file
//   save({ path, key, contentType }): Promise<string>
//                                          store the temp file at `path` as `key`
//   remove(key): Promise<void>             delete (missing files are fine)
//   exists(key): Promise<boolean>
//   list?(): Promise<{ key, mtimeMs }[]>   enables the unpublished-upload cleanup
//   tmpDir?: string                        where uploads are buffered first
//   middleware?(): express handler         serves files itself (local only)
//
// Add Cloudinary, S3 or Firebase Storage by writing storage/<name>.js with the
// same shape and selecting it with STORAGE_DRIVER.
import { env } from "../config/env.js";
import { createLocalStorage } from "./local.js";

const drivers = {
  local: () =>
    createLocalStorage({ dir: env.uploadDir, publicUrl: env.publicUrl }),
};

export const storage = drivers[env.STORAGE_DRIVER]();

// Keys have a fixed shape and are namespaced by owner, so a user can only
// reference (and delete) files they uploaded themselves.
const KEY =
  /^(videos|images)\/([a-f\d]{24})\/[a-f\d-]{36}\.(mp4|webm|ogv|jpg|png|webp)$/;

export const keyOwner = (key) => KEY.exec(key)?.[2] ?? null;
export const keyKind = (key) => KEY.exec(key)?.[1]?.slice(0, -1) ?? null;

// Deletes stored files, ignoring empty values and failures (best effort).
export const removeFiles = async (...keys) => {
  await Promise.all(
    keys.filter(Boolean).map((k) => storage.remove(k).catch(() => {}))
  );
};
