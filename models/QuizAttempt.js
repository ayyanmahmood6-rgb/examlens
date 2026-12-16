import mongoose from "mongoose";

const QuizQuestionItemSchema = new mongoose.Schema(
  {
    questionText: { type: String, required: true },
    topic: { type: String, required: true },
    type: { type: String, required: true },
    options: { type: [String], default: [] },
    correctAnswer: { type: String, required: true },
    userAnswer: { type: String, default: "" },
    isCorrect: { type: Boolean, default: false },
    score: { type: Number, default: 0 },
    maxScore: { type: Number, default: 1 },
    explanation: { type: String, default: "" },
  },
  { _id: false }
);

const QuizAttemptSchema = new mongoose.Schema({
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
  focusMode: {
    type: String,
    enum: ["high-yield", "weak-topics", "general"],
    default: "general",
  },
  specificTopic: {
    type: String,
    default: "",
    trim: true,
  },
  status: {
    type: String,
    enum: ["in_progress", "graded"],
    default: "graded",
    index: true,
  },
  questions: {
    type: [QuizQuestionItemSchema],
    default: [],
  },
  totalScore: {
    type: Number,
    required: true,
    default: 0,
  },
  maxTotalScore: {
    type: Number,
    required: true,
    default: 0,
  },
  scorePercentage: {
    type: Number,
    required: true,
    default: 0,
  },
  userFeedback: {
    type: String,
    enum: ["accurate", "inaccurate", null],
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

QuizAttemptSchema.index({ userId: 1, createdAt: -1 });
QuizAttemptSchema.index({ userId: 1, courseId: 1, createdAt: -1 });

export default mongoose.models.QuizAttempt || mongoose.model("QuizAttempt", QuizAttemptSchema);
