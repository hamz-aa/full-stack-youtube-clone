import mongoose from "mongoose";

// A video saved to a user's library.
const SaveSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    videoId: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

SaveSchema.index({ userId: 1, videoId: 1 }, { unique: true });
// A user's library, newest first.
SaveSchema.index({ userId: 1, createdAt: -1 });
// Cleanup when a video is deleted.
SaveSchema.index({ videoId: 1 });

export default mongoose.model("Save", SaveSchema);
