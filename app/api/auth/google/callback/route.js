import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import {
  signSessionToken,
  setSessionCookie,
  isAdminEmail,
  isSameUtcCalendarDay,
} from "@/lib/auth";

export async function GET(request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const oauthError = url.searchParams.get("error");

  const failRedirect = (codeKey) => {
    const loginUrl = new URL("/login", url.origin);
    loginUrl.searchParams.set("error", codeKey);
    return NextResponse.redirect(loginUrl);
  };

  if (oauthError) {
    return failRedirect("google_cancelled");
  }

  const clientId = (process.env.GOOGLE_CLIENT_ID || "").trim();
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || "").trim();
  if (!clientId || !clientSecret) {
    return failRedirect("google_not_configured");
  }

  const cookieStore = await cookies();
  const storedState = cookieStore.get("examlens_oauth_state")?.value;
  cookieStore.set("examlens_oauth_state", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  if (!code || !state || !storedState || state !== storedState) {
    return failRedirect("google_state_invalid");
  }

  try {
    const redirectUri = `${url.origin}/api/auth/google/callback`;

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return failRedirect("google_failed");
    }

    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;
    if (!accessToken) {
      return failRedirect("google_failed");
    }

    const profileRes = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );

    if (!profileRes.ok) {
      return failRedirect("google_failed");
    }

    const profile = await profileRes.json();
    const email = String(profile.email || "").trim().toLowerCase();
    const name = String(profile.name || email.split("@")[0] || "Student").trim();
    const image = String(profile.picture || "").trim();

    if (!email) {
      return failRedirect("google_failed");
    }

    await connectDB();
    let userDoc = await User.findOne({ email });

    if (!userDoc) {
      userDoc = await User.create({
        name,
        email,
        image,
        passwordHash: "",
        provider: "google",
        role: isAdminEmail(email) ? "admin" : "student",
        isActive: true,
        targetProgram: "BS Computer Science",
        dailyAiCount: 0,
        lastAiReset: new Date(),
      });
    } else {
      if (userDoc.isActive === false) {
        return failRedirect("account_suspended");
      }
      let dirty = false;
      if (image && !userDoc.image) {
        userDoc.image = image;
        dirty = true;
      }
      if (isAdminEmail(email) && userDoc.role !== "admin") {
        userDoc.role = "admin";
        dirty = true;
      }
      if (!isSameUtcCalendarDay(userDoc.lastAiReset, new Date())) {
        userDoc.dailyAiCount = 0;
        userDoc.lastAiReset = new Date();
        dirty = true;
      }
      if (dirty) {
        await userDoc.save();
      }
    }

    const token = await signSessionToken({
      userId: userDoc._id,
      email: userDoc.email,
      name: userDoc.name,
      role: userDoc.role,
    });
    await setSessionCookie(token);

    return NextResponse.redirect(new URL("/dashboard", url.origin));
  } catch (error) {
    console.error("[GET /api/auth/google/callback]", error?.message);
    return failRedirect("google_failed");
  }
}
