"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  BookOpen,
  FileText,
  HelpCircle,
  Target,
  AlertTriangle,
  Plus,
  Trash2,
  ArrowRight,
  X,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import LoadingSpinner from "@/components/LoadingSpinner";
import EmptyState from "@/components/EmptyState";
import { useUser } from "@/components/UserContext";

function getAccuracyColor(accuracy) {
  if (accuracy === null || accuracy === undefined) return "text-[#0F172A]";
  if (accuracy >= 75) return "text-[#10B981]";
  if (accuracy >= 60) return "text-[#F59E0B]";
  return "text-[#F43F5E]";
}

export default function DashboardPage() {
  const { user, refreshUser } = useUser();
  const [stats, setStats] = useState(null);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Add Course Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [semester, setSemester] = useState("");
  const [formError, setFormError] = useState("");
  const [savingCourse, setSavingCourse] = useState(false);

  // Delete confirmation state
  const [deletingCourseId, setDeletingCourseId] = useState(null);

  const loadDashboard = useCallback(async () => {
    setError("");
    try {
      const [statsRes, coursesRes] = await Promise.all([
        fetch("/api/stats", { cache: "no-store" }),
        fetch("/api/courses", { cache: "no-store" }),
      ]);

      if (!statsRes.ok || !coursesRes.ok) {
        const errBody = await (statsRes.ok ? coursesRes : statsRes)
          .json()
          .catch(() => ({}));
        throw new Error(errBody.error || "Unable to load dashboard data.");
      }

      const [statsData, coursesData] = await Promise.all([
        statsRes.json(),
        coursesRes.json(),
      ]);

      setStats(statsData);
      setCourses(coursesData.courses || []);
    } catch (err) {
      setError(err.message || "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    refreshUser();
  }, [loadDashboard, refreshUser]);

  async function handleCreateCourse(e) {
    e.preventDefault();
    setFormError("");
    setSavingCourse(true);

    try {
      const res = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, title, semester }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Could not create course.");
        setSavingCourse(false);
        return;
      }

      setCode("");
      setTitle("");
      setSemester("");
      setModalOpen(false);
      await loadDashboard();
    } catch {
      setFormError("Network error while creating course.");
    } finally {
      setSavingCourse(false);
    }
  }

  async function handleDeleteCourse(courseId, courseCode) {
    const confirmed = window.confirm(
      `Delete ${courseCode} and all its uploaded papers, extracted questions, and quiz attempts? This cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingCourseId(courseId);
    try {
      const res = await fetch(`/api/courses/${courseId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to delete course.");
        return;
      }
      await loadDashboard();
    } catch {
      setError("Network error while deleting course.");
    } finally {
      setDeletingCourseId(null);
    }
  }

  if (loading) {
    return <LoadingSpinner fullScreen label="Loading your study dashboard..." />;
  }

  const kpis = stats?.kpis || {
    totalCourses: 0,
    totalPapers: 0,
    analyzedPapers: 0,
    totalQuestions: 0,
    totalQuizzes: 0,
    overallAccuracy: null,
  };
  const weakTopics = stats?.weakTopics || [];

  return (
    <div className="space-y-6">
      {/* Greeting & Primary CTA */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Welcome back, {user?.name?.split(" ")[0] || "Student"}
          </h2>
          <p className="mt-1 text-sm text-[#475569]">
            Track exam topic weightages and target weak concepts across{" "}
            <span className="font-medium text-[#0F172A]">
              {user?.targetProgram || "your courses"}
            </span>
            .
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormError("");
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#4F46E5] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#4338CA]"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Course</span>
        </button>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FECDD3] bg-[#FFF1F2] p-4 text-sm text-[#BE123C]">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadDashboard}
            className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-[#BE123C] border border-[#FECDD3] hover:bg-[#FFE4E6]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Total Courses
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#4F46E5]">
              <BookOpen className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-[#0F172A] tabular-nums">
            {kpis.totalCourses}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">Active study subjects</p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Papers Analyzed
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#10B981]">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-[#0F172A] tabular-nums">
            {kpis.analyzedPapers}
          </p>
          <p className="mt-1 text-xs text-[#64748B] tabular-nums">
            {kpis.totalPapers} total uploaded
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Questions Extracted
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FEF3C7] text-[#D97706]">
              <HelpCircle className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-[#0F172A] tabular-nums">
            {kpis.totalQuestions}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">Categorized by syllabus topic</p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Overall Quiz Accuracy
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF2FF] text-[#4F46E5]">
              <Target className="h-4 w-4" />
            </div>
          </div>
          <p
            className={`mt-3 text-3xl font-bold tabular-nums ${getAccuracyColor(
              kpis.overallAccuracy
            )}`}
          >
            {kpis.overallAccuracy !== null ? `${kpis.overallAccuracy}%` : "—"}
          </p>
          <p className="mt-1 text-xs text-[#64748B] tabular-nums">
            {kpis.totalQuizzes > 0
              ? `Across ${kpis.totalQuizzes} graded quiz${kpis.totalQuizzes === 1 ? "" : "zes"}`
              : "Complete a quiz to track accuracy"}
          </p>
        </div>
      </div>

      {/* Main Content Split: Courses Grid + Weak Topics Alert */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Courses Grid (8 cols) */}
        <section className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-[#0F172A]">Your Courses</h3>
              <p className="text-xs text-[#475569]">
                Open a course to upload past papers, view topic weightages, and start a quiz.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setFormError("");
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#4F46E5] hover:text-[#4F46E5]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Course</span>
            </button>
          </div>

          {courses.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No courses added yet"
              description="Add your first university course (e.g. CS-301 Operating Systems) to start uploading past exam papers and uncovering high-yield topics."
              actionLabel="+ Add New Course"
              onAction={() => {
                setFormError("");
                setModalOpen(true);
              }}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {courses.map((course) => (
                <div
                  key={course.id}
                  className="group flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-card transition-colors hover:border-[#C7D2FE]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[#EEF2FF] px-2.5 py-1 font-mono text-xs font-semibold text-[#4F46E5]">
                          {course.code}
                        </span>
                        {course.semester && (
                          <span className="rounded-md bg-[#F1F5F9] px-2 py-1 text-xs font-medium text-[#475569]">
                            {course.semester}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteCourse(course.id, course.code)}
                        disabled={deletingCourseId === course.id}
                        className="rounded-lg p-1.5 text-[#94A3B8] transition-colors hover:bg-[#FFF1F2] hover:text-[#F43F5E] disabled:opacity-50"
                        title="Delete course"
                        aria-label={`Delete ${course.code}`}
                      >
                        {deletingCourseId === course.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    <Link
                      href={`/dashboard/courses/${course.id}`}
                      className="mt-3 block text-base font-bold text-[#0F172A] group-hover:text-[#4F46E5] transition-colors"
                    >
                      {course.title}
                    </Link>

                    <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-[#475569] tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <FileText className="h-3.5 w-3.5 text-[#64748B]" />
                        {course.paperCount} Paper{course.paperCount === 1 ? "" : "s"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <HelpCircle className="h-3.5 w-3.5 text-[#64748B]" />
                        {course.questionCount} Question
                        {course.questionCount === 1 ? "" : "s"}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 border-t border-[#E2E8F0] pt-3.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-[#64748B]">Top Topic</p>
                      <p className="truncate text-xs font-semibold text-[#0F172A]">
                        {course.topTopic || "Upload a paper to analyze"}
                      </p>
                    </div>
                    <Link
                      href={`/dashboard/courses/${course.id}`}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#4F46E5] border border-[#E2E8F0] hover:bg-[#EEF2FF] hover:border-[#C7D2FE]"
                    >
                      <span>Open</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Weak Topics Alert Panel (4 cols) */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-card">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFF1F2] text-[#F43F5E]">
                  <AlertTriangle className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#0F172A]">
                    Weak Topics Alert
                  </h3>
                  <p className="text-xs text-[#64748B]">Topics below 60% accuracy</p>
                </div>
              </div>
              {weakTopics.length > 0 && (
                <span className="rounded-full bg-[#FFE4E6] px-2.5 py-0.5 text-xs font-bold text-[#BE123C] tabular-nums">
                  {weakTopics.length}
                </span>
              )}
            </div>

            {weakTopics.length === 0 ? (
              <div className="py-8 text-center">
                <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#ECFDF5] text-[#10B981]">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <p className="text-sm font-semibold text-[#0F172A]">
                  {kpis.totalQuizzes > 0
                    ? "No weak topics right now!"
                    : "No weak topics flagged yet"}
                </p>
                <p className="mt-1 text-xs text-[#475569]">
                  {kpis.totalQuizzes > 0
                    ? "All practiced topics are at or above 60% mastery. Keep drilling high-yield topics!"
                    : "Take a practice quiz in any course and ExamLens will highlight concepts under 60% here."}
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {weakTopics.slice(0, 6).map((item) => (
                  <div
                    key={`${item.courseId}-${item.topic}`}
                    className="rounded-xl border border-[#FECDD3] bg-[#FFF1F2]/60 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-mono text-[11px] font-semibold text-[#BE123C]">
                          {item.courseCode}
                        </span>
                        <p className="truncate text-sm font-semibold text-[#0F172A]">
                          {item.topic}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-[#F43F5E] px-2 py-0.5 text-xs font-bold text-white tabular-nums">
                        {item.accuracy}%
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#64748B] tabular-nums">
                        {item.questionsAttempted} Qs attempted
                      </span>
                      <Link
                        href={`/dashboard/courses/${item.courseId}/quiz?mode=weak-topics&topic=${encodeURIComponent(
                          item.topic
                        )}`}
                        className="inline-flex items-center gap-1 rounded-full bg-[#4F46E5] px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#4338CA]"
                      >
                        <Sparkles className="h-3 w-3" />
                        <span>Practice Now</span>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Add New Course Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
              <h3 className="text-lg font-bold text-[#0F172A]">Add New Course</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#F1F5F9]"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] p-3 text-xs text-[#BE123C]">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreateCourse} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="course-code"
                  className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                >
                  Course Code
                </label>
                <input
                  id="course-code"
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="e.g., CS-301"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="course-title"
                  className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                >
                  Course Title
                </label>
                <input
                  id="course-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Operating Systems"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="course-semester"
                  className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                >
                  Semester (Optional)
                </label>
                <input
                  id="course-semester"
                  type="text"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  placeholder="e.g., Fall 2026"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#475569] hover:bg-[#F8FAFC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCourse}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4338CA] disabled:opacity-60"
                >
                  {savingCourse && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{savingCourse ? "Saving..." : "Create Course"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
