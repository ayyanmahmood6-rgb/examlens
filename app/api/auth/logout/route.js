import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";

export async function POST() {
  try {
    await clearSessionCookie();
    return NextResponse.json({ message: "Signed out successfully." });
  } catch (error) {
    console.error("[POST /api/auth/logout]", error?.message);
    return NextResponse.json(
      { error: "Unable to sign out." },
      { status: 500 }
    );
  }
}
