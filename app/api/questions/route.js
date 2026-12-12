import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import Question from "@/models/Question";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const courseId = (searchParams.get("courseId") || "").trim();
    const topic = (searchParams.get("topic") || "").trim();
    const search = (searchParams.get("search") || "").trim();
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, parseInt(searchParams.get("limit") || "10", 10) || 10)
    );

    const filter = { userId: user.id };

    if (courseId) {
      if (!mongoose.Types.ObjectId.isValid(courseId)) {
        return NextResponse.json({ error: "Invalid course ID." }, { status: 400 });
      }
      filter.courseId = courseId;
    }

    if (topic && topic !== "all") {
      filter.topic = topic;
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ text: regex }, { topic: regex }, { examYear: regex }];
    }

    await connectDB();

    const baseTopicFilter = { userId: user.id };
    if (filter.courseId) {
      baseTopicFilter.courseId = filter.courseId;
    }

    const [questions, total, distinctTopics] = await Promise.all([
      Question.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Question.countDocuments(filter),
      Question.distinct("topic", baseTopicFilter),
    ]);

    return NextResponse.json({
      questions: questions.map((q) => ({
        id: String(q._id),
        courseId: String(q.courseId),
        paperId: String(q.paperId),
        text: q.text,
        topic: q.topic,
        marks: q.marks,
        questionType: q.questionType,
        examYear: q.examYear,
        createdAt: q.createdAt,
      })),
      topics: distinctTopics.sort((a, b) => a.localeCompare(b)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error("[GET /api/questions]", error?.message);
    return NextResponse.json(
      { error: "Unable to fetch extracted questions." },
      { status: 500 }
    );
  }
}
