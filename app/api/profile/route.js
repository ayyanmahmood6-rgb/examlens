import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getCurrentUser, serializeUser } from "@/lib/auth";
import User from "@/models/User";
import { updateProfileSchema, formatZodError } from "@/lib/validators";

export async function PATCH(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    await connectDB();
    const updated = await User.findByIdAndUpdate(
      user.id,
      {
        $set: {
          name: parsed.data.name,
          targetProgram: parsed.data.targetProgram,
        },
      },
      { new: true }
    ).select("-passwordHash");

    if (!updated) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    return NextResponse.json({
      user: serializeUser(updated),
      message: "Profile updated successfully.",
    });
  } catch (error) {
    console.error("[PATCH /api/profile]", error?.message);
    return NextResponse.json(
      { error: "Unable to update profile." },
      { status: 500 }
    );
  }
}
