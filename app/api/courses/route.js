import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import Course from "@/models/Course";
import Paper from "@/models/Paper";
import Question from "@/models/Question";
import { createCourseSchema, formatZodError } from "@/lib/validators";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    await connectDB();
    const userObjectId = new mongoose.Types.ObjectId(user.id);

    const [courses, paperCounts, questionStats] = await Promise.all([
      Course.find({ userId: user.id }).sort({ createdAt: -1 }).lean(),
      Paper.aggregate([
        { $match: { userId: userObjectId } },
        { $group: { _id: "$courseId", count: { $sum: 1 } } },
      ]),
      Question.aggregate([
        { $match: { userId: userObjectId } },
        {
          $group: {
            _id: { courseId: "$courseId", topic: "$topic" },
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
      ]),
    ]);

    const paperCountMap = new Map(
      paperCounts.map((item) => [String(item._id), item.count])
    );

    const courseQuestionCountMap = new Map();
    const courseTopTopicMap = new Map();

    for (const row of questionStats) {
      const cId = String(row._id.courseId);
      courseQuestionCountMap.set(cId, (courseQuestionCountMap.get(cId) || 0) + row.count);
      if (!courseTopTopicMap.has(cId)) {
        courseTopTopicMap.set(cId, { topic: row._id.topic, count: row.count });
      }
    }

    const enrichedCourses = courses.map((course) => {
      const id = String(course._id);
      const topTopicObj = courseTopTopicMap.get(id) || null;
      return {
        id,
        _id: id,
        code: course.code,
        title: course.title,
        semester: course.semester || "",
        createdAt: course.createdAt,
        paperCount: paperCountMap.get(id) || 0,
        questionCount: courseQuestionCountMap.get(id) || 0,
        topTopic: topTopicObj?.topic || null,
        topTopicCount: topTopicObj?.count || 0,
      };
    });

    return NextResponse.json({ courses: enrichedCourses });
  } catch (error) {
    console.error("[GET /api/courses]", error?.message);
    return NextResponse.json(
      { error: "Unable to load courses." },
      { status: 500 }
    );
  }
}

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

    const parsed = createCourseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    await connectDB();

    const course = await Course.create({
      userId: user.id,
      code: parsed.data.code.toUpperCase(),
      title: parsed.data.title,
      semester: parsed.data.semester || "",
    });

    return NextResponse.json(
      {
        course: {
          id: String(course._id),
          _id: String(course._id),
          code: course.code,
          title: course.title,
          semester: course.semester,
          createdAt: course.createdAt,
          paperCount: 0,
          questionCount: 0,
          topTopic: null,
          topTopicCount: 0,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/courses]", error?.message);
    return NextResponse.json(
      { error: "Unable to create course." },
      { status: 500 }
    );
  }
}
