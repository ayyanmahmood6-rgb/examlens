import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { requireAdmin, serializeUser } from "@/lib/auth";
import { adminUserActionSchema, formatZodError } from "@/lib/validators";
import User from "@/models/User";

export async function PATCH(request, context) {
  try {
    const { user: adminUser, errorResponse } = await requireAdmin();
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    const parsed = adminUserActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    await connectDB();
    const targetUser = await User.findById(id).select("-passwordHash");
    if (!targetUser) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const isSelf = String(targetUser._id) === adminUser.id;
    const { action } = parsed.data;

    if (action === "toggle_role") {
      if (isSelf) {
        return NextResponse.json(
          { error: "You cannot demote your own admin account." },
          { status: 400 }
        );
      }
      targetUser.role = targetUser.role === "admin" ? "student" : "admin";
    } else if (action === "reset_credits") {
      targetUser.dailyAiCount = 0;
      targetUser.lastAiReset = new Date();
    } else if (action === "toggle_active") {
      if (isSelf) {
        return NextResponse.json(
          { error: "You cannot suspend your own admin account." },
          { status: 400 }
        );
      }
      targetUser.isActive = targetUser.isActive === false ? true : false;
    }

    await targetUser.save();

    return NextResponse.json({
      user: serializeUser(targetUser),
      message: "User updated successfully.",
    });
  } catch (error) {
    console.error("[PATCH /api/admin/users/[id]]", error?.message);
    return NextResponse.json(
      { error: "Unable to update user account." },
      { status: 500 }
    );
  }
}
