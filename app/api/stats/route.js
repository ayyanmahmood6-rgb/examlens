import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import Course from "@/models/Course";
import Paper from "@/models/Paper";
import Question from "@/models/Question";
import QuizAttempt from "@/models/QuizAttempt";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    await connectDB();
    const userObjectId = new mongoose.Types.ObjectId(user.id);

    const [
      courses,
      totalPapers,
      analyzedPapers,
      totalQuestions,
      topicFrequencyRows,
      attempts,
    ] = await Promise.all([
      Course.find({ userId: user.id }).select("code title semester").lean(),
      Paper.countDocuments({ userId: user.id }),
      Paper.countDocuments({ userId: user.id, status: "analyzed" }),
      Question.countDocuments({ userId: user.id }),
      Question.aggregate([
        { $match: { userId: userObjectId } },
        {
          $group: {
            _id: "$topic",
            count: { $sum: 1 },
            totalMarks: { $sum: "$marks" },
          },
        },
        { $sort: { count: -1, totalMarks: -1 } },
        { $limit: 12 },
      ]),
      QuizAttempt.find({ userId: user.id, status: { $ne: "in_progress" } })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const courseMap = new Map(
      courses.map((c) => [String(c._id), { code: c.code, title: c.title }])
    );

    let earnedSum = 0;
    let maxSum = 0;
    const perCourseTopicMap = new Map();

    for (const attempt of attempts) {
      const cId = String(attempt.courseId);
      const courseInfo = courseMap.get(cId) || { code: "Course", title: "Unknown Course" };

      for (const q of attempt.questions || []) {
        const earned = Number(q.score || 0);
        const max = Number(q.maxScore || 0);
        earnedSum += earned;
        maxSum += max;

        const key = `${cId}::${q.topic}`;
        const existing = perCourseTopicMap.get(key) || {
          courseId: cId,
          courseCode: courseInfo.code,
          courseTitle: courseInfo.title,
          topic: q.topic,
          earned: 0,
          max: 0,
          questionsAttempted: 0,
        };
        existing.earned += earned;
        existing.max += max;
        existing.questionsAttempted += 1;
        perCourseTopicMap.set(key, existing);
      }
    }

    const overallAccuracy =
      maxSum > 0 ? Math.round((earnedSum / maxSum) * 100) : null;

    const topicAccuracies = Array.from(perCourseTopicMap.values())
      .filter((entry) => entry.max > 0)
      .map((entry) => ({
        courseId: entry.courseId,
        courseCode: entry.courseCode,
        courseTitle: entry.courseTitle,
        topic: entry.topic,
        accuracy: Math.round((entry.earned / entry.max) * 100),
        questionsAttempted: entry.questionsAttempted,
      }))
      .sort((a, b) => a.accuracy - b.accuracy);

    const weakTopics = topicAccuracies.filter((t) => t.accuracy < 60);

    const topicFrequencies = topicFrequencyRows.map((row) => ({
      topic: row._id,
      count: row.count,
      totalMarks: row.totalMarks,
      weightage:
        totalQuestions > 0 ? Math.round((row.count / totalQuestions) * 100) : 0,
    }));

    return NextResponse.json({
      kpis: {
        totalCourses: courses.length,
        totalPapers,
        analyzedPapers,
        totalQuestions,
        totalQuizzes: attempts.length,
        overallAccuracy,
      },
      topicFrequencies,
      topicAccuracies,
      weakTopics,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        targetProgram: user.targetProgram,
        dailyAiCount: user.dailyAiCount,
        dailyAiLimit: user.dailyAiLimit,
        remainingAiCredits: user.remainingAiCredits,
      },
    });
  } catch (error) {
    console.error("[GET /api/stats]", error?.message);
    return NextResponse.json(
      { error: "Unable to load dashboard statistics." },
      { status: 500 }
    );
  }
}
