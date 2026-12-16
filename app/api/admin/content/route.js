import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import Paper from "@/models/Paper";
import QuizAttempt from "@/models/QuizAttempt";
import User from "@/models/User";
import Course from "@/models/Course";

export async function GET() {
  try {
    const { errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    await connectDB();

    const [papers, feedbackAttempts, users, courses] = await Promise.all([
      Paper.find({}).sort({ createdAt: -1 }).limit(30).lean(),
      QuizAttempt.find({ userFeedback: { $in: ["inaccurate", "accurate"] } })
        .sort({ createdAt: -1 })
        .limit(30)
        .lean(),
      User.find({}).select("name email").lean(),
      Course.find({}).select("code title").lean(),
    ]);

    const userMap = new Map(
      users.map((u) => [String(u._id), { name: u.name, email: u.email }])
    );
    const courseMap = new Map(
      courses.map((c) => [String(c._id), { code: c.code, title: c.title }])
    );

    return NextResponse.json({
      papers: papers.map((p) => {
        const owner = userMap.get(String(p.userId));
        const course = courseMap.get(String(p.courseId));
        return {
          id: String(p._id),
          fileName: p.fileName,
          fileUrl: p.fileUrl,
          examYear: p.examYear,
          status: p.status,
          extractedCount: p.extractedCount,
          createdAt: p.createdAt,
          userName: owner?.name || "Unknown",
          userEmail: owner?.email || "",
          courseCode: course?.code || "N/A",
          courseTitle: course?.title || "Deleted Course",
        };
      }),
      feedbackFlags: feedbackAttempts.map((a) => {
        const owner = userMap.get(String(a.userId));
        const course = courseMap.get(String(a.courseId));
        return {
          id: String(a._id),
          userFeedback: a.userFeedback,
          focusMode: a.focusMode,
          scorePercentage: a.scorePercentage,
          totalScore: a.totalScore,
          maxTotalScore: a.maxTotalScore,
          createdAt: a.createdAt,
          userName: owner?.name || "Unknown",
          userEmail: owner?.email || "",
          courseCode: course?.code || "N/A",
          courseTitle: course?.title || "Deleted Course",
          questionCount: (a.questions || []).length,
        };
      }),
    });
  } catch (error) {
    console.error("[GET /api/admin/content]", error?.message);
    return NextResponse.json(
      { error: "Unable to load content monitoring data." },
      { status: 500 }
    );
  }
}
