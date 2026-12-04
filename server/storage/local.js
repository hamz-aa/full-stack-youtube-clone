import fs from "node:fs/promises";
import path from "node:path";
import express from "express";

// Local disk driver. Files live under `dir`, keyed by relative paths such as
// "videos/<userId>/<uuid>.mp4", and are served by the API at /api/files/<key>
// (express.static answers HTTP range requests, so players can seek).
export const createLocalStorage = ({ dir, publicUrl }) => {
  const root = path.resolve(dir);

  const locate = (key) => {
    const full = path.resolve(root, key);
    if (!full.startsWith(root + path.sep)) throw new Error("Invalid key");
    return full;
  };

  return {
    name: "local",
    tmpDir: path.join(root, ".tmp"),

    url: (key) => `${publicUrl}/api/files/${key}`,

    // Moves a finished temp file into place under `key`.
    async save({ path: from, key }) {
      const to = locate(key);
      await fs.mkdir(path.dirname(to), { recursive: true });
      try {
        await fs.rename(from, to);
      } catch (err) {
        if (err.code !== "EXDEV") throw err;
        await fs.copyFile(from, to);
        await fs.rm(from, { force: true });
      }
      return key;
    },

    // Deleting a missing file is not an error.
    async remove(key) {
      await fs.rm(locate(key), { force: true });
    },

    async exists(key) {
      try {
        await fs.access(locate(key));
        return true;
      } catch {
        return false;
      }
    },

    // Every stored file (and any stale buffered upload under .tmp) with its
    // age, so unpublished uploads can be found. Used by the cleanup job.
    async list() {
      const out = [];
      const walk = async (rel) => {
        let entries;
        try {
          entries = await fs.readdir(path.join(root, rel), {
            withFileTypes: true,
          });
        } catch {
          return;
        }
        for (const e of entries) {
          const key = rel ? `${rel}/${e.name}` : e.name;
          if (e.isDirectory()) await walk(key);
          else {
            const st = await fs.stat(path.join(root, key)).catch(() => null);
            if (st) out.push({ key, mtimeMs: st.mtimeMs });
          }
        }
      };
      await walk("");
      return out;
    },

    // Optional: drivers backed by a CDN or bucket simply do not provide this.
    middleware: () =>
      express.static(root, {
        acceptRanges: true,
        dotfiles: "ignore",
        index: false,
        redirect: false,
        immutable: true,
        maxAge: "30d",
        setHeaders: (res) => {
          // The web app is served from another origin in development.
          res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
        },
      }),
  };
};
