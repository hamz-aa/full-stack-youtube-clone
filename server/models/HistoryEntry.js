import mongoose from "mongoose";

// One row per user and video: watching again only moves watchedAt forward.
const HistorySchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    videoId: { type: String, required: true },
    watchedAt: { type: Date, required: true, default: Date.now },
  },
  { versionKey: false }
);

HistorySchema.index({ userId: 1, videoId: 1 }, { unique: true });
HistorySchema.index({ userId: 1, watchedAt: -1 });
HistorySchema.index({ videoId: 1 });

export default mongoose.model("HistoryEntry", HistorySchema);
