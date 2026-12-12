import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import QuizAttempt from "@/models/QuizAttempt";
import { quizFeedbackSchema, formatZodError } from "@/lib/validators";

export async function PATCH(request, context) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = await context.params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Quiz attempt not found." }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const parsed = quizFeedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    await connectDB();

    const updated = await QuizAttempt.findOneAndUpdate(
      { _id: id, userId: user.id },
      { $set: { userFeedback: parsed.data.feedback } },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Quiz attempt not found." }, { status: 404 });
    }

    return NextResponse.json({
      id: String(updated._id),
      userFeedback: updated.userFeedback,
      message: "Thank you for your feedback on AI grading accuracy.",
    });
  } catch (error) {
    console.error("[PATCH /api/quizzes/[id]/feedback]", error?.message);
    return NextResponse.json(
      { error: "Unable to save feedback." },
      { status: 500 }
    );
  }
}
