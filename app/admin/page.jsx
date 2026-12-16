"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Users,
  BookOpen,
  FileText,
  ClipboardCheck,
  Sparkles,
  Search,
  RefreshCw,
  Shield,
  Ban,
  CheckCircle2,
  Trash2,
  ExternalLink,
  AlertCircle,
  Flag,
  Loader2,
} from "lucide-react";
import LoadingSpinner from "@/components/LoadingSpinner";

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function AdminDashboardPage() {
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [content, setContent] = useState({ papers: [], feedbackFlags: [] });
  const [searchInput, setSearchInput] = useState("");
  const [activeSearch, setActiveSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionBusyId, setActionBusyId] = useState("");
  const [toast, setToast] = useState("");

  const loadAll = useCallback(async () => {
    setError("");
    try {
      const userUrl = activeSearch
        ? `/api/admin/users?search=${encodeURIComponent(activeSearch)}`
        : "/api/admin/users";

      const [ovRes, uRes, cRes] = await Promise.all([
        fetch("/api/admin/overview", { cache: "no-store" }),
        fetch(userUrl, { cache: "no-store" }),
        fetch("/api/admin/content", { cache: "no-store" }),
      ]);

      if (!ovRes.ok || !uRes.ok || !cRes.ok) {
        throw new Error("Failed to load admin portal metrics.");
      }

      const [ovData, uData, cData] = await Promise.all([
        ovRes.json(),
        uRes.json(),
        cRes.json(),
      ]);

      setOverview(ovData.kpis);
      setUsers(uData.users || []);
      setContent({
        papers: cData.papers || [],
        feedbackFlags: cData.feedbackFlags || [],
      });
    } catch (err) {
      setError(err.message || "Unable to load admin data.");
    } finally {
      setLoading(false);
    }
  }, [activeSearch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleUserAction(userId, action) {
    setActionBusyId(`${userId}:${action}`);
    setError("");
    setToast("");
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not update user.");
        return;
      }
      setToast(data.message || "User account updated.");
      await loadAll();
    } catch {
      setError("Network error while updating user.");
    } finally {
      setActionBusyId("");
    }
  }

  async function handleDeletePaper(paperId, fileName) {
    const confirmed = window.confirm(
      `Delete uploaded paper "${fileName}" and all its extracted questions?`
    );
    if (!confirmed) return;

    setActionBusyId(`paper:${paperId}`);
    setError("");
    setToast("");
    try {
      const res = await fetch(`/api/admin/papers/${paperId}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Unable to delete paper.");
        return;
      }
      setToast(data.message || "Paper deleted.");
      await loadAll();
    } catch {
      setError("Network error while deleting paper.");
    } finally {
      setActionBusyId("");
    }
  }

  if (loading) {
    return <LoadingSpinner fullScreen label="Loading Admin Portal..." />;
  }

  const kpis = overview || {
    totalStudents: 0,
    totalUsers: 0,
    totalCourses: 0,
    analyzedPapers: 0,
    totalPapers: 0,
    totalQuizzes: 0,
    totalAiCreditsToday: 0,
    flaggedFeedbackCount: 0,
  };

  return (
    <div className="space-y-8">
      {/* Status banners */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#FECDD3] bg-[#FFF1F2] p-4 text-sm text-[#BE123C]">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadAll}
            className="rounded-lg bg-white px-3 py-1 text-xs font-semibold border border-[#FECDD3]"
          >
            Retry
          </button>
        </div>
      )}

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-3.5 text-sm text-[#006C49]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* 1. Platform Overview KPI Cards */}
      <section id="overview" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-[#0F172A]">Platform Overview</h2>
            <p className="text-xs text-[#475569]">
              Live platform-wide adoption, AI credit consumption, and content volume.
            </p>
          </div>
          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#475569]">
                Registered Students
              </span>
              <Users className="h-4 w-4 text-[#4F46E5]" />
            </div>
            <p className="mt-2.5 text-3xl font-bold text-[#0F172A] tabular-nums">
              {kpis.totalStudents}
            </p>
            <p className="mt-1 text-xs text-[#64748B] tabular-nums">
              {kpis.totalUsers} total accounts
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#475569]">
                Total Courses
              </span>
              <BookOpen className="h-4 w-4 text-[#4F46E5]" />
            </div>
            <p className="mt-2.5 text-3xl font-bold text-[#0F172A] tabular-nums">
              {kpis.totalCourses}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">Created across all users</p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#475569]">
                Past Papers Analyzed
              </span>
              <FileText className="h-4 w-4 text-[#10B981]" />
            </div>
            <p className="mt-2.5 text-3xl font-bold text-[#0F172A] tabular-nums">
              {kpis.analyzedPapers}
            </p>
            <p className="mt-1 text-xs text-[#64748B] tabular-nums">
              {kpis.totalPapers} total uploads
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#475569]">
                Quizzes Taken
              </span>
              <ClipboardCheck className="h-4 w-4 text-[#F59E0B]" />
            </div>
            <p className="mt-2.5 text-3xl font-bold text-[#0F172A] tabular-nums">
              {kpis.totalQuizzes}
            </p>
            <p className="mt-1 text-xs text-[#64748B] tabular-nums">
              {kpis.flaggedFeedbackCount} flagged feedback
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#475569]">
                AI Credits Today
              </span>
              <Sparkles className="h-4 w-4 text-[#4F46E5]" />
            </div>
            <p className="mt-2.5 text-3xl font-bold text-[#4F46E5] tabular-nums">
              {kpis.totalAiCreditsToday}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">UTC daily operations</p>
          </div>
        </div>
      </section>

      {/* 2. User Management */}
      <section
        id="users"
        className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-card space-y-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#0F172A]">User Management</h2>
            <p className="text-xs text-[#475569]">
              Search accounts, toggle roles, reset daily AI quotas, or suspend access.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setActiveSearch(searchInput.trim());
            }}
            className="flex items-center gap-2"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search name, email, program..."
                className="w-64 rounded-lg border border-[#CBD5E1] bg-white pl-9 pr-3 py-2 text-xs text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-[#4F46E5] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#4338CA]"
            >
              Search
            </button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-xs">
            <thead className="bg-[#F8FAFC] font-semibold uppercase tracking-wide text-[#64748B]">
              <tr>
                <th className="px-3 py-3">User</th>
                <th className="px-3 py-3">Role</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">AI Credits Today</th>
                <th className="px-3 py-3">Activity</th>
                <th className="px-3 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-3 py-3">
                    <p className="font-semibold text-[#0F172A]">{u.name}</p>
                    <p className="text-[11px] text-[#64748B]">{u.email}</p>
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                        u.role === "admin"
                          ? "bg-[#EEF2FF] text-[#4F46E5]"
                          : "bg-[#F1F5F9] text-[#475569]"
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        u.isActive !== false
                          ? "bg-[#ECFDF5] text-[#006C49]"
                          : "bg-[#FFF1F2] text-[#BE123C]"
                      }`}
                    >
                      {u.isActive !== false ? "Active" : "Suspended"}
                    </span>
                  </td>
                  <td className="px-3 py-3 font-mono font-semibold text-[#0F172A] tabular-nums">
                    {u.dailyAiCount} / {u.dailyAiLimit}
                  </td>
                  <td className="px-3 py-3 text-[#475569] tabular-nums">
                    {u.courseCount} courses &middot; {u.paperCount} papers
                  </td>
                  <td className="px-3 py-3 text-right">
                    <div className="inline-flex flex-wrap justify-end gap-1.5">
                      <button
                        type="button"
                        disabled={actionBusyId === `${u.id}:reset_credits`}
                        onClick={() => handleUserAction(u.id, "reset_credits")}
                        className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-50"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Reset Credits
                      </button>
                      <button
                        type="button"
                        disabled={actionBusyId === `${u.id}:toggle_role`}
                        onClick={() => handleUserAction(u.id, "toggle_role")}
                        className="inline-flex items-center gap-1 rounded-md border border-[#C7D2FE] bg-[#EEF2FF] px-2.5 py-1 text-[11px] font-semibold text-[#4F46E5] hover:bg-[#E0E7FF] disabled:opacity-50"
                      >
                        <Shield className="h-3 w-3" />
                        {u.role === "admin" ? "Set Student" : "Make Admin"}
                      </button>
                      <button
                        type="button"
                        disabled={actionBusyId === `${u.id}:toggle_active`}
                        onClick={() => handleUserAction(u.id, "toggle_active")}
                        className="inline-flex items-center gap-1 rounded-md border border-[#FECDD3] bg-[#FFF1F2] px-2.5 py-1 text-[11px] font-semibold text-[#BE123C] hover:bg-[#FFE4E6] disabled:opacity-50"
                      >
                        <Ban className="h-3 w-3" />
                        {u.isActive !== false ? "Suspend" : "Activate"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-3 py-8 text-center text-sm text-[#64748B]"
                  >
                    No matching users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Content & AI Quality Monitoring */}
      <section
        id="monitoring"
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        {/* Recently Uploaded Past Papers */}
        <div className="lg:col-span-7 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-card space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#0F172A]">
              Recent Past-Paper Uploads
            </h2>
            <p className="text-xs text-[#475569]">
              Inspect uploaded files and remove corrupt or inappropriate papers.
            </p>
          </div>

          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {content.papers.map((paper) => (
              <div
                key={paper.id}
                className="flex flex-col gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#EEF2FF] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#4F46E5]">
                      {paper.courseCode}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                        paper.status === "analyzed"
                          ? "bg-[#ECFDF5] text-[#006C49]"
                          : paper.status === "failed"
                            ? "bg-[#FFF1F2] text-[#BE123C]"
                            : "bg-[#FEF3C7] text-[#92400E]"
                      }`}
                    >
                      {paper.status}
                    </span>
                    <span className="text-[11px] text-[#64748B] tabular-nums">
                      {paper.extractedCount} Qs &middot; {formatDate(paper.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-sm font-semibold text-[#0F172A]">
                    {paper.fileName}
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    Uploaded by {paper.userName} ({paper.userEmail})
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={paper.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Inspect
                  </a>
                  <button
                    type="button"
                    disabled={actionBusyId === `paper:${paper.id}`}
                    onClick={() => handleDeletePaper(paper.id, paper.fileName)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] px-2.5 py-1.5 text-xs font-semibold text-[#BE123C] hover:bg-[#FFE4E6] disabled:opacity-50"
                  >
                    {actionBusyId === `paper:${paper.id}` ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    Delete
                  </button>
                </div>
              </div>
            ))}
            {content.papers.length === 0 && (
              <p className="py-8 text-center text-sm text-[#64748B]">
                No past papers uploaded yet.
              </p>
            )}
          </div>
        </div>

        {/* Quiz Grading Feedback Flags */}
        <div className="lg:col-span-5 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-card space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#0F172A]">
              AI Grading Feedback Flags
            </h2>
            <p className="text-xs text-[#475569]">
              Recent student accuracy ratings on Gemini quiz grading.
            </p>
          </div>

          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {content.feedbackFlags.map((flag) => (
              <div
                key={flag.id}
                className={`rounded-xl border p-3.5 ${
                  flag.userFeedback === "inaccurate"
                    ? "border-[#FECDD3] bg-[#FFF1F2]/70"
                    : "border-[#A7F3D0] bg-[#ECFDF5]/60"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                    <Flag
                      className={`h-3.5 w-3.5 ${
                        flag.userFeedback === "inaccurate"
                          ? "text-[#BE123C]"
                          : "text-[#006C49]"
                      }`}
                    />
                    <span
                      className={
                        flag.userFeedback === "inaccurate"
                          ? "text-[#BE123C]"
                          : "text-[#006C49]"
                      }
                    >
                      {flag.userFeedback === "inaccurate"
                        ? "Flagged Inaccurate"
                        : "Rated Accurate"}
                    </span>
                  </span>
                  <span className="font-mono text-xs font-bold text-[#0F172A] tabular-nums">
                    {flag.scorePercentage}% ({flag.totalScore}/{flag.maxTotalScore})
                  </span>
                </div>
                <p className="mt-1 text-xs font-semibold text-[#0F172A]">
                  {flag.courseCode} — {flag.courseTitle}
                </p>
                <p className="mt-0.5 text-[11px] text-[#475569]">
                  {flag.userName} ({flag.userEmail}) &middot; {formatDate(flag.createdAt)}
                </p>
              </div>
            ))}
            {content.feedbackFlags.length === 0 && (
              <p className="py-8 text-center text-sm text-[#64748B]">
                No quiz grading feedback submitted yet.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
