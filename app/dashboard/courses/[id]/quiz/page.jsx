"use client";

import React, { Suspense, useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertCircle,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  Target,
  Flame,
  Layers,
} from "lucide-react";
import LoadingSpinner from "@/components/LoadingSpinner";
import MathText from "@/components/MathText";
import { useUser } from "@/components/UserContext";

const FOCUS_MODES = [
  {
    id: "high-yield",
    label: "High-Yield Topics",
    description: "Focuses on the most frequently tested chapters from your past papers.",
    icon: Flame,
  },
  {
    id: "weak-topics",
    label: "Weak Topics (<60%)",
    description: "Targets topics where your previous quiz accuracy dropped below 60%.",
    icon: Target,
  },
  {
    id: "general",
    label: "Balanced Exam Mix",
    description: "Draws a comprehensive blend across your entire uploaded question bank.",
    icon: Layers,
  },
];

function getScoreStyle(percentage) {
  if (percentage >= 75) {
    return {
      badge: "bg-[#ECFDF5] text-[#006C49] border-[#A7F3D0]",
      label: "Strong Mastery",
    };
  }
  if (percentage >= 60) {
    return {
      badge: "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]",
      label: "Moderate Mastery",
    };
  }
  return {
    badge: "bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]",
    label: "Needs Practice",
  };
}

function QuizExperience() {
  const params = useParams();
  const searchParams = useSearchParams();
  const courseId = params?.id;
  const { updateAiQuota } = useUser();

  const initialMode = ["high-yield", "weak-topics", "general"].includes(
    searchParams.get("mode")
  )
    ? searchParams.get("mode")
    : "high-yield";
  const initialTopic = searchParams.get("topic") || "";

  const [courseMeta, setCourseMeta] = useState(null);
  const [courseTopics, setCourseTopics] = useState([]);
  const [loadingCourse, setLoadingCourse] = useState(true);
  const [error, setError] = useState("");

  // Setup controls
  const [focusMode, setFocusMode] = useState(initialMode);
  const [specificTopic, setSpecificTopic] = useState(initialTopic);

  // Quiz session states
  const [generating, setGenerating] = useState(false);
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Graded attempt result
  const [result, setResult] = useState(null);
  const [feedbackSaving, setFeedbackSaving] = useState(false);
  const [feedbackSaved, setFeedbackSaved] = useState(null);

  const loadCourseMeta = useCallback(async () => {
    if (!courseId) return;
    setError("");
    try {
      const res = await fetch(`/api/courses/${courseId}`, { cache: "no-store" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Unable to load course.");
      }
      const data = await res.json();
      setCourseMeta(data);
      setCourseTopics((data.topics || []).map((t) => t.topic));
    } catch (err) {
      setError(err.message || "Failed to load course.");
    } finally {
      setLoadingCourse(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadCourseMeta();
  }, [loadCourseMeta]);

  async function handleGenerateQuiz() {
    if (!courseId) return;
    setError("");
    setGenerating(true);
    setResult(null);
    setFeedbackSaved(null);

    try {
      const res = await fetch("/api/quizzes/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: String(courseId),
          focusMode,
          specificTopic: specificTopic || "",
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (data.aiQuota) {
        updateAiQuota(data.aiQuota);
      }

      if (!res.ok) {
        setError(data.error || "Unable to generate practice quiz.");
        setGenerating(false);
        return;
      }

      const generatedQuiz = data.quiz;
      setQuiz(generatedQuiz);
      setAnswers(new Array(generatedQuiz.questions.length).fill(""));
    } catch {
      setError("Network error while generating quiz. Please try again.");
    } finally {
      setGenerating(false);
    }
  }

  function handleAnswerChange(index, value) {
    setAnswers((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  }

  async function handleSubmitQuiz(e) {
    e.preventDefault();
    if (!quiz) return;
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/quizzes/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: String(courseId),
          focusMode: quiz.focusMode,
          questions: quiz.questions,
          answers,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (data.aiQuota) {
        updateAiQuota(data.aiQuota);
      }

      if (!res.ok) {
        setError(data.error || "Unable to grade your quiz submission.");
        setSubmitting(false);
        return;
      }

      setResult(data.attempt);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("Network error while grading your answers. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleFeedback(choice) {
    if (!result?.id) return;
    setFeedbackSaving(true);
    try {
      const res = await fetch(`/api/quizzes/${result.id}/feedback`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedback: choice }),
      });
      if (res.ok) {
        setFeedbackSaved(choice);
      }
    } finally {
      setFeedbackSaving(false);
    }
  }

  if (loadingCourse) {
    return <LoadingSpinner fullScreen label="Preparing quiz studio..." />;
  }

  const course = courseMeta?.course;
  const questionCount = courseMeta?.summary?.questionCount || 0;
  const answeredCount = answers.filter((a) => String(a || "").trim().length > 0).length;
  const totalQuizQuestions = quiz?.questions?.length || 0;
  const progressPct =
    totalQuizQuestions > 0
      ? Math.round((answeredCount / totalQuizQuestions) * 100)
      : 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header & Back link */}
      <div>
        <Link
          href={`/dashboard/courses/${courseId}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#4F46E5] mb-2"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to {course?.code || "Course"}</span>
        </Link>
        <h2 className="text-2xl font-bold tracking-tight text-[#0F172A]">
          {course ? `${course.code} — Practice Quiz` : "Practice Quiz"}
        </h2>
        <p className="mt-1 text-sm text-[#475569]">
          3 MCQs + 2 Short conceptual questions crafted from your real past papers and
          graded with AI marking rubrics.
        </p>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#FECDD3] bg-[#FFF1F2] p-4 text-sm text-[#BE123C]">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* VIEW 1: Graded Results */}
      {result ? (
        <div className="space-y-6">
          {/* Overall Score Summary Card */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-card">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="font-mono text-xs font-semibold uppercase tracking-wide text-[#4F46E5]">
                  Graded Results &middot; {result.focusMode}
                </span>
                <h3 className="mt-1 text-2xl font-bold text-[#0F172A] tabular-nums">
                  {result.totalScore} / {result.maxTotalScore} Points
                </h3>
                <p className="mt-1 text-sm text-[#475569]">
                  Your per-topic performance has been saved and synced to your Weak Topics
                  Alert.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div
                  className={`rounded-2xl border px-5 py-3 text-center ${
                    getScoreStyle(result.scorePercentage).badge
                  }`}
                >
                  <p className="text-3xl font-bold tabular-nums">
                    {result.scorePercentage}%
                  </p>
                  <p className="text-[11px] font-semibold">
                    {getScoreStyle(result.scorePercentage).label}
                  </p>
                </div>
              </div>
            </div>

            {/* AI Grading Accuracy Feedback Widget */}
            <div className="mt-6 flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-[#0F172A]">
                  Was this AI grading accurate?
                </p>
                <p className="text-xs text-[#475569]">
                  Help calibrate ExamLens marking quality for future exams.
                </p>
              </div>

              {feedbackSaved ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1.5 text-xs font-semibold text-[#006C49]">
                  <CheckCircle2 className="h-4 w-4" />
                  Feedback recorded ({feedbackSaved === "accurate" ? "Yes" : "No"})
                </span>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={feedbackSaving}
                    onClick={() => handleFeedback("accurate")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#A7F3D0] bg-white px-3.5 py-2 text-xs font-semibold text-[#006C49] hover:bg-[#ECFDF5] disabled:opacity-50"
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    <span>Yes, Accurate</span>
                  </button>
                  <button
                    type="button"
                    disabled={feedbackSaving}
                    onClick={() => handleFeedback("inaccurate")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#FECDD3] bg-white px-3.5 py-2 text-xs font-semibold text-[#BE123C] hover:bg-[#FFF1F2] disabled:opacity-50"
                  >
                    <ThumbsDown className="h-3.5 w-3.5" />
                    <span>No, Needs Work</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Per-Question Breakdown */}
          <div className="space-y-4">
            {result.questions.map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-card space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#64748B]">
                      Q{idx + 1}
                    </span>
                    <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-xs font-semibold text-[#4F46E5]">
                      {item.topic}
                    </span>
                    <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-semibold text-[#475569]">
                      {item.type}
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${
                      item.isCorrect
                        ? "bg-[#ECFDF5] text-[#006C49]"
                        : "bg-[#FFF1F2] text-[#BE123C]"
                    }`}
                  >
                    {item.isCorrect ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5" />
                    )}
                    {item.score} / {item.maxScore}
                  </span>
                </div>

                <div className="text-sm font-semibold leading-relaxed text-[#0F172A]">
                  <MathText text={item.questionText} />
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B] mb-1">
                      Your Answer
                    </p>
                    <p className="text-sm text-[#0F172A] whitespace-pre-line">
                      {item.userAnswer || (
                        <span className="italic text-[#94A3B8]">No answer submitted</span>
                      )}
                    </p>
                  </div>

                  <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5]/60 p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#006C49] mb-1">
                      Correct / Model Answer
                    </p>
                    <div className="text-sm text-[#0F172A] whitespace-pre-line">
                      <MathText text={item.correctAnswer} />
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-[#E2DFFF] bg-[#EEF2FF]/50 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#4F46E5] mb-1">
                    AI Marking Explanation
                  </p>
                  <div className="text-sm leading-relaxed text-[#334155]">
                    <MathText text={item.explanation} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Post-Quiz Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Link
              href={`/dashboard/courses/${courseId}`}
              className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Course Analytics
            </Link>
            <button
              type="button"
              onClick={() => {
                setResult(null);
                setQuiz(null);
                setAnswers([]);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4338CA]"
            >
              <RotateCcw className="h-4 w-4" />
              Configure Another Quiz
            </button>
          </div>
        </div>
      ) : quiz ? (
        /* VIEW 2: Active Exam Interface */
        <form onSubmit={handleSubmitQuiz} className="space-y-6">
          {/* Sticky Progress Header */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold mb-2">
              <span className="text-[#4F46E5] uppercase tracking-wide font-mono">
                Mode: {quiz.focusMode}
                {quiz.specificTopic ? ` · ${quiz.specificTopic}` : ""}
              </span>
              <span className="text-[#0F172A] tabular-nums">
                {answeredCount} of {totalQuizQuestions} Answered ({progressPct}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
              <div
                className="h-full rounded-full bg-[#4F46E5] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Question Cards */}
          <div className="space-y-5">
            {quiz.questions.map((q, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-card space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#EEF2FF] font-mono text-xs font-bold text-[#4F46E5]">
                      {idx + 1}
                    </span>
                    <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-xs font-semibold text-[#334155]">
                      {q.topic}
                    </span>
                    <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#4F46E5]">
                      {q.type === "MCQ" ? "Multiple Choice" : "Short / Conceptual"}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#64748B] tabular-nums">
                    {q.maxScore} Marks
                  </span>
                </div>

                <div className="text-sm font-semibold leading-relaxed text-[#0F172A] sm:text-base">
                  <MathText text={q.questionText} />
                </div>

                {q.type === "MCQ" ? (
                  <div className="space-y-2.5" role="radiogroup">
                    {(q.options || []).map((opt, optIdx) => {
                      const letter = String.fromCharCode(65 + optIdx);
                      const checked = answers[idx] === opt;
                      return (
                        <label
                          key={optIdx}
                          className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm transition-colors ${
                            checked
                              ? "border-[#4F46E5] bg-[#EEF2FF]/70 text-[#0F172A]"
                              : "border-[#E2E8F0] bg-[#F8FAFC]/50 text-[#334155] hover:border-[#CBD5E1]"
                          }`}
                        >
                          <input
                            type="radio"
                            name={`question-${idx}`}
                            value={opt}
                            checked={checked}
                            onChange={() => handleAnswerChange(idx, opt)}
                            disabled={submitting}
                            className="mt-1 h-4 w-4 accent-[#4F46E5]"
                          />
                          <span className="font-mono text-xs font-bold text-[#4F46E5] mt-0.5">
                            {letter}.
                          </span>
                          <span className="flex-1 leading-relaxed">
                            <MathText text={opt} />
                          </span>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor={`short-answer-${idx}`}
                      className="sr-only"
                    >
                      Your answer for question {idx + 1}
                    </label>
                    <textarea
                      id={`short-answer-${idx}`}
                      rows={4}
                      value={answers[idx] || ""}
                      onChange={(e) => handleAnswerChange(idx, e.target.value)}
                      disabled={submitting}
                      placeholder="Write a clear, structured exam answer covering the core concepts..."
                      className="w-full rounded-xl border border-[#CBD5E1] bg-white p-3.5 text-sm leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Submit Footer */}
          <div className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-card sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[#475569]">
              MCQs are graded instantly; Short answers are evaluated by Gemini AI using
              university marking rubrics (1 AI Credit).
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#4F46E5] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#4338CA] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Grading with ExamLens AI...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Submit Quiz for AI Grading</span>
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        /* VIEW 3: Quiz Setup Launcher */
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-card space-y-6">
          {questionCount === 0 ? (
            <div className="text-center py-6 space-y-3">
              <p className="text-base font-semibold text-[#0F172A]">
                No extracted past-paper questions available yet
              </p>
              <p className="text-sm text-[#475569] max-w-md mx-auto">
                Upload and analyze at least one past exam paper in{" "}
                <span className="font-semibold">{course?.code}</span> so ExamLens can
                model your practice quiz on real professor questions.
              </p>
              <Link
                href={`/dashboard/courses/${courseId}`}
                className="inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4338CA]"
              >
                Upload Past Paper First
              </Link>
            </div>
          ) : (
            <>
              <div>
                <h3 className="text-base font-semibold text-[#0F172A]">
                  1. Choose Focus Mode
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {FOCUS_MODES.map((mode) => {
                    const Icon = mode.icon;
                    const active = focusMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setFocusMode(mode.id)}
                        className={`rounded-xl border p-4 text-left transition-colors ${
                          active
                            ? "border-[#4F46E5] bg-[#EEF2FF]/70"
                            : "border-[#E2E8F0] bg-[#F8FAFC]/50 hover:border-[#CBD5E1]"
                        }`}
                      >
                        <div
                          className={`mb-2 inline-flex h-8 w-8 items-center justify-center rounded-lg ${
                            active
                              ? "bg-[#4F46E5] text-white"
                              : "bg-white text-[#475569] border border-[#E2E8F0]"
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <p className="text-sm font-semibold text-[#0F172A]">
                          {mode.label}
                        </p>
                        <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                          {mode.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="specific-topic"
                  className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                >
                  2. Focus on a Specific Topic (Optional)
                </label>
                <select
                  id="specific-topic"
                  value={specificTopic}
                  onChange={(e) => setSpecificTopic(e.target.value)}
                  className="w-full sm:w-80 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20"
                >
                  <option value="">Auto-select based on Focus Mode</option>
                  {courseTopics.map((topic) => (
                    <option key={topic} value={topic}>
                      {topic}
                    </option>
                  ))}
                </select>
              </div>

              {generating && (
                <div className="rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] p-4">
                  <div className="flex items-center gap-2.5 text-sm font-semibold text-[#4F46E5]">
                    <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                    <span>
                      Analyzing your {questionCount} past-paper questions and crafting a
                      5-question practice exam...
                    </span>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-3 border-t border-[#E2E8F0] pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[#64748B]">
                  Grounded in up to 25 real extracted questions from {course?.code}. Uses
                  1 daily AI credit.
                </p>
                <button
                  type="button"
                  disabled={generating}
                  onClick={handleGenerateQuiz}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#4338CA] disabled:opacity-60"
                >
                  {generating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Generating Quiz...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>Generate 5-Question Quiz</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default function CourseQuizPage() {
  return (
    <Suspense fallback={<LoadingSpinner fullScreen label="Loading practice quiz..." />}>
      <QuizExperience />
    </Suspense>
  );
}
