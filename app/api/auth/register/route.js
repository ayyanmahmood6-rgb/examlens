import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import {
  hashPassword,
  signSessionToken,
  setSessionCookie,
  serializeUser,
  isAdminEmail,
} from "@/lib/auth";
import { registerSchema, formatZodError } from "@/lib/validators";

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const { name, email, password, targetProgram } = parsed.data;

    await connectDB();

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    const userDoc = await User.create({
      name,
      email,
      passwordHash,
      provider: "credentials",
      role: isAdminEmail(email) ? "admin" : "student",
      isActive: true,
      targetProgram,
      dailyAiCount: 0,
      lastAiReset: new Date(),
    });

    const token = await signSessionToken({
      userId: userDoc._id,
      email: userDoc.email,
      name: userDoc.name,
      role: userDoc.role,
    });
    await setSessionCookie(token);

    return NextResponse.json(
      { user: serializeUser(userDoc), message: "Account created successfully." },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/auth/register]", error?.message);
    return NextResponse.json(
      { error: "Unable to create account right now. Please try again." },
      { status: 500 }
    );
  }
}
