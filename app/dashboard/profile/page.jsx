"use client";

import React, { useEffect, useState } from "react";
import {
  UserCircle,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  BookOpen,
  FileText,
  HelpCircle,
  Target,
} from "lucide-react";
import { useUser } from "@/components/UserContext";
import LoadingSpinner from "@/components/LoadingSpinner";

export default function ProfilePage() {
  const { user, updateUserProfile } = useUser();

  const [name, setName] = useState(user?.name || "");
  const [targetProgram, setTargetProgram] = useState(
    user?.targetProgram || "BS Computer Science"
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setTargetProgram(user.targetProgram || "BS Computer Science");
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    async function loadStats() {
      try {
        const res = await fetch("/api/stats", { cache: "no-store" });
        if (res.ok && active) {
          const data = await res.json();
          setStats(data);
        }
      } finally {
        if (active) setStatsLoading(false);
      }
    }
    loadStats();
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, targetProgram }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to update profile.");
        setSaving(false);
        return;
      }

      if (data.user) {
        updateUserProfile(data.user);
      }
      setSuccess(data.message || "Profile updated successfully.");
    } catch {
      setError("Network error while updating profile.");
    } finally {
      setSaving(false);
    }
  }

  const used = user?.dailyAiCount ?? 0;
  const limit = user?.dailyAiLimit ?? 15;
  const pct = Math.min(100, Math.round((used / limit) * 100));
  const kpis = stats?.kpis;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-[#0F172A]">
          Student Profile &amp; Usage
        </h2>
        <p className="mt-1 text-sm text-[#475569]">
          Manage your academic profile and monitor your daily Gemini AI study credits.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Profile Form */}
        <section className="lg:col-span-7 rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-card">
          <div className="flex items-center gap-3 border-b border-[#E2E8F0] pb-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4F46E5]">
              <UserCircle className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#0F172A]">
                Account Details
              </h3>
              <p className="text-xs text-[#64748B]">{user?.email}</p>
            </div>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] p-3 text-xs text-[#BE123C]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-xs text-[#006C49]">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="profile-email"
                className="block text-sm font-semibold text-[#0F172A] mb-1.5"
              >
                Email Address
              </label>
              <input
                id="profile-email"
                type="email"
                value={user?.email || ""}
                disabled
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#64748B] cursor-not-allowed"
              />
            </div>

            <div>
              <label
                htmlFor="profile-name"
                className="block text-sm font-semibold text-[#0F172A] mb-1.5"
              >
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20"
              />
            </div>

            <div>
              <label
                htmlFor="profile-program"
                className="block text-sm font-semibold text-[#0F172A] mb-1.5"
              >
                Target Program / Degree
              </label>
              <input
                id="profile-program"
                type="text"
                required
                value={targetProgram}
                onChange={(e) => setTargetProgram(e.target.value)}
                placeholder="BS Computer Science"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4338CA] disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{saving ? "Saving..." : "Save Profile Changes"}</span>
              </button>
            </div>
          </form>
        </section>

        {/* Quota & Usage Stats */}
        <aside className="lg:col-span-5 space-y-5">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-card">
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
                <Sparkles className="h-4 w-4 text-[#4F46E5]" />
                Daily AI Quota
              </span>
              <span className="font-mono text-sm font-bold text-[#0F172A] tabular-nums">
                {used} / {limit}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  used >= limit
                    ? "bg-[#F43F5E]"
                    : pct >= 80
                      ? "bg-[#F59E0B]"
                      : "bg-[#4F46E5]"
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="mt-3 text-xs text-[#475569] leading-relaxed">
              Each past-paper analysis, quiz generation, or AI short-answer grading
              uses 1 credit. Your {limit} daily credits reset automatically at midnight
              UTC.
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-card">
            <h3 className="text-sm font-semibold text-[#0F172A] mb-4">
              Study Workspace Overview
            </h3>
            {statsLoading ? (
              <LoadingSpinner size="sm" label="Loading stats..." />
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                    <BookOpen className="h-3.5 w-3.5 text-[#4F46E5]" />
                    Courses
                  </div>
                  <p className="mt-1 text-xl font-bold text-[#0F172A] tabular-nums">
                    {kpis?.totalCourses ?? 0}
                  </p>
                </div>
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                    <FileText className="h-3.5 w-3.5 text-[#10B981]" />
                    Papers
                  </div>
                  <p className="mt-1 text-xl font-bold text-[#0F172A] tabular-nums">
                    {kpis?.totalPapers ?? 0}
                  </p>
                </div>
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                    <HelpCircle className="h-3.5 w-3.5 text-[#F59E0B]" />
                    Questions
                  </div>
                  <p className="mt-1 text-xl font-bold text-[#0F172A] tabular-nums">
                    {kpis?.totalQuestions ?? 0}
                  </p>
                </div>
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                    <Target className="h-3.5 w-3.5 text-[#4F46E5]" />
                    Accuracy
                  </div>
                  <p className="mt-1 text-xl font-bold text-[#0F172A] tabular-nums">
                    {kpis?.overallAccuracy !== null &&
                    kpis?.overallAccuracy !== undefined
                      ? `${kpis.overallAccuracy}%`
                      : "—"}
                  </p>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
