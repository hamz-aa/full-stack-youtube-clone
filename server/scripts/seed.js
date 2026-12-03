// Demo data for local development.
//
//   npm run seed        add demo users, videos, comments (with replies and
//                       likes), subscriptions, saved videos and history
//                       (idempotent: running it again changes nothing)
//   npm run seed:reset  wipe users, videos and comments, then seed again
//
// Uses the database from MONGO in server/.env. Refuses to run with
// NODE_ENV=production unless SEED_ALLOW_PRODUCTION=1.
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import User from "../models/User.js";
import Video from "../models/Video.js";
import Comment from "../models/Comment.js";
import Save from "../models/Save.js";
import HistoryEntry from "../models/HistoryEntry.js";

export const DEMO_PASSWORD = "Kinora123!";
const DAY = 24 * 60 * 60 * 1000;

const USERS = [
  { name: "demo", email: "demo@kinora.test" },
  { name: "aria.vale", email: "aria@kinora.test" },
  { name: "northlight", email: "northlight@kinora.test" },
  { name: "studio_marlow", email: "marlow@kinora.test" },
  { name: "kenji", email: "kenji@kinora.test" },
  { name: "juniper", email: "juniper@kinora.test" },
];

// Public, CORS-friendly sample clips (all verified to answer with video/mp4).
const MEDIA = [
  [
    "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    5,
  ],
  [
    "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4",
    6,
  ],
  [
    "https://test-videos.co.uk/vids/jellyfish/mp4/h264/720/Jellyfish_720_10s_1MB.mp4",
    10,
  ],
  [
    "https://test-videos.co.uk/vids/sintel/mp4/h264/720/Sintel_720_10s_1MB.mp4",
    10,
  ],
  [
    "https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_2MB.mp4",
    10,
  ],
  ["https://media.w3.org/2010/05/sintel/trailer.mp4", 52],
  ["https://media.w3.org/2010/05/bunny/movie.mp4", 596],
  ["https://media.w3.org/2010/05/bunny/trailer.mp4", 33],
  ["https://media.w3.org/2010/05/video/movie_300.mp4", 300],
  ["https://download.samplelib.com/mp4/sample-5s.mp4", 6],
  ["https://download.samplelib.com/mp4/sample-10s.mp4", 10],
  ["https://download.samplelib.com/mp4/sample-15s.mp4", 16],
];

// [channel index, title, tags, media index, description]
const VIDEOS = [
  [
    1,
    "Golden Hour at the Salt Flats",
    ["travel", "cinematic", "nature"],
    0,
    "A slow walk across the flats as the light turns amber.",
  ],
  [
    1,
    "Ten Seconds of Jellyfish Calm",
    ["nature", "ocean", "relax"],
    2,
    "Drifting through the blue. Best watched full screen.",
  ],
  [
    2,
    "Sintel: The Trailer, Reframed",
    ["film", "animation", "fantasy"],
    5,
    "A fresh look at the open movie trailer, cut for the big screen.",
  ],
  [
    2,
    "Building a Dragon, Frame by Frame",
    ["animation", "behind-the-scenes", "film"],
    3,
    "How a short animated film comes together, from storyboard to render.",
  ],
  [
    3,
    "Big Buck Bunny, Chapter One",
    ["animation", "comedy", "film"],
    6,
    "The full open movie, a forest, a bunny and three troublemakers.",
  ],
  [
    3,
    "Morning Routine in 10 Seconds",
    ["lifestyle", "short", "vlog"],
    10,
    "The fastest morning routine on the internet.",
  ],
  [
    4,
    "Flower Time-lapse: Spring Bloom",
    ["nature", "timelapse", "relax"],
    0,
    "Five seconds, a thousand petals.",
  ],
  [
    4,
    "Friday Feeling",
    ["music", "lifestyle", "short"],
    1,
    "Weekend mood, set to a quiet loop.",
  ],
  [
    5,
    "Bunny Trailer Breakdown",
    ["film", "animation", "tutorial"],
    7,
    "A shot-by-shot look at how the trailer builds its rhythm.",
  ],
  [
    5,
    "Learn Color Grading in Ten Minutes",
    ["tutorial", "film", "editing"],
    8,
    "Contrast, curves and a simple look you can reuse on any clip.",
  ],
  [
    0,
    "Welcome to Kinora",
    ["kinora", "welcome", "short"],
    9,
    "A quick tour of the demo account.",
  ],
  [
    0,
    "My First Upload",
    ["vlog", "short", "kinora"],
    11,
    "Testing the player, the thumbnail and the comments.",
  ],
  [
    1,
    "Night Train Through the Mountains",
    ["travel", "cinematic", "music"],
    5,
    "Scored by a single piano line.",
  ],
  [
    2,
    "Studio Sessions: Lo-fi Beats",
    ["music", "lofi", "relax"],
    8,
    "Forty minutes of beats to focus to, trimmed for the demo.",
  ],
  [
    3,
    "Street Food Tour, Part 2",
    ["food", "travel", "vlog"],
    6,
    "Eleven stops, one very full stomach.",
  ],
  [
    3,
    "Tiny Kitchen, Big Flavour",
    ["food", "tutorial", "lifestyle"],
    11,
    "Dinner for two from a single pan.",
  ],
  [
    4,
    "Retro Game Night Highlights",
    ["gaming", "retro", "comedy"],
    4,
    "The best bits from last Friday's couch co-op.",
  ],
  [
    4,
    "Speedrun Warm-up Routine",
    ["gaming", "tutorial", "short"],
    10,
    "Ten seconds of finger stretches. Seriously.",
  ],
  [
    5,
    "From Sketch to Screen",
    ["animation", "tutorial", "behind-the-scenes"],
    3,
    "A short walkthrough of an illustrator's process.",
  ],
  [
    5,
    "A Walk Through the Jellyfish Gallery",
    ["ocean", "nature", "travel"],
    2,
    "A quiet afternoon at the aquarium.",
  ],
  [
    1,
    "Coastal Drive, No Talking",
    ["travel", "cinematic", "relax"],
    0,
    "Windows down, one continuous take.",
  ],
  [
    2,
    "How We Mix a Trailer Score",
    ["music", "film", "behind-the-scenes"],
    7,
    "Layering strings, low brass and a little silence.",
  ],
  [
    3,
    "Weekend Vlog: Market Day",
    ["vlog", "food", "lifestyle"],
    9,
    "Fresh bread, cheap plants and a lost umbrella.",
  ],
  [
    4,
    "Controller Cam: Final Round",
    ["gaming", "comedy", "short"],
    1,
    "The comeback nobody saw coming.",
  ],
];

const COMMENTS = [
  "This is beautiful, the colours are unreal.",
  "Needed this today. Thank you!",
  "Subscribed. Please make more like this.",
  "The pacing on this one is perfect.",
  "Who else watched this twice?",
  "Great edit, what did you cut it in?",
  "That ending was unexpected, loved it.",
  "Saving this to watch again later.",
  "Sound design is doing a lot of work here.",
  "Short, sweet and perfectly framed.",
  "Can you do a longer version?",
  "Instantly my favourite on the platform.",
];

// Small deterministic PRNG so every run produces the same data.
const rng = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

const thumb = (key) => `https://picsum.photos/seed/kinora-${key}/640/360`;
const avatar = (name) => `https://picsum.photos/seed/avatar-${name}/128/128`;

export async function seed({ reset = false } = {}) {
  if (env.isProd && process.env.SEED_ALLOW_PRODUCTION !== "1") {
    throw new Error("Refusing to seed with NODE_ENV=production");
  }

  if (reset) {
    await Promise.all([
      User.deleteMany({}),
      Video.deleteMany({}),
      Comment.deleteMany({}),
      Save.deleteMany({}),
      HistoryEntry.deleteMany({}),
    ]);
  }

  // Users: keyed by email; passwords are only set when a user is created.
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  await User.bulkWrite(
    USERS.map((u) => ({
      updateOne: {
        filter: { email: u.email },
        update: {
          $setOnInsert: { ...u, password: hash, img: avatar(u.name) },
        },
        upsert: true,
      },
    }))
  );
  const users = await User.find({ email: { $in: USERS.map((u) => u.email) } });
  const byEmail = new Map(users.map((u) => [u.email, u]));
  const ids = USERS.map((u) => String(byEmail.get(u.email)._id));

  // Videos: keyed by (owner, title); dates are set once, on first insert.
  const rand = rng(42);
  const now = Date.now();
  await Video.bulkWrite(
    VIDEOS.map(([owner, title, tags, media, description], i) => {
      const age = Math.floor(rand() * 60 * DAY) + 2 * 60 * 60 * 1000;
      const created = new Date(now - age);
      const views = Math.floor(200 + rand() ** 2.2 * 480000);
      const voters = ids.filter(() => rand() < 0.5);
      return {
        updateOne: {
          filter: { userId: ids[owner], title },
          update: {
            $setOnInsert: {
              userId: ids[owner],
              title,
              description,
              tags,
              imgUrl: thumb(i),
              videoUrl: MEDIA[media][0],
              duration: MEDIA[media][1],
              views,
              likes: voters.filter((id) => id !== ids[owner]),
              dislikes: [],
              createdAt: created,
              updatedAt: created,
            },
          },
          upsert: true,
        },
      };
    }),
    { timestamps: false }
  );
  const videos = await Video.find({ userId: { $in: ids } }).sort({
    createdAt: 1,
  });

  // Comments: keyed by (author, video, text).
  const crand = rng(7);
  const commentOps = [];
  for (const v of videos) {
    const n = 1 + Math.floor(crand() * 3);
    for (let k = 0; k < n; k++) {
      const author = ids[Math.floor(crand() * ids.length)];
      const desc = COMMENTS[Math.floor(crand() * COMMENTS.length)];
      const at = new Date(
        v.createdAt.getTime() + Math.floor(crand() * (now - v.createdAt))
      );
      commentOps.push({
        updateOne: {
          filter: { userId: author, videoId: String(v._id), desc },
          update: { $setOnInsert: { createdAt: at, updatedAt: at } },
          upsert: true,
        },
      });
    }
  }
  await Comment.bulkWrite(commentOps, { timestamps: false });

  // Replies (one level) and comment likes, keyed like the comments.
  const REPLIES = [
    "Agreed, that part got me too.",
    "Thanks for watching!",
    "Same here, watched it twice.",
    "Good point, I had not thought of that.",
    "Glad you liked it, more coming soon.",
  ];
  const tops = await Comment.find({
    userId: { $in: ids },
    videoId: { $in: videos.map((v) => String(v._id)) },
    parentId: null,
  }).sort({ createdAt: 1 });
  const replyOps = [];
  const likeOps = [];
  const rrand = rng(11);
  for (const c of tops) {
    if (rrand() < 0.45) {
      const others = ids.filter((id) => id !== c.userId);
      const n = 1 + Math.floor(rrand() * 2);
      for (let k = 0; k < n; k++) {
        const author = others[Math.floor(rrand() * others.length)];
        const desc = REPLIES[Math.floor(rrand() * REPLIES.length)];
        const at = new Date(c.createdAt.getTime() + (k + 1) * 3_600_000);
        replyOps.push({
          updateOne: {
            filter: { userId: author, parentId: String(c._id), desc },
            update: {
              $setOnInsert: {
                videoId: c.videoId,
                createdAt: at,
                updatedAt: at,
              },
            },
            upsert: true,
          },
        });
      }
    }
    const likers = ids.filter((id) => id !== c.userId && rrand() < 0.35);
    if (likers.length) {
      likeOps.push({
        updateOne: {
          filter: { _id: c._id },
          update: { $addToSet: { likes: { $each: likers } } },
        },
      });
    }
  }
  if (replyOps.length) await Comment.bulkWrite(replyOps, { timestamps: false });
  if (likeOps.length) await Comment.bulkWrite(likeOps, { timestamps: false });

  // Saved videos and watch history for the demo user (others' videos only).
  const demoId = ids[0];
  const others = videos.filter((v) => v.userId !== demoId);
  const saved = others.filter((_v, i) => i % 4 === 0).slice(0, 6);
  await Save.bulkWrite(
    saved.map((v, i) => ({
      updateOne: {
        filter: { userId: demoId, videoId: String(v._id) },
        update: {
          $setOnInsert: { createdAt: new Date(now - (i + 1) * DAY * 0.7) },
        },
        upsert: true,
      },
    }))
  );
  // Watch times spread over today, yesterday and earlier days.
  const watched = others.filter((_v, i) => i % 3 === 1).slice(0, 9);
  const offsets = [1, 3, 5, 26, 30, 50, 76, 100, 150].map((h) => h * 3_600_000);
  await HistoryEntry.bulkWrite(
    watched.map((v, i) => ({
      updateOne: {
        filter: { userId: demoId, videoId: String(v._id) },
        update: { $setOnInsert: { watchedAt: new Date(now - offsets[i]) } },
        upsert: true,
      },
    }))
  );

  // Subscriptions: user i follows the next few channels; counts are derived.
  const subs = ids.map((_id, i) =>
    [1, 2, 3].map((o) => ids[(i + o) % ids.length])
  );
  await User.bulkWrite(
    ids.map((id, i) => ({
      updateOne: {
        filter: { _id: id },
        update: { $addToSet: { subscribedUsers: { $each: subs[i] } } },
      },
    }))
  );
  const fresh = await User.find({ _id: { $in: ids } });
  await User.bulkWrite(
    ids.map((id) => ({
      updateOne: {
        filter: { _id: id },
        update: {
          $set: {
            subscribers: fresh.filter((u) => u.subscribedUsers.includes(id))
              .length,
          },
        },
      },
    }))
  );

  return {
    users: await User.countDocuments(),
    videos: await Video.countDocuments(),
    comments: await Comment.countDocuments(),
    replies: await Comment.countDocuments({ parentId: { $ne: null } }),
    saved: await Save.countDocuments(),
    history: await HistoryEntry.countDocuments(),
  };
}

// CLI entry (skipped when imported by tests).
if (process.argv[1]?.endsWith("seed.js")) {
  const reset = process.argv.includes("--reset");
  try {
    await mongoose.connect(env.MONGO, { serverSelectionTimeoutMS: 5000 });
    const dbName = mongoose.connection.name;
    if (reset)
      console.log(
        `Wiping users, videos, comments, saves and history in "${dbName}"`
      );
    const counts = await seed({ reset });
    console.log(`Seeded "${dbName}":`, counts);
    console.log(`Demo login: demo / ${DEMO_PASSWORD}`);
  } catch (err) {
    console.error("Seed failed:", err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
