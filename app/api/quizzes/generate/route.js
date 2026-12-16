import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getCurrentUser, consumeDailyAiCredit } from "@/lib/auth";
import { generatePracticeQuiz } from "@/lib/ai";
import { generateQuizSchema, formatZodError } from "@/lib/validators";
import Course from "@/models/Course";
import Question from "@/models/Question";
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

    const parsed = generateQuizSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const { courseId, focusMode } = parsed.data;
    const rawTopic = (parsed.data.topic || parsed.data.specificTopic || "").trim();
    const specificTopic =
      rawTopic.toLowerCase() === "all" || rawTopic.toLowerCase() === "all topics"
        ? ""
        : rawTopic;

    await connectDB();

    const course = await Course.findOne({ _id: courseId, userId: user.id }).lean();
    if (!course) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    const allQuestions = await Question.find({
      userId: user.id,
      courseId: course._id,
    })
      .sort({ createdAt: -1 })
      .lean();

    if (allQuestions.length === 0) {
      return NextResponse.json(
        {
          error:
            "Upload and analyze at least one past paper in this course before generating a practice quiz.",
        },
        { status: 400 }
      );
    }

    // Calculate topic frequency for high-yield focus
    const topicCountMap = new Map();
    for (const q of allQuestions) {
      topicCountMap.set(q.topic, (topicCountMap.get(q.topic) || 0) + 1);
    }
    const highYieldTopics = Array.from(topicCountMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([topic]) => topic);

    // Calculate historical weak topics (< 60% accuracy) from graded QuizAttempts
    const attempts = await QuizAttempt.find({
      userId: user.id,
      courseId: course._id,
      status: { $ne: "in_progress" },
    }).lean();

    const topicPerfMap = new Map();
    for (const attempt of attempts) {
      for (const item of attempt.questions || []) {
        const cur = topicPerfMap.get(item.topic) || { earned: 0, max: 0 };
        cur.earned += Number(item.score || 0);
        cur.max += Number(item.maxScore || 0);
        topicPerfMap.set(item.topic, cur);
      }
    }

    const weakTopics = [];
    for (const [topic, perf] of topicPerfMap.entries()) {
      if (perf.max > 0 && (perf.earned / perf.max) * 100 < 60) {
        weakTopics.push(topic);
      }
    }

    // Select up to 25 context questions matching the requested mode/topic
    let contextQuestions = [];
    if (specificTopic) {
      const lowerTarget = specificTopic.toLowerCase();
      const matching = allQuestions.filter(
        (q) =>
          q.topic.toLowerCase() === lowerTarget ||
          q.topic.toLowerCase().includes(lowerTarget)
      );
      contextQuestions =
        matching.length > 0 ? matching.slice(0, 25) : allQuestions.slice(0, 25);
    } else if (focusMode === "weak-topics" && weakTopics.length > 0) {
      const weakSet = new Set(weakTopics.map((t) => t.toLowerCase()));
      const weakMatches = allQuestions.filter((q) =>
        weakSet.has(q.topic.toLowerCase())
      );
      const remaining = allQuestions.filter(
        (q) => !weakSet.has(q.topic.toLowerCase())
      );
      contextQuestions = [...weakMatches, ...remaining].slice(0, 25);
    } else if (focusMode === "high-yield") {
      const highYieldSet = new Set(highYieldTopics.map((t) => t.toLowerCase()));
      const highMatches = allQuestions.filter((q) =>
        highYieldSet.has(q.topic.toLowerCase())
      );
      const remaining = allQuestions.filter(
        (q) => !highYieldSet.has(q.topic.toLowerCase())
      );
      contextQuestions = [...highMatches, ...remaining].slice(0, 25);
    } else {
      contextQuestions = allQuestions.slice(0, 25);
    }

    // Enforce per-user daily AI rate limit (15 operations/day)
    const quota = await consumeDailyAiCredit(user.id);
    if (!quota.allowed) {
      return NextResponse.json(
        { error: quota.message, aiQuota: quota },
        { status: quota.status || 429 }
      );
    }

    const generatedQuestions = await generatePracticeQuiz({
      courseCode: course.code,
      courseTitle: course.title,
      focusMode,
      specificTopic,
      sampleQuestions: contextQuestions,
      weakTopics,
      highYieldTopics,
    });

    const maxTotalScore = generatedQuestions.reduce(
      (sum, q) => sum + Number(q.maxScore || (q.type === "MCQ" ? 2 : 5)),
      0
    );

    // Save generated quiz in MongoDB so /dashboard/quizzes/[quizId] can load & grade it
    const savedQuiz = await QuizAttempt.create({
      userId: user.id,
      courseId: course._id,
      focusMode,
      specificTopic,
      status: "in_progress",
      questions: generatedQuestions.map((q) => ({
        questionText: q.questionText,
        topic: q.topic,
        type: q.type,
        options: q.options || [],
        correctAnswer: q.correctAnswer,
        userAnswer: "",
        isCorrect: false,
        score: 0,
        maxScore: q.maxScore,
        explanation: q.explanation || "",
      })),
      totalScore: 0,
      maxTotalScore,
      scorePercentage: 0,
      userFeedback: null,
    });

    const quizId = String(savedQuiz._id);

    return NextResponse.json(
      {
        quizId,
        quiz: {
          id: quizId,
          courseId: String(course._id),
          courseCode: course.code,
          courseTitle: course.title,
          focusMode,
          specificTopic: specificTopic || null,
          weakTopicsTargeted: focusMode === "weak-topics" ? weakTopics : [],
          questions: generatedQuestions,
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
    console.error("[POST /api/quizzes/generate]", error?.message);
    return NextResponse.json(
      { error: "Unable to generate practice quiz right now. Please try again." },
      { status: 500 }
    );
  }
}
