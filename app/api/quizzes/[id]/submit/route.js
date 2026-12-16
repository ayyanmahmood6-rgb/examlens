import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { getCurrentUser, consumeDailyAiCredit } from "@/lib/auth";
import { gradeQuizAttempt } from "@/lib/ai";
import { submitSavedQuizSchema, formatZodError } from "@/lib/validators";
import Course from "@/models/Course";
import QuizAttempt from "@/models/QuizAttempt";

export async function POST(request, context) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = await context.params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const parsed = submitSavedQuizSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    await connectDB();
    const attempt = await QuizAttempt.findOne({ _id: id, userId: user.id });
    if (!attempt) {
      return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
    }

    if (attempt.status === "graded") {
      return NextResponse.json(
        { error: "This quiz has already been graded." },
        { status: 400 }
      );
    }

    const { answers } = parsed.data;
    if (answers.length !== attempt.questions.length) {
      return NextResponse.json(
        { error: "Number of submitted answers must match the number of questions." },
        { status: 400 }
      );
    }

    const course = await Course.findOne({
      _id: attempt.courseId,
      userId: user.id,
    }).lean();

    const quota = await consumeDailyAiCredit(user.id);
    if (!quota.allowed) {
      return NextResponse.json(
        { error: quota.message, aiQuota: quota },
        { status: quota.status || 429 }
      );
    }

    const graded = await gradeQuizAttempt({
      courseTitle: course?.title || "University Course",
      questions: attempt.questions.map((q) => ({
        questionText: q.questionText,
        topic: q.topic,
        type: q.type,
        options: q.options || [],
        correctAnswer: q.correctAnswer,
        maxScore: q.maxScore,
        explanation: q.explanation || "",
      })),
      answers,
    });

    attempt.questions = graded.questions;
    attempt.totalScore = graded.totalScore;
    attempt.maxTotalScore = graded.maxTotalScore;
    attempt.scorePercentage = graded.scorePercentage;
    attempt.status = "graded";
    await attempt.save();

    return NextResponse.json({
      attempt: {
        id: String(attempt._id),
        courseId: String(attempt.courseId),
        courseCode: course?.code || "Course",
        courseTitle: course?.title || "Practice Quiz",
        focusMode: attempt.focusMode,
        specificTopic: attempt.specificTopic || "",
        status: "graded",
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
    });
  } catch (error) {
    console.error("[POST /api/quizzes/[id]/submit]", error?.message);
    return NextResponse.json(
      { error: "Unable to grade quiz submission right now. Please try again." },
      { status: 500 }
    );
  }
}
