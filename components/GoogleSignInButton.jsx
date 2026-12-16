"use client";

import React from "react";

export function getGoogleAuthErrorMessage(code) {
  switch (code) {
    case "google_not_configured":
      return "Google Sign-In is not configured yet. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in your environment variables, or continue with email and password.";
    case "google_cancelled":
      return "Google Sign-In was cancelled. You can try again or use email and password.";
    case "google_state_invalid":
      return "Your Google Sign-In session expired. Please try again.";
    case "account_suspended":
      return "This account has been suspended by an administrator.";
    case "google_failed":
      return "Unable to complete Google Sign-In right now. Please try again.";
    default:
      return "";
  }
}

export default function GoogleSignInButton({ from = "login" }) {
  return (
    <a
      href={`/api/auth/google?from=${from === "register" ? "register" : "login"}`}
      className="flex w-full items-center justify-center gap-3 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] shadow-sm transition-colors hover:bg-[#F8FAFC] hover:border-[#94A3B8]"
    >
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
        />
        <path
          fill="#34A853"
          d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
        />
        <path
          fill="#FBBC05"
          d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
        />
        <path
          fill="#EA4335"
          d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
        />
      </svg>
      <span>Continue with Google</span>
    </a>
  );
}
