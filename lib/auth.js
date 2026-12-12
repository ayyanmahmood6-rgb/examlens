import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/db";
import User from "@/models/User";

export const COOKIE_NAME = "examlens_session";
export const DAILY_AI_LIMIT = 15;
const BCRYPT_ROUNDS = 12;

function getSecretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET environment variable must be configured (at least 16 characters).");
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}

export async function signSessionToken(payload) {
  const secret = getSecretKey();
  return new SignJWT({
    userId: String(payload.userId),
    email: payload.email,
    name: payload.name,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
}

export async function verifySessionToken(token) {
  if (!token) return null;
  try {
    const secret = getSecretKey();
    const { payload } = await jwtVerify(token, secret);
    if (!payload?.userId) return null;
    return {
      userId: String(payload.userId),
      email: String(payload.email || ""),
      name: String(payload.name || ""),
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(token) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function isSameUtcCalendarDay(dateA, dateB = new Date()) {
  if (!dateA) return false;
  const a = new Date(dateA);
  const b = new Date(dateB);
  return (
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth() &&
    a.getUTCDate() === b.getUTCDate()
  );
}

export function getEffectiveDailyAiCount(user) {
  if (!user) return 0;
  if (!isSameUtcCalendarDay(user.lastAiReset, new Date())) {
    return 0;
  }
  return Number(user.dailyAiCount || 0);
}

export function serializeUser(userDoc) {
  if (!userDoc) return null;
  const dailyAiCount = getEffectiveDailyAiCount(userDoc);
  return {
    id: String(userDoc._id),
    name: userDoc.name,
    email: userDoc.email,
    targetProgram: userDoc.targetProgram || "BS Computer Science",
    dailyAiCount,
    dailyAiLimit: DAILY_AI_LIMIT,
    remainingAiCredits: Math.max(0, DAILY_AI_LIMIT - dailyAiCount),
    lastAiReset: userDoc.lastAiReset,
    createdAt: userDoc.createdAt,
  };
}

export async function getCurrentUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;

    const session = await verifySessionToken(token);
    if (!session?.userId) return null;

    await connectDB();
    const userDoc = await User.findById(session.userId).select("-passwordHash");
    if (!userDoc) return null;

    // Reset daily AI counter if lastAiReset is from a previous calendar day
    if (!isSameUtcCalendarDay(userDoc.lastAiReset, new Date())) {
      userDoc.dailyAiCount = 0;
      userDoc.lastAiReset = new Date();
      await userDoc.save();
    }

    return serializeUser(userDoc);
  } catch {
    return null;
  }
}

export async function consumeDailyAiCredit(userId) {
  await connectDB();
  const userDoc = await User.findById(userId);
  if (!userDoc) {
    return { allowed: false, status: 401, message: "Unauthorized user." };
  }

  const now = new Date();
  if (!isSameUtcCalendarDay(userDoc.lastAiReset, now)) {
    userDoc.dailyAiCount = 0;
    userDoc.lastAiReset = now;
  }

  if (userDoc.dailyAiCount >= DAILY_AI_LIMIT) {
    return {
      allowed: false,
      status: 429,
      used: userDoc.dailyAiCount,
      limit: DAILY_AI_LIMIT,
      remaining: 0,
      message: `Daily AI limit reached (${DAILY_AI_LIMIT}/${DAILY_AI_LIMIT} credits used today). Your credits reset automatically tomorrow.`,
    };
  }

  userDoc.dailyAiCount += 1;
  userDoc.lastAiReset = now;
  await userDoc.save();

  return {
    allowed: true,
    used: userDoc.dailyAiCount,
    limit: DAILY_AI_LIMIT,
    remaining: Math.max(0, DAILY_AI_LIMIT - userDoc.dailyAiCount),
  };
}
