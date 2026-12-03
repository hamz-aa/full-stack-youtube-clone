import mongoose from "mongoose";

const VideoSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, required: true, maxlength: 5000 },
    imgUrl: { type: String, required: true },
    videoUrl: { type: String, required: true },
    // Length in seconds (optional; older videos have none).
    duration: { type: Number, min: 0 },
    views: { type: Number, default: 0, min: 0 },
    tags: { type: [String], default: [], index: true },
    likes: { type: [String], default: [] },
    dislikes: { type: [String], default: [] },
  },
  { timestamps: true }
);

VideoSchema.index({ views: -1 });
VideoSchema.index({ createdAt: -1 });

export default mongoose.model("Video", VideoSchema);
