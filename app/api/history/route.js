import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import Paper from "@/models/Paper";
import QuizAttempt from "@/models/QuizAttempt";
import Course from "@/models/Course";

export async function GET(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(
      30,
      Math.max(1, parseInt(searchParams.get("limit") || "10", 10) || 10)
    );

    await connectDB();

    const [courses, papers, totalPapers, attempts, totalAttempts] = await Promise.all([
      Course.find({ userId: user.id }).select("code title").lean(),
      Paper.find({ userId: user.id })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Paper.countDocuments({ userId: user.id }),
      QuizAttempt.find({ userId: user.id, status: { $ne: "in_progress" } })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      QuizAttempt.countDocuments({ userId: user.id, status: { $ne: "in_progress" } }),
    ]);

    const courseMap = new Map(
      courses.map((c) => [String(c._id), { code: c.code, title: c.title }])
    );

    return NextResponse.json({
      papers: papers.map((p) => {
        const course = courseMap.get(String(p.courseId));
        return {
          id: String(p._id),
          courseId: String(p.courseId),
          courseCode: course?.code || "Course",
          courseTitle: course?.title || "Deleted Course",
          fileName: p.fileName,
          fileUrl: p.fileUrl,
          examYear: p.examYear,
          status: p.status,
          extractedCount: p.extractedCount,
          createdAt: p.createdAt,
        };
      }),
      papersPagination: {
        page,
        limit,
        total: totalPapers,
        totalPages: Math.max(1, Math.ceil(totalPapers / limit)),
      },
      attempts: attempts.map((a) => {
        const course = courseMap.get(String(a.courseId));
        return {
          id: String(a._id),
          courseId: String(a.courseId),
          courseCode: course?.code || "Course",
          courseTitle: course?.title || "Deleted Course",
          focusMode: a.focusMode,
          totalScore: a.totalScore,
          maxTotalScore: a.maxTotalScore,
          scorePercentage: a.scorePercentage,
          userFeedback: a.userFeedback,
          questions: a.questions || [],
          createdAt: a.createdAt,
        };
      }),
      attemptsPagination: {
        page,
        limit,
        total: totalAttempts,
        totalPages: Math.max(1, Math.ceil(totalAttempts / limit)),
      },
    });
  } catch (error) {
    console.error("[GET /api/history]", error?.message);
    return NextResponse.json(
      { error: "Unable to load activity history." },
      { status: 500 }
    );
  }
}
