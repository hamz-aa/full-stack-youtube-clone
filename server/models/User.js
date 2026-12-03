import mongoose from "mongoose";

// Case-insensitive comparison for usernames.
export const NAME_COLLATION = { locale: "en", strength: 2 };

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      unique: true,
    },
    password: { type: String, select: false },
    img: { type: String },
    // Storage key of an uploaded avatar (lets the old file be removed).
    imgKey: { type: String },
    about: { type: String, trim: true, maxlength: 500, default: "" },
    subscribers: { type: Number, default: 0, min: 0 },
    subscribedUsers: { type: [String], default: [] },
    fromGoogle: { type: Boolean, default: false },
    // Bumped on logout to invalidate every refresh token of the user.
    tokenVersion: { type: Number, default: 0, select: false },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.password;
        delete ret.tokenVersion;
        delete ret.imgKey;
        delete ret.__v;
        return ret;
      },
    },
  }
);

UserSchema.index({ name: 1 }, { unique: true, collation: NAME_COLLATION });

// Fields anyone may see about a user.
export const PUBLIC_FIELDS = "name img about subscribers createdAt";

export default mongoose.model("User", UserSchema);
