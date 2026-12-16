import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import Course from "@/models/Course";
import Paper from "@/models/Paper";
import Question from "@/models/Question";
import QuizAttempt from "@/models/QuizAttempt";
import { updateCourseSchema, formatZodError } from "@/lib/validators";

function isValidObjectId(id) {
  return typeof id === "string" && mongoose.Types.ObjectId.isValid(id);
}

export async function GET(_request, context) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = await context.params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    await connectDB();
    const course = await Course.findOne({ _id: id, userId: user.id }).lean();
    if (!course) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    const userObjectId = new mongoose.Types.ObjectId(user.id);
    const courseObjectId = new mongoose.Types.ObjectId(id);

    const [papers, topicFrequencies, attempts, totalQuestions] = await Promise.all([
      Paper.find({ userId: user.id, courseId: id }).sort({ createdAt: -1 }).lean(),
      Question.aggregate([
        { $match: { userId: userObjectId, courseId: courseObjectId } },
        {
          $group: {
            _id: "$topic",
            count: { $sum: 1 },
            totalMarks: { $sum: "$marks" },
          },
        },
        { $sort: { count: -1, totalMarks: -1 } },
      ]),
      QuizAttempt.find({
        userId: user.id,
        courseId: id,
        status: { $ne: "in_progress" },
      })
        .sort({ createdAt: -1 })
        .lean(),
      Question.countDocuments({ userId: user.id, courseId: id }),
    ]);

    // Compute per-topic quiz accuracy for this course
    const topicScoreMap = new Map();
    for (const attempt of attempts) {
      for (const q of attempt.questions || []) {
        const current = topicScoreMap.get(q.topic) || { earned: 0, max: 0, count: 0 };
        current.earned += Number(q.score || 0);
        current.max += Number(q.maxScore || 0);
        current.count += 1;
        topicScoreMap.set(q.topic, current);
      }
    }

    const topics = topicFrequencies.map((item) => {
      const perf = topicScoreMap.get(item._id);
      const accuracy =
        perf && perf.max > 0 ? Math.round((perf.earned / perf.max) * 100) : null;
      const weightage =
        totalQuestions > 0 ? Math.round((item.count / totalQuestions) * 100) : 0;
      return {
        topic: item._id,
        count: item.count,
        totalMarks: item.totalMarks,
        weightage,
        accuracy,
      };
    });

    const weakTopics = [];
    for (const [topic, perf] of topicScoreMap.entries()) {
      if (perf.max > 0) {
        const accuracy = Math.round((perf.earned / perf.max) * 100);
        if (accuracy < 60) {
          weakTopics.push({ topic, accuracy, questionsAttempted: perf.count });
        }
      }
    }
    weakTopics.sort((a, b) => a.accuracy - b.accuracy);

    const avgAccuracy =
      attempts.length > 0
        ? Math.round(
            attempts.reduce((sum, a) => sum + Number(a.scorePercentage || 0), 0) /
              attempts.length
          )
        : null;

    return NextResponse.json({
      course: {
        id: String(course._id),
        _id: String(course._id),
        code: course.code,
        title: course.title,
        semester: course.semester || "",
        createdAt: course.createdAt,
      },
      summary: {
        paperCount: papers.length,
        questionCount: totalQuestions,
        quizCount: attempts.length,
        averageAccuracy: avgAccuracy,
      },
      papers: papers.map((p) => ({
        id: String(p._id),
        fileName: p.fileName,
        fileUrl: p.fileUrl,
        examYear: p.examYear,
        status: p.status,
        extractedCount: p.extractedCount,
        createdAt: p.createdAt,
      })),
      topics,
      weakTopics,
    });
  } catch (error) {
    console.error("[GET /api/courses/[id]]", error?.message);
    return NextResponse.json(
      { error: "Unable to load course details." },
      { status: 500 }
    );
  }
}

export async function PATCH(request, context) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = await context.params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const parsed = updateCourseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const updateData = {};
    if (parsed.data.code !== undefined) updateData.code = parsed.data.code.toUpperCase();
    if (parsed.data.title !== undefined) updateData.title = parsed.data.title;
    if (parsed.data.semester !== undefined) updateData.semester = parsed.data.semester;

    await connectDB();
    const updated = await Course.findOneAndUpdate(
      { _id: id, userId: user.id },
      { $set: updateData },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    return NextResponse.json({
      course: {
        id: String(updated._id),
        _id: String(updated._id),
        code: updated.code,
        title: updated.title,
        semester: updated.semester || "",
        createdAt: updated.createdAt,
      },
    });
  } catch (error) {
    console.error("[PATCH /api/courses/[id]]", error?.message);
    return NextResponse.json(
      { error: "Unable to update course." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, context) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = await context.params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    await connectDB();
    const deletedCourse = await Course.findOneAndDelete({
      _id: id,
      userId: user.id,
    });

    if (!deletedCourse) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    // Cascade delete all dependent user records for this course
    await Promise.all([
      Paper.deleteMany({ userId: user.id, courseId: id }),
      Question.deleteMany({ userId: user.id, courseId: id }),
      QuizAttempt.deleteMany({ userId: user.id, courseId: id }),
    ]);

    return NextResponse.json({
      message: "Course and all associated papers, questions, and quiz attempts deleted.",
    });
  } catch (error) {
    console.error("[DELETE /api/courses/[id]]", error?.message);
    return NextResponse.json(
      { error: "Unable to delete course." },
      { status: 500 }
    );
  }
}
