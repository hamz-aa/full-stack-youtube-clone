import mongoose from "mongoose";

const CommentSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    videoId: { type: String, required: true },
    desc: { type: String, required: true, trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

// Comments of a video, newest first (the only way they are listed).
CommentSchema.index({ videoId: 1, createdAt: -1 });

export default mongoose.model("Comment", CommentSchema);
