"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  History,
  UserCircle,
  LogOut,
  Sparkles,
  X,
} from "lucide-react";
import ExamLensLogo from "@/components/ExamLensLogo";
import { useUser } from "@/components/UserContext";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/history", label: "History", icon: History, exact: false },
  { href: "/dashboard/profile", label: "Profile", icon: UserCircle, exact: false },
];

export default function Sidebar({ mobileOpen = false, onClose }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useUser();
  const [loggingOut, setLoggingOut] = useState(false);

  const used = user?.dailyAiCount ?? 0;
  const limit = user?.dailyAiLimit ?? 15;
  const percent = Math.min(100, Math.round((used / limit) * 100));

  const barColor =
    used >= limit
      ? "bg-[#F43F5E]"
      : percent >= 80
        ? "bg-[#F59E0B]"
        : "bg-[#4F46E5]";

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  function isActive(item) {
    if (item.exact) {
      return pathname === "/dashboard" || pathname.startsWith("/dashboard/courses");
    }
    return pathname.startsWith(item.href);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-[#E2E8F0]">
      {/* Header / Brand */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-[#E2E8F0]">
        <Link href="/dashboard" onClick={onClose}>
          <ExamLensLogo size="sm" showBadge />
        </Link>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#475569] hover:bg-[#F1F5F9] lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
                active
                  ? "bg-[#EEF2FF] text-[#4F46E5]"
                  : "text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active ? "text-[#4F46E5]" : "text-[#64748B]"
                }`}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom AI Quota & User Account */}
      <div className="border-t border-[#E2E8F0] p-4 space-y-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
              <Sparkles className="h-3.5 w-3.5 text-[#4F46E5]" />
              Daily AI Credits
            </span>
            <span className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
              {used} / {limit}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
            <div
              className={`h-full rounded-full transition-all duration-300 ${barColor}`}
              style={{ width: `${percent}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] text-[#475569] tabular-nums">
            {used} / {limit} AI Credits Used Today
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 px-1">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#0F172A]">
              {user?.name || "Student"}
            </p>
            <p className="truncate text-xs text-[#475569]">
              {user?.targetProgram || "BS Computer Science"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm font-semibold text-[#475569] transition-colors hover:border-[#F43F5E]/40 hover:bg-[#FFF1F2] hover:text-[#BE123C] disabled:opacity-60"
        >
          <LogOut className="h-4 w-4" />
          <span>{loggingOut ? "Signing out..." : "Logout"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-[1px]"
            onClick={onClose}
          />
          <div className="fixed inset-y-0 left-0 w-72 max-w-[85vw] shadow-xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
