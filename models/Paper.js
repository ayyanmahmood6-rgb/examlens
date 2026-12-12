import mongoose from "mongoose";

const PaperSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Course",
    required: true,
    index: true,
  },
  fileName: {
    type: String,
    required: true,
    trim: true,
  },
  fileUrl: {
    type: String,
    required: true,
  },
  examYear: {
    type: String,
    default: "Unknown",
    trim: true,
  },
  status: {
    type: String,
    enum: ["processing", "analyzed", "failed"],
    default: "processing",
  },
  extractedCount: {
    type: Number,
    default: 0,
    min: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

PaperSchema.index({ userId: 1, courseId: 1, createdAt: -1 });

export default mongoose.models.Paper || mongoose.model("Paper", PaperSchema);
