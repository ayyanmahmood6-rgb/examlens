"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Sparkles } from "lucide-react";
import ExamLensLogo from "@/components/ExamLensLogo";
import { useUser } from "@/components/UserContext";

function getPageTitle(pathname) {
  if (pathname === "/dashboard") return "Study Dashboard";
  if (pathname.includes("/quiz")) return "Interactive Practice Quiz";
  if (pathname.startsWith("/dashboard/courses/")) return "Course Analytics & Papers";
  if (pathname.startsWith("/dashboard/history")) return "Activity History";
  if (pathname.startsWith("/dashboard/profile")) return "Student Profile";
  return "ExamLens";
}

export default function Navbar({ onOpenMenu }) {
  const pathname = usePathname();
  const { user } = useUser();
  const title = getPageTitle(pathname);

  const used = user?.dailyAiCount ?? 0;
  const limit = user?.dailyAiLimit ?? 15;

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#E2E8F0] bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMenu}
          className="inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] p-2 text-[#475569] hover:bg-[#F8FAFC] lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="lg:hidden">
          <Link href="/dashboard">
            <ExamLensLogo size="sm" />
          </Link>
        </div>

        <h1 className="hidden truncate text-lg font-semibold text-[#0F172A] lg:block">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-3">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E2DFFF] bg-[#EEF2FF] px-3 py-1 text-xs font-semibold text-[#4F46E5] tabular-nums">
          <Sparkles className="h-3.5 w-3.5" />
          <span>
            {used}/{limit} AI
          </span>
        </div>

        <Link
          href="/dashboard/profile"
          className="hidden sm:inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#CBD5E1]"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#4F46E5] text-[10px] font-bold text-white">
            {(user?.name || "S").charAt(0).toUpperCase()}
          </span>
          <span className="max-w-[120px] truncate">{user?.name || "Student"}</span>
        </Link>
      </div>
    </header>
  );
}
