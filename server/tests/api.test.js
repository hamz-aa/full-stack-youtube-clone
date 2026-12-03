import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { sanitize } from "../middleware/sanitize.js";

const app = createApp();
const PASSWORD = "Passw0rd123";

const signup = (name, extra = {}) =>
  request(app)
    .post("/api/auth/signup")
    .send({ name, email: `${name}@Example.com`, password: PASSWORD, ...extra });

// Signs up + signs in; returns the bearer token, user and refresh cookie.
const login = async (name) => {
  await signup(name);
  const res = await request(app)
    .post("/api/auth/signin")
    .send({ name, password: PASSWORD });
  return {
    user: res.body.user,
    token: res.body.accessToken,
    cookie: res.headers["set-cookie"],
    res,
  };
};

const auth = (t) => ({ Authorization: `Bearer ${t.token}` });

const videoBody = {
  title: "My video",
  description: "About it",
  imgUrl: "https://example.com/a.jpg",
  videoUrl: "https://example.com/a.mp4",
};

describe("auth", () => {
  it("signs up and signs in without leaking secrets", async () => {
    const up = await signup("alice");
    expect(up.status).toBe(201);
    expect(up.body.user.email).toBe("alice@example.com"); // normalized
    expect(JSON.stringify(up.body)).not.toMatch(/password|tokenVersion/);

    const t = await login("bob");
    expect(t.res.status).toBe(200);
    expect(t.token).toBeTruthy();
    expect(JSON.stringify(t.res.body)).not.toMatch(/"password"|tokenVersion/);
    const cookie = t.cookie.join(";");
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Path=\/api\/auth/);
  });

  it("rejects weak passwords, duplicates and wrong credentials", async () => {
    expect((await signup("carol", { password: "short" })).status).toBe(400);
    await signup("carol");
    expect((await signup("Carol")).status).toBe(409); // case-insensitive name
    const bad = await request(app)
      .post("/api/auth/signin")
      .send({ name: "carol", password: "WrongPass1" });
    expect(bad.status).toBe(401);
  });

  it("protected route without or with a bad token is a clean 401", async () => {
    expect((await request(app).get("/api/videos/sub")).status).toBe(401);
    const bad = await request(app)
      .get("/api/videos/sub")
      .set("Authorization", "Bearer garbage");
    expect(bad.status).toBe(401);
    // A token in the body is never accepted.
    const body = await request(app)
      .put("/api/users/sub/" + "a".repeat(24))
      .send({ headers: { Authorization: "Bearer x" } });
    expect(body.status).toBe(401);
  });

  it("refreshes the access token and logout revokes the session", async () => {
    const t = await login("dave");
    const refreshed = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", t.cookie);
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.accessToken).toBeTruthy();

    expect((await request(app).post("/api/auth/refresh")).status).toBe(401);

    const out = await request(app)
      .post("/api/auth/logout")
      .set("Cookie", t.cookie);
    expect(out.status).toBe(200);
    const again = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", t.cookie);
    expect(again.status).toBe(401);
  });

  it("google sign-in answers 503 when Firebase is not configured", async () => {
    const res = await request(app).post("/api/auth/google").send({});
    expect(res.status).toBe(503);
    expect(res.body.message).toBe("Google sign-in not configured");
  });
});

describe("users", () => {
  it("blocks mass assignment and never exposes sensitive fields", async () => {
    const a = await login("erin");
    const res = await request(app)
      .put(`/api/users/${a.user._id}`)
      .set(auth(a))
      .send({
        img: "https://example.com/me.png",
        subscribers: 999,
        fromGoogle: true,
      });
    expect(res.status).toBe(200);
    expect(res.body.img).toBe("https://example.com/me.png");
    expect(res.body.subscribers).toBe(0);
    expect(res.body.fromGoogle).toBe(false);
    expect(res.body.password).toBeUndefined();

    const pub = await request(app).get(`/api/users/find/${a.user._id}`);
    expect(pub.body.email).toBeUndefined();
    expect(pub.body.password).toBeUndefined();

    const extras = await signup("frank", { subscribers: 50 });
    expect(extras.body.user.subscribers).toBe(0);
  });

  it("only the owner can update or delete a user", async () => {
    const a = await login("gina");
    const b = await login("hank");
    const upd = await request(app)
      .put(`/api/users/${a.user._id}`)
      .set(auth(b))
      .send({ img: "https://example.com/x.png" });
    expect(upd.status).toBe(403);
    const del = await request(app)
      .delete(`/api/users/${a.user._id}`)
      .set(auth(b));
    expect(del.status).toBe(403);
  });

  it("subscribe/unsubscribe are idempotent and keep the counter right", async () => {
    const a = await login("ivan");
    const b = await login("judy");
    const sub = () =>
      request(app).put(`/api/users/sub/${b.user._id}`).set(auth(a));
    const unsub = () =>
      request(app).put(`/api/users/unsub/${b.user._id}`).set(auth(a));
    const count = async () =>
      (await request(app).get(`/api/users/find/${b.user._id}`)).body
        .subscribers;

    await sub();
    await sub();
    expect(await count()).toBe(1);
    await unsub();
    await unsub();
    expect(await count()).toBe(0);
  });
});

describe("videos and comments", () => {
  it("only the owner can edit or delete a video; update returns the document", async () => {
    const a = await login("kate");
    const b = await login("leo");
    const created = await request(app)
      .post("/api/videos")
      .set(auth(a))
      .send({ ...videoBody, userId: b.user._id, views: 1000 });
    expect(created.status).toBe(201);
    expect(created.body.userId).toBe(a.user._id);
    expect(created.body.views).toBe(0);

    const id = created.body._id;
    const other = await request(app)
      .put(`/api/videos/${id}`)
      .set(auth(b))
      .send({ title: "hacked" });
    expect(other.status).toBe(403);
    expect(
      (await request(app).delete(`/api/videos/${id}`).set(auth(b))).status
    ).toBe(403);

    const mine = await request(app)
      .put(`/api/videos/${id}`)
      .set(auth(a))
      .send({ title: "New title", views: 5000, userId: b.user._id });
    expect(mine.status).toBe(200);
    expect(mine.body.title).toBe("New title");
    expect(mine.body.views).toBe(0);
    expect(mine.body.userId).toBe(a.user._id);
  });

  it("stores an optional duration and lists the newest videos first, paged", async () => {
    const a = await login("quinn");
    const post = (body) =>
      request(app).post("/api/videos").set(auth(a)).send(body);
    const first = await post({ ...videoBody, title: "first", duration: 61 });
    expect(first.body.duration).toBe(61);
    expect((await post({ ...videoBody, duration: -5 })).status).toBe(400);
    await post({ ...videoBody, title: "second" });
    await post({ ...videoBody, title: "third" });

    const page1 = await request(app).get("/api/videos/latest?limit=2");
    expect(page1.body.map((v) => v.title)).toEqual(["third", "second"]);
    const page2 = await request(app).get("/api/videos/latest?limit=2&page=2");
    expect(page2.body.map((v) => v.title)).toEqual(["first"]);
  });

  it("like/dislike are idempotent and mutually exclusive", async () => {
    const a = await login("mia");
    const v = (
      await request(app).post("/api/videos").set(auth(a)).send(videoBody)
    ).body;
    const put = (action) =>
      request(app).put(`/api/users/${action}/${v._id}`).set(auth(a));

    await put("like");
    const second = await put("like");
    expect(second.body.likes).toEqual([a.user._id]);
    const disliked = await put("dislike");
    expect(disliked.body.likes).toEqual([]);
    expect(disliked.body.dislikes).toEqual([a.user._id]);

    const cleared = await put("unreact");
    expect(cleared.body).toEqual({ likes: [], dislikes: [] });
    expect((await put("unreact")).status).toBe(200);
  });

  it("a comment can be deleted by its author or the video owner only", async () => {
    const owner = await login("nina");
    const author = await login("omar");
    const stranger = await login("pete");
    const v = (
      await request(app).post("/api/videos").set(auth(owner)).send(videoBody)
    ).body;
    const add = () =>
      request(app)
        .post("/api/comments")
        .set(auth(author))
        .send({ videoId: v._id, desc: "hi" });
    const del = (c, who) =>
      request(app).delete(`/api/comments/${c._id}`).set(auth(who));

    const c1 = (await add()).body;
    expect((await del(c1, stranger)).status).toBe(403);
    expect((await del(c1, author)).status).toBe(200);

    const c2 = (await add()).body;
    expect((await del(c2, owner)).status).toBe(200);
  });
});

describe("production behavior", () => {
  it("echoes a safe X-Request-Id and generates one otherwise", async () => {
    const given = await request(app)
      .get("/health")
      .set("X-Request-Id", "trace-abc-12345");
    expect(given.headers["x-request-id"]).toBe("trace-abc-12345");

    const bad = await request(app).get("/health").set("X-Request-Id", "no way");
    expect(bad.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("serves the OpenAPI spec and docs, compressed", async () => {
    const spec = await request(app)
      .get("/api/openapi.json")
      .set("Accept-Encoding", "gzip");
    expect(spec.status).toBe(200);
    expect(spec.headers["content-encoding"]).toBe("gzip");
    expect(spec.body.openapi).toMatch(/^3\./);
    expect((await request(app).get("/api/docs/")).status).toBe(200);
  });

  it("sanitize removes operator and dotted keys in place", () => {
    const req = {
      body: { name: "a", $where: "x", nested: { $gt: 1, ok: 2, "a.b": 3 } },
      query: { q: "x", $ne: "1" },
      params: {},
    };
    sanitize(req, {}, () => {});
    expect(req.body).toEqual({ name: "a", nested: { ok: 2 } });
    expect(req.query).toEqual({ q: "x" });
  });
});
