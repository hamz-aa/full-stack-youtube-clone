import fs from "node:fs/promises";

// Detects the real type from the first bytes of a file, so the declared
// Content-Type and file name (both chosen by the client) are never trusted.
const sniff = (b) => {
  const at = (i, s) => b.subarray(i, i + s.length).toString("latin1") === s;
  if (at(4, "ftyp")) return { kind: "video", ext: "mp4", mime: "video/mp4" };
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) {
    return { kind: "video", ext: "webm", mime: "video/webm" };
  }
  if (at(0, "OggS")) return { kind: "video", ext: "ogv", mime: "video/ogg" };
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
    return { kind: "image", ext: "jpg", mime: "image/jpeg" };
  }
  if (at(1, "PNG")) return { kind: "image", ext: "png", mime: "image/png" };
  if (at(0, "RIFF") && at(8, "WEBP")) {
    return { kind: "image", ext: "webp", mime: "image/webp" };
  }
  return null;
};

export const detectFileType = async (file) => {
  const handle = await fs.open(file, "r");
  try {
    const buf = Buffer.alloc(16);
    const { bytesRead } = await handle.read(buf, 0, 16, 0);
    return sniff(buf.subarray(0, bytesRead));
  } finally {
    await handle.close();
  }
};
