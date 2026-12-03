import mongoose from "mongoose";

const CommentSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    videoId: { type: String, required: true },
    // Set on replies (one level only): the id of the top-level comment.
    parentId: { type: String, default: null },
    desc: { type: String, required: true, trim: true, maxlength: 1000 },
    likes: { type: [String], default: [] },
    editedAt: { type: Date },
  },
  { timestamps: true }
);

// Top-level comments of a video, newest first.
CommentSchema.index({ videoId: 1, parentId: 1, createdAt: -1 });
// Replies of a comment, oldest first.
CommentSchema.index({ parentId: 1, createdAt: 1 });

export default mongoose.model("Comment", CommentSchema);
