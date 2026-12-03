import mongoose from "mongoose";

const VideoSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, required: true, maxlength: 5000 },
    imgUrl: { type: String, required: true },
    videoUrl: { type: String, required: true },
    // Storage keys of files uploaded through the API (absent for external URLs).
    imgKey: { type: String },
    videoKey: { type: String },
    // Length in seconds (optional; older videos have none).
    duration: { type: Number, min: 0 },
    views: { type: Number, default: 0, min: 0 },
    tags: { type: [String], default: [], index: true },
    likes: { type: [String], default: [] },
    dislikes: { type: [String], default: [] },
  },
  { timestamps: true }
);

// Channel pages and the subscriptions feed: a user's videos, newest first.
VideoSchema.index({ userId: 1, createdAt: -1 });
// Trending feed.
VideoSchema.index({ views: -1, createdAt: -1 });
VideoSchema.index({ createdAt: -1 });

export default mongoose.model("Video", VideoSchema);
