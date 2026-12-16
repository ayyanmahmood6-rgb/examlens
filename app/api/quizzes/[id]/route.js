import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import QuizAttempt from "@/models/QuizAttempt";
import Course from "@/models/Course";

export async function GET(_request, context) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = await context.params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
    }

    await connectDB();
    const attempt = await QuizAttempt.findOne({
      _id: id,
      userId: user.id,
    }).lean();

    if (!attempt) {
      return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
    }

    const course = await Course.findOne({
      _id: attempt.courseId,
      userId: user.id,
    })
      .select("code title")
      .lean();

    const isGraded = attempt.status !== "in_progress";

    return NextResponse.json({
      quiz: {
        id: String(attempt._id),
        courseId: String(attempt.courseId),
        courseCode: course?.code || "Course",
        courseTitle: course?.title || "Practice Quiz",
        focusMode: attempt.focusMode,
        specificTopic: attempt.specificTopic || "",
        status: isGraded ? "graded" : "in_progress",
        totalScore: attempt.totalScore,
        maxTotalScore: attempt.maxTotalScore,
        scorePercentage: attempt.scorePercentage,
        userFeedback: attempt.userFeedback,
        createdAt: attempt.createdAt,
        questions: (attempt.questions || []).map((q) =>
          isGraded
            ? q
            : {
                questionText: q.questionText,
                topic: q.topic,
                type: q.type,
                options: q.options || [],
                maxScore: q.maxScore,
              }
        ),
      },
    });
  } catch (error) {
    console.error("[GET /api/quizzes/[id]]", error?.message);
    return NextResponse.json(
      { error: "Unable to load practice quiz." },
      { status: 500 }
    );
  }
}
