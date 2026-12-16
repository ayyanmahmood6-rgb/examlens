"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  LayoutGrid,
  Users,
  FileWarning,
  ArrowLeft,
  LogOut,
  Menu,
  X,
} from "lucide-react";

const ADMIN_ANCHORS = [
  { href: "/admin#overview", label: "Platform Overview", icon: LayoutGrid },
  { href: "/admin#users", label: "User Management", icon: Users },
  { href: "/admin#monitoring", label: "Content & AI Quality", icon: FileWarning },
];

export default function AdminShell({ adminUser, children }) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  const sidebarBody = (
    <div className="flex h-full flex-col bg-[#0F172A] text-white border-r border-slate-800">
      <div className="flex h-16 items-center justify-between px-5 border-b border-slate-800">
        <Link
          href="/admin"
          onClick={() => setMobileOpen(false)}
          className="inline-flex items-center gap-2.5"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4F46E5] text-white">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-bold leading-tight text-white">
              ExamLens Admin
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
              Control Portal
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 lg:hidden"
          aria-label="Close admin menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-5">
        {ADMIN_ANCHORS.map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
            >
              <Icon className="h-4 w-4 text-indigo-400 shrink-0" />
              <span>{item.label}</span>
            </a>
          );
        })}

        <div className="pt-4 mt-4 border-t border-slate-800">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4 text-slate-400" />
            <span>Back to Student App</span>
          </Link>
        </div>
      </nav>

      <div className="border-t border-slate-800 p-4 space-y-3">
        <div className="rounded-xl bg-slate-800/70 p-3">
          <p className="truncate text-xs font-semibold text-white">
            {adminUser?.name}
          </p>
          <p className="truncate text-[11px] text-slate-400">
            {adminUser?.email}
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-rose-500/50 hover:bg-rose-950/50 hover:text-rose-200 disabled:opacity-60"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{loggingOut ? "Signing out..." : "Sign Out"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F1F5F9]">
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {sidebarBody}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl">
            {sidebarBody}
          </div>
        </div>
      )}

      <div className="lg:pl-64 flex min-h-screen flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open admin menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-base font-bold text-slate-900 sm:text-lg">
              ExamLens Administration Portal
            </h1>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3 py-1 text-xs font-semibold text-[#4F46E5] border border-[#C7D2FE]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Access
          </span>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
