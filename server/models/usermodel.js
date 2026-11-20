import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    // Firebase UID from the verified ID token.
    firebaseUid: {
      type: String,
      index: true,
      sparse: true,
    },
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      unique: true,
      required: true,
      lowercase: true,
      trim: true,
    },
    avatar: {
      type: String,
    },
    // Daily AI usage counters (see utils/quota.js).
    usage: {
      day: { type: String, default: "" },
      generations: { type: Number, default: 0 },
      updates: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;
