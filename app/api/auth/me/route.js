import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }
    return NextResponse.json({ user });
  } catch (error) {
    console.error("[GET /api/auth/me]", error?.message);
    return NextResponse.json(
      { error: "Unable to verify session." },
      { status: 500 }
    );
  }
}
