import mongoose from "mongoose";

const CourseSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  code: {
    type: String,
    required: true,
    trim: true,
    maxlength: 30,
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 150,
  },
  semester: {
    type: String,
    default: "",
    trim: true,
    maxlength: 60,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

CourseSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.models.Course || mongoose.model("Course", CourseSchema);
