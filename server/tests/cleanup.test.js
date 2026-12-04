import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import mongoose from "mongoose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import Video from "../models/Video.js";
import { cleanupUnpublished } from "../services/cleanup.js";
import { createLocalStorage } from "../storage/local.js";

const HOUR = 3600_000;
const owner = new mongoose.Types.ObjectId().toString();
const key = (kind, ext) => `${kind}/${owner}/${crypto.randomUUID()}.${ext}`;

let dir;
let store;
beforeAll(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "kinora-cleanup-"));
  store = createLocalStorage({ dir, publicUrl: "http://x" });
});
afterAll(() => fs.rm(dir, { recursive: true, force: true }));

const put = async (k, ageHours) => {
  const full = path.join(dir, k);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, "x");
  const t = new Date(Date.now() - ageHours * HOUR);
  await fs.utimes(full, t, t);
  return k;
};

describe("cleanupUnpublished", () => {
  it("removes old unreferenced files, keeps recent and published ones", async () => {
    const oldOrphan = await put(key("videos", "mp4"), 30);
    const oldTmp = await put(".tmp/abc123", 30);
    const recent = await put(key("images", "jpg"), 1);
    const published = await put(key("videos", "mp4"), 30);
    await Video.create({
      userId: owner,
      title: "Kept",
      description: "d",
      imgUrl: "http://x/i",
      videoUrl: "http://x/v",
      videoKey: published,
    });

    const removed = await cleanupUnpublished({ maxAgeMs: 24 * HOUR, store });

    expect(removed).toBe(2);
    expect(await store.exists(oldOrphan)).toBe(false);
    expect(await store.exists(oldTmp)).toBe(false);
    expect(await store.exists(recent)).toBe(true);
    expect(await store.exists(published)).toBe(true);
  });

  it("does nothing for drivers that cannot list files", async () => {
    expect(await cleanupUnpublished({ store: { remove() {} } })).toBe(0);
  });
});
