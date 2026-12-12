import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getCurrentUser, consumeDailyAiCredit } from "@/lib/auth";
import { gradeQuizAttempt } from "@/lib/ai";
import { submitQuizSchema, formatZodError } from "@/lib/validators";
import Course from "@/models/Course";
import QuizAttempt from "@/models/QuizAttempt";

export async function POST(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const parsed = submitQuizSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const { courseId, focusMode, questions, answers } = parsed.data;

    if (answers.length !== questions.length) {
      return NextResponse.json(
        { error: "Number of submitted answers must match the number of questions." },
        { status: 400 }
      );
    }

    await connectDB();

    const course = await Course.findOne({ _id: courseId, userId: user.id }).lean();
    if (!course) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    // Enforce per-user daily AI rate limit (15 operations/day)
    const quota = await consumeDailyAiCredit(user.id);
    if (!quota.allowed) {
      return NextResponse.json(
        { error: quota.message, aiQuota: quota },
        { status: quota.status || 429 }
      );
    }

    const graded = await gradeQuizAttempt({
      courseTitle: course.title,
      questions,
      answers,
    });

    const attempt = await QuizAttempt.create({
      userId: user.id,
      courseId: course._id,
      focusMode,
      questions: graded.questions,
      totalScore: graded.totalScore,
      maxTotalScore: graded.maxTotalScore,
      scorePercentage: graded.scorePercentage,
      userFeedback: null,
    });

    return NextResponse.json(
      {
        attempt: {
          id: String(attempt._id),
          courseId: String(attempt.courseId),
          courseCode: course.code,
          courseTitle: course.title,
          focusMode: attempt.focusMode,
          questions: attempt.questions,
          totalScore: attempt.totalScore,
          maxTotalScore: attempt.maxTotalScore,
          scorePercentage: attempt.scorePercentage,
          userFeedback: attempt.userFeedback,
          createdAt: attempt.createdAt,
        },
        aiQuota: {
          used: quota.used,
          limit: quota.limit,
          remaining: quota.remaining,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/quizzes/submit]", error?.message);
    return NextResponse.json(
      { error: "Unable to grade quiz submission right now. Please try again." },
      { status: 500 }
    );
  }
}
