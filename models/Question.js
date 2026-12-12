import mongoose from "mongoose";

const QuestionSchema = new mongoose.Schema({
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
  paperId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Paper",
    required: true,
    index: true,
  },
  text: {
    type: String,
    required: true,
    trim: true,
  },
  topic: {
    type: String,
    required: true,
    trim: true,
    index: true,
  },
  marks: {
    type: Number,
    default: 5,
    min: 1,
  },
  questionType: {
    type: String,
    enum: ["MCQ", "Short", "Numerical", "Long"],
    default: "Short",
  },
  examYear: {
    type: String,
    default: "Unknown",
    trim: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

QuestionSchema.index({ userId: 1, courseId: 1, topic: 1 });

export default mongoose.models.Question || mongoose.model("Question", QuestionSchema);
