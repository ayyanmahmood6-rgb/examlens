import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin, getEffectiveDailyAiCount } from "@/lib/auth";
import User from "@/models/User";
import Course from "@/models/Course";
import Paper from "@/models/Paper";
import Question from "@/models/Question";
import QuizAttempt from "@/models/QuizAttempt";

export async function GET() {
  try {
    const { errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    await connectDB();

    const [
      users,
      totalCourses,
      totalPapers,
      analyzedPapers,
      totalQuestions,
      totalQuizzes,
      flaggedFeedbackCount,
    ] = await Promise.all([
      User.find({}).select("role dailyAiCount lastAiReset").lean(),
      Course.countDocuments({}),
      Paper.countDocuments({}),
      Paper.countDocuments({ status: "analyzed" }),
      Question.countDocuments({}),
      QuizAttempt.countDocuments({ status: { $ne: "in_progress" } }),
      QuizAttempt.countDocuments({ userFeedback: "inaccurate" }),
    ]);

    const totalUsers = users.length;
    const totalStudents = users.filter((u) => u.role !== "admin").length;
    const totalAiCreditsToday = users.reduce(
      (sum, u) => sum + getEffectiveDailyAiCount(u),
      0
    );

    return NextResponse.json({
      kpis: {
        totalUsers,
        totalStudents,
        totalCourses,
        totalPapers,
        analyzedPapers,
        totalQuestions,
        totalQuizzes,
        totalAiCreditsToday,
        flaggedFeedbackCount,
      },
    });
  } catch (error) {
    console.error("[GET /api/admin/overview]", error?.message);
    return NextResponse.json(
      { error: "Unable to load admin platform overview." },
      { status: 500 }
    );
  }
}
