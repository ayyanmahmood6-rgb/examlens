"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  FileText,
  ClipboardCheck,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  XCircle,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";
import LoadingSpinner from "@/components/LoadingSpinner";
import EmptyState from "@/components/EmptyState";
import MathText from "@/components/MathText";

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getScorePill(pct) {
  if (pct >= 75) return "bg-[#ECFDF5] text-[#006C49] border-[#A7F3D0]";
  if (pct >= 60) return "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]";
  return "bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]";
}

export default function HistoryPage() {
  const [activeTab, setActiveTab] = useState("quizzes");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/history?page=${page}&limit=10`, {
        cache: "no-store",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Unable to load history.");
      }
      const json = await res.json();
      setData(json);
    } catch (err) {
      setError(err.message || "Failed to fetch activity history.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  async function submitFeedback(attemptId, feedback) {
    try {
      const res = await fetch(`/api/quizzes/${attemptId}/feedback`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedback }),
      });
      if (res.ok) {
        setData((prev) =>
          prev
            ? {
                ...prev,
                attempts: prev.attempts.map((a) =>
                  a.id === attemptId ? { ...a, userFeedback: feedback } : a
                ),
              }
            : prev
        );
      }
    } catch {
      // Ignore transient error
    }
  }

  const attempts = data?.attempts || [];
  const papers = data?.papers || [];
  const activePagination =
    activeTab === "quizzes"
      ? data?.attemptsPagination || { page: 1, totalPages: 1, total: 0 }
      : data?.papersPagination || { page: 1, totalPages: 1, total: 0 };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-[#0F172A]">
          Activity History
        </h2>
        <p className="mt-1 text-sm text-[#475569]">
          Review your graded practice quiz attempts and uploaded past papers.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E2E8F0]">
        <button
          type="button"
          onClick={() => {
            setActiveTab("quizzes");
            setPage(1);
          }}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
            activeTab === "quizzes"
              ? "border-[#4F46E5] text-[#4F46E5]"
              : "border-transparent text-[#475569] hover:text-[#0F172A]"
          }`}
        >
          <ClipboardCheck className="h-4 w-4" />
          <span>Quiz Attempts</span>
          {data?.attemptsPagination && (
            <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-xs tabular-nums">
              {data.attemptsPagination.total}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("papers");
            setPage(1);
          }}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
            activeTab === "papers"
              ? "border-[#4F46E5] text-[#4F46E5]"
              : "border-transparent text-[#475569] hover:text-[#0F172A]"
          }`}
        >
          <FileText className="h-4 w-4" />
          <span>Uploaded Papers</span>
          {data?.papersPagination && (
            <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-xs tabular-nums">
              {data.papersPagination.total}
            </span>
          )}
        </button>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#FECDD3] bg-[#FFF1F2] p-4 text-sm text-[#BE123C]">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadHistory}
            className="rounded-lg bg-white px-3 py-1 text-xs font-semibold border border-[#FECDD3]"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <LoadingSpinner fullScreen label="Loading activity history..." />
      ) : activeTab === "quizzes" ? (
        attempts.length === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title="No quiz attempts yet"
            description="Open any course with analyzed past papers and generate a practice quiz to see graded reviews here."
            actionLabel="Go to Dashboard"
            actionHref="/dashboard"
          />
        ) : (
          <div className="space-y-4">
            {attempts.map((attempt) => {
              const isExpanded = expandedId === attempt.id;
              return (
                <div
                  key={attempt.id}
                  className="rounded-xl border border-[#E2E8F0] bg-white shadow-card overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId(isExpanded ? null : attempt.id)
                    }
                    className="flex w-full flex-col gap-3 p-5 text-left transition-colors hover:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[#EEF2FF] px-2 py-0.5 font-mono text-xs font-semibold text-[#4F46E5]">
                          {attempt.courseCode}
                        </span>
                        <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#475569]">
                          {attempt.focusMode}
                        </span>
                        <span className="text-xs text-[#64748B]">
                          {formatDate(attempt.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1.5 font-semibold text-[#0F172A]">
                        {attempt.courseTitle}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right tabular-nums">
                        <span
                          className={`inline-block rounded-full border px-3 py-1 text-xs font-bold ${getScorePill(
                            attempt.scorePercentage
                          )}`}
                        >
                          {attempt.scorePercentage}% ({attempt.totalScore}/
                          {attempt.maxTotalScore})
                        </span>
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="h-5 w-5 text-[#64748B]" />
                      ) : (
                        <ChevronDown className="h-5 w-5 text-[#64748B]" />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] p-5 space-y-4">
                      {/* Feedback bar */}
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-white p-3 text-xs">
                        <span className="font-semibold text-[#0F172A]">
                          AI Grading Feedback:
                        </span>
                        {attempt.userFeedback ? (
                          <span className="rounded-full bg-[#ECFDF5] px-2.5 py-1 font-semibold text-[#006C49]">
                            Marked as{" "}
                            {attempt.userFeedback === "accurate"
                              ? "Accurate"
                              : "Inaccurate"}
                          </span>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => submitFeedback(attempt.id, "accurate")}
                              className="inline-flex items-center gap-1 rounded-md border border-[#A7F3D0] px-2.5 py-1 font-semibold text-[#006C49] hover:bg-[#ECFDF5]"
                            >
                              <ThumbsUp className="h-3 w-3" />
                              Accurate
                            </button>
                            <button
                              type="button"
                              onClick={() => submitFeedback(attempt.id, "inaccurate")}
                              className="inline-flex items-center gap-1 rounded-md border border-[#FECDD3] px-2.5 py-1 font-semibold text-[#BE123C] hover:bg-[#FFF1F2]"
                            >
                              <ThumbsDown className="h-3 w-3" />
                              Inaccurate
                            </button>
                          </div>
                        )}
                      </div>

                      {attempt.questions.map((q, qIdx) => (
                        <div
                          key={qIdx}
                          className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold text-[#64748B]">
                                Q{qIdx + 1}
                              </span>
                              <span className="rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-semibold text-[#4F46E5]">
                                {q.topic}
                              </span>
                            </div>
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-bold tabular-nums ${
                                q.isCorrect ? "text-[#006C49]" : "text-[#BE123C]"
                              }`}
                            >
                              {q.isCorrect ? (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              ) : (
                                <XCircle className="h-3.5 w-3.5" />
                              )}
                              {q.score}/{q.maxScore}
                            </span>
                          </div>
                          <div className="text-sm font-semibold text-[#0F172A]">
                            <MathText text={q.questionText} />
                          </div>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                            <div className="rounded-lg bg-[#F8FAFC] p-2.5 border border-[#E2E8F0]">
                              <span className="font-semibold text-[#64748B] block mb-0.5">
                                Your Answer
                              </span>
                              <span className="text-[#0F172A]">
                                {q.userAnswer || "No answer submitted"}
                              </span>
                            </div>
                            <div className="rounded-lg bg-[#ECFDF5]/60 p-2.5 border border-[#A7F3D0]">
                              <span className="font-semibold text-[#006C49] block mb-0.5">
                                Correct Answer
                              </span>
                              <span className="text-[#0F172A]">{q.correctAnswer}</span>
                            </div>
                          </div>
                          {q.explanation && (
                            <p className="text-xs text-[#475569] leading-relaxed">
                              <span className="font-semibold text-[#4F46E5]">
                                AI Rubric:{" "}
                              </span>
                              {q.explanation}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : papers.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No past papers uploaded yet"
          description="Select a course on your dashboard to upload PDF or image past papers for AI question extraction."
          actionLabel="Go to Dashboard"
          actionHref="/dashboard"
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white shadow-card">
          <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              <tr>
                <th className="px-4 py-3">File Name</th>
                <th className="px-4 py-3">Course</th>
                <th className="px-4 py-3">Year</th>
                <th className="px-4 py-3">Questions</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Uploaded</th>
                <th className="px-4 py-3 text-right">File</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {papers.map((paper) => (
                <tr key={paper.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3 font-medium text-[#0F172A] max-w-[220px] truncate">
                    {paper.fileName}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/dashboard/courses/${paper.courseId}`}
                      className="font-mono text-xs font-semibold text-[#4F46E5] hover:underline"
                    >
                      {paper.courseCode}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#475569] tabular-nums">
                    {paper.examYear}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-[#0F172A] tabular-nums">
                    {paper.extractedCount}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                        paper.status === "analyzed"
                          ? "bg-[#ECFDF5] text-[#006C49]"
                          : paper.status === "failed"
                            ? "bg-[#FFF1F2] text-[#BE123C]"
                            : "bg-[#EEF2FF] text-[#4F46E5]"
                      }`}
                    >
                      {paper.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#64748B]">
                    {formatDate(paper.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <a
                      href={paper.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] hover:text-[#4338CA]"
                    >
                      View
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {!loading && activePagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-[#64748B] tabular-nums">
            Page {activePagination.page} of {activePagination.totalPages} (
            {activePagination.total} total)
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={page >= activePagination.totalPages}
              onClick={() =>
                setPage((p) => Math.min(activePagination.totalPages, p + 1))
              }
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
