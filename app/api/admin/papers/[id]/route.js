import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import Paper from "@/models/Paper";
import Question from "@/models/Question";

export async function DELETE(_request, context) {
  try {
    const { errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Paper not found." }, { status: 404 });
    }

    await connectDB();
    const deleted = await Paper.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ error: "Paper not found." }, { status: 404 });
    }

    await Question.deleteMany({ paperId: id });

    return NextResponse.json({
      message: "Uploaded paper and its extracted questions have been deleted.",
    });
  } catch (error) {
    console.error("[DELETE /api/admin/papers/[id]]", error?.message);
    return NextResponse.json(
      { error: "Unable to delete uploaded paper." },
      { status: 500 }
    );
  }
}
