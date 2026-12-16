import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true,
  },
  passwordHash: {
    type: String,
    default: "",
  },
  image: {
    type: String,
    default: "",
  },
  provider: {
    type: String,
    enum: ["credentials", "google"],
    default: "credentials",
  },
  role: {
    type: String,
    enum: ["student", "admin"],
    default: "student",
    index: true,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  targetProgram: {
    type: String,
    default: "BS Computer Science",
    trim: true,
    maxlength: 120,
  },
  dailyAiCount: {
    type: Number,
    default: 0,
    min: 0,
  },
  lastAiReset: {
    type: Date,
    default: Date.now,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.models.User || mongoose.model("User", UserSchema);
