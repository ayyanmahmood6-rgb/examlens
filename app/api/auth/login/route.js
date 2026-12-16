import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import {
  verifyPassword,
  signSessionToken,
  setSessionCookie,
  serializeUser,
  isSameUtcCalendarDay,
} from "@/lib/auth";
import { loginSchema, formatZodError } from "@/lib/validators";

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const { email, password } = parsed.data;

    await connectDB();
    const userDoc = await User.findOne({ email });
    if (!userDoc) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (userDoc.isActive === false) {
      return NextResponse.json(
        { error: "This account has been suspended. Please contact support." },
        { status: 403 }
      );
    }

    if (!userDoc.passwordHash) {
      return NextResponse.json(
        { error: "This account uses Google Sign-In. Please click Continue with Google." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(password, userDoc.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (!isSameUtcCalendarDay(userDoc.lastAiReset, new Date())) {
      userDoc.dailyAiCount = 0;
      userDoc.lastAiReset = new Date();
      await userDoc.save();
    }

    const token = await signSessionToken({
      userId: userDoc._id,
      email: userDoc.email,
      name: userDoc.name,
    });
    await setSessionCookie(token);

    return NextResponse.json({
      user: serializeUser(userDoc),
      message: "Signed in successfully.",
    });
  } catch (error) {
    console.error("[POST /api/auth/login]", error?.message);
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
