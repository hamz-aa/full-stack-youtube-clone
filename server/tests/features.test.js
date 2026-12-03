import fs from "node:fs/promises";
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { env } from "../config/env.js";

const app = createApp();
const PASSWORD = "Passw0rd123";

afterAll(() => fs.rm(env.uploadDir, { recursive: true, force: true }));

const login = async (name) => {
  await request(app)
    .post("/api/auth/signup")
    .send({ name, email: `${name}@example.com`, password: PASSWORD });
  const res = await request(app)
    .post("/api/auth/signin")
    .send({ name, password: PASSWORD });
  return {
    user: res.body.user,
    token: res.body.accessToken,
    cookie: res.headers["set-cookie"],
  };
};
const auth = (t) => ({ Authorization: `Bearer ${t.token}` });

const MP4 = Buffer.concat([
  Buffer.from([0, 0, 0, 0x18]),
  Buffer.from("ftypmp42"),
  Buffer.alloc(2000, 1),
]);
const JPEG = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
  Buffer.alloc(200),
]);

const upload = (t, kind, buf, mime) =>
  request(app)
    .post(`/api/uploads/${kind}`)
    .set(auth(t))
    .attach("file", buf, { filename: "x.bin", contentType: mime });

const publish = async (t, extra = {}) => {
  const v = (await upload(t, "video", MP4, "video/mp4")).body;
  const i = (await upload(t, "image", JPEG, "image/jpeg")).body;
  const res = await request(app)
    .post("/api/videos")
    .set(auth(t))
    .send({
      title: "T",
      description: "D",
      videoKey: v.key,
      imgKey: i.key,
      ...extra,
    });
  return { res, v, i };
};

const plain = (t, title = "V") =>
  request(app)
    .post("/api/videos")
    .set(auth(t))
    .send({
      title,
      description: "D",
      imgUrl: "https://example.com/a.jpg",
      videoUrl: "https://example.com/a.mp4",
    })
    .then((r) => r.body);

describe("uploads", () => {
  it("stores a video, serves it with range support and publishes it", async () => {
    const a = await login("upa");
    const { res, v, i } = await publish(a);
    expect(res.status).toBe(201);
    expect(res.body.videoUrl).toBe(v.url);
    expect(v.key.startsWith(`videos/${a.user._id}/`)).toBe(true);

    const range = await request(app)
      .get(new URL(v.url).pathname)
      .set("Range", "bytes=0-99");
    expect(range.status).toBe(206);
    expect(range.headers["content-range"]).toMatch(/^bytes 0-99\//);
    expect(range.headers["content-type"]).toBe("video/mp4");

    // Deleting the video removes its files.
    const del = await request(app)
      .delete(`/api/videos/${res.body._id}`)
      .set(auth(a));
    expect(del.status).toBe(200);
    expect((await request(app).get(new URL(v.url).pathname)).status).toBe(404);
    expect((await request(app).get(new URL(i.url).pathname)).status).toBe(404);
  });

  it("requires auth and rejects files that are not what they claim", async () => {
    const a = await login("upb");
    const anon = await request(app)
      .post("/api/uploads/video")
      .attach("file", MP4, { filename: "x.mp4", contentType: "video/mp4" });
    expect(anon.status).toBe(401);

    const wrongMime = await upload(a, "video", MP4, "text/plain");
    expect(wrongMime.status).toBe(415);
    const fake = await upload(
      a,
      "video",
      Buffer.from("not a video at all"),
      "video/mp4"
    );
    expect(fake.status).toBe(415);
    const imageAsVideo = await upload(a, "video", JPEG, "video/mp4");
    expect(imageAsVideo.status).toBe(415);
  });

  it("will not publish with another user's upload", async () => {
    const a = await login("upc");
    const b = await login("upd");
    const theirs = (await upload(a, "video", MP4, "video/mp4")).body;
    const mine = (await upload(b, "image", JPEG, "image/jpeg")).body;
    const res = await request(app).post("/api/videos").set(auth(b)).send({
      title: "T",
      description: "D",
      videoKey: theirs.key,
      imgKey: mine.key,
    });
    expect(res.status).toBe(400);
  });

  it("lets the owner replace a thumbnail and lists their uploads", async () => {
    const a = await login("upe");
    const b = await login("upf");
    const { res, i } = await publish(a);
    const next = (await upload(a, "image", JPEG, "image/jpeg")).body;
    const edit = await request(app)
      .put(`/api/videos/${res.body._id}`)
      .set(auth(a))
      .send({ imgKey: next.key, title: "Renamed" });
    expect(edit.body.imgUrl).toBe(next.url);
    expect((await request(app).get(new URL(i.url).pathname)).status).toBe(404);

    const mine = await request(app).get("/api/videos/mine").set(auth(a));
    expect(mine.body.map((v) => v.title)).toEqual(["Renamed"]);
    expect(
      (await request(app).get("/api/videos/mine").set(auth(b))).body
    ).toEqual([]);
    expect((await request(app).get("/api/videos/mine")).status).toBe(401);
  });
});

describe("library and history", () => {
  it("saves, lists and removes videos for the signed-in user only", async () => {
    const a = await login("liba");
    const b = await login("libb");
    const v = await plain(a);
    const put = () => request(app).put(`/api/library/${v._id}`).set(auth(b));

    await put();
    await put(); // idempotent
    const list = await request(app).get("/api/library").set(auth(b));
    expect(list.body.map((x) => x._id)).toEqual([v._id]);
    expect(
      (await request(app).get(`/api/library/${v._id}`).set(auth(b))).body.saved
    ).toBe(true);
    expect((await request(app).get("/api/library").set(auth(a))).body).toEqual(
      []
    );
    expect((await request(app).get("/api/library")).status).toBe(401);

    await request(app).delete(`/api/library/${v._id}`).set(auth(b));
    expect((await request(app).get("/api/library").set(auth(b))).body).toEqual(
      []
    );
    const missing = await request(app)
      .put(`/api/library/${"a".repeat(24)}`)
      .set(auth(b));
    expect(missing.status).toBe(404);
  });

  it("records history once per video, newest first, with remove and clear", async () => {
    const a = await login("hista");
    const v1 = await plain(a, "one");
    const v2 = await plain(a, "two");
    const watch = (v) => request(app).put(`/api/history/${v._id}`).set(auth(a));
    await watch(v1);
    await watch(v2);
    await watch(v1);
    const list = await request(app).get("/api/history").set(auth(a));
    expect(list.body.map((x) => x.title)).toEqual(["one", "two"]);
    expect(list.body[0].watchedAt).toBeTruthy();
    expect((await request(app).get("/api/history")).status).toBe(401);

    await request(app).delete(`/api/history/${v1._id}`).set(auth(a));
    expect(
      (await request(app).get("/api/history").set(auth(a))).body
    ).toHaveLength(1);
    await request(app).delete("/api/history").set(auth(a));
    expect((await request(app).get("/api/history").set(auth(a))).body).toEqual(
      []
    );
  });
});

describe("channels", () => {
  it("lists a channel's videos by newest or most viewed, with stats", async () => {
    const a = await login("chana");
    const old = await plain(a, "old");
    await plain(a, "new");
    await request(app).put(`/api/videos/view/${old._id}`);

    const newest = await request(app).get(`/api/videos/user/${a.user._id}`);
    expect(newest.body.map((v) => v.title)).toEqual(["new", "old"]);
    const popular = await request(app).get(
      `/api/videos/user/${a.user._id}?sort=popular`
    );
    expect(popular.body.map((v) => v.title)).toEqual(["old", "new"]);

    const stats = await request(app).get(`/api/users/stats/${a.user._id}`);
    expect(stats.body).toEqual({ videoCount: 2, totalViews: 1 });
  });
});

describe("comments", () => {
  it("supports replies, likes, edits and correct counts", async () => {
    const owner = await login("cmo");
    const a = await login("cma");
    const b = await login("cmb");
    const v = await plain(owner);
    const post = (t, body) =>
      request(app)
        .post("/api/comments")
        .set(auth(t))
        .send({ videoId: v._id, ...body });

    const top = (await post(a, { desc: "top" })).body;
    const reply = await post(b, { desc: "re", parentId: top._id });
    expect(reply.status).toBe(201);
    // One level only.
    expect(
      (await post(a, { desc: "deep", parentId: reply.body._id })).status
    ).toBe(400);

    const like = await request(app)
      .put(`/api/comments/${top._id}/like`)
      .set(auth(b));
    await request(app).put(`/api/comments/${top._id}/like`).set(auth(b));
    expect(like.body).toEqual({ likeCount: 1, liked: true });

    const list = await request(app).get(`/api/comments/${v._id}`).set(auth(b));
    expect(list.body.total).toBe(2);
    expect(list.body.comments).toHaveLength(1);
    expect(list.body.comments[0]).toMatchObject({
      replyCount: 1,
      likeCount: 1,
      liked: true,
    });
    expect(list.body.comments[0].likes).toBeUndefined();
    const anon = await request(app).get(`/api/comments/${v._id}`);
    expect(anon.body.comments[0].liked).toBe(false);

    const replies = await request(app).get(`/api/comments/${top._id}/replies`);
    expect(replies.body.map((c) => c.desc)).toEqual(["re"]);

    // Only the author edits.
    const edit = (t) =>
      request(app)
        .put(`/api/comments/${top._id}`)
        .set(auth(t))
        .send({ desc: "edited" });
    expect((await edit(b)).status).toBe(403);
    expect((await edit(owner)).status).toBe(403);
    const ok = await edit(a);
    expect(ok.body.desc).toBe("edited");
    expect(ok.body.editedAt).toBeTruthy();

    // The video owner deletes; replies go with it.
    const del = await request(app)
      .delete(`/api/comments/${top._id}`)
      .set(auth(owner));
    expect(del.body.removed).toBe(2);
    expect((await request(app).get(`/api/comments/${v._id}`)).body.total).toBe(
      0
    );
  });
});

describe("account", () => {
  it("changes the password only with the current one, and only for yourself", async () => {
    const a = await login("pwa");
    const b = await login("pwb");
    const put = (t, id, body) =>
      request(app).put(`/api/users/${id}/password`).set(auth(t)).send(body);

    expect(
      (
        await put(b, a.user._id, {
          currentPassword: PASSWORD,
          newPassword: "NewPassw0rd",
        })
      ).status
    ).toBe(403);
    const wrong = await put(a, a.user._id, {
      currentPassword: "Nope12345",
      newPassword: "NewPassw0rd",
    });
    expect(wrong.status).toBe(400);
    expect(wrong.body.errors[0].path).toBe("body.currentPassword");

    const ok = await put(a, a.user._id, {
      currentPassword: PASSWORD,
      newPassword: "NewPassw0rd",
    });
    expect(ok.status).toBe(200);
    expect(ok.body.accessToken).toBeTruthy();
    // Old refresh cookie is revoked, the new password works.
    expect(
      (await request(app).post("/api/auth/refresh").set("Cookie", a.cookie))
        .status
    ).toBe(401);
    const signin = await request(app)
      .post("/api/auth/signin")
      .send({ name: "pwa", password: "NewPassw0rd" });
    expect(signin.status).toBe(200);
  });

  it("updates the display name and avatar from an upload", async () => {
    const a = await login("avaa");
    const img = (await upload(a, "image", JPEG, "image/jpeg")).body;
    const res = await request(app)
      .put(`/api/users/${a.user._id}`)
      .set(auth(a))
      .send({ name: "avatar_a", imgKey: img.key, about: "Hello" });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      name: "avatar_a",
      img: img.url,
      about: "Hello",
    });
    expect(res.body.imgKey).toBeUndefined();
  });
});
