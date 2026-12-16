import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin, serializeUser } from "@/lib/auth";
import User from "@/models/User";
import Course from "@/models/Course";
import Paper from "@/models/Paper";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(request) {
  try {
    const { errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") || "").trim();

    const filter = {};
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ name: regex }, { email: regex }, { targetProgram: regex }];
    }

    await connectDB();

    const [users, courseCounts, paperCounts] = await Promise.all([
      User.find(filter).select("-passwordHash").sort({ createdAt: -1 }).limit(200).lean(),
      Course.aggregate([{ $group: { _id: "$userId", count: { $sum: 1 } } }]),
      Paper.aggregate([{ $group: { _id: "$userId", count: { $sum: 1 } } }]),
    ]);

    const courseMap = new Map(courseCounts.map((c) => [String(c._id), c.count]));
    const paperMap = new Map(paperCounts.map((p) => [String(p._id), p.count]));

    return NextResponse.json({
      users: users.map((u) => {
        const serialized = serializeUser(u);
        return {
          ...serialized,
          courseCount: courseMap.get(serialized.id) || 0,
          paperCount: paperMap.get(serialized.id) || 0,
        };
      }),
    });
  } catch (error) {
    console.error("[GET /api/admin/users]", error?.message);
    return NextResponse.json(
      { error: "Unable to load users list." },
      { status: 500 }
    );
  }
}
