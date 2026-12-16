"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertCircle,
  ThumbsUp,
  ThumbsDown,
  Sparkles,
} from "lucide-react";
import LoadingSpinner from "@/components/LoadingSpinner";
import MathText from "@/components/MathText";
import { useUser } from "@/components/UserContext";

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

export default function SavedQuizPage() {
  const params = useParams();
  const quizId = params?.quizId;
  const { updateAiQuota } = useUser();

  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [feedbackSaving, setFeedbackSaving] = useState(false);
  const [feedbackSaved, setFeedbackSaved] = useState(null);

  const loadQuiz = useCallback(async () => {
    if (!quizId) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/quizzes/${quizId}`, { cache: "no-store" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Practice quiz not found.");
      }
      const data = await res.json();
      setQuiz(data.quiz);
      setAnswers(new Array((data.quiz?.questions || []).length).fill(""));
      setFeedbackSaved(data.quiz?.userFeedback || null);
    } catch (err) {
      setError(err.message || "Unable to load practice quiz.");
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    loadQuiz();
  }, [loadQuiz]);

  function handleAnswerChange(index, value) {
    setAnswers((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!quizId) return;
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch(`/api/quizzes/${quizId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });

      const data = await res.json().catch(() => ({}));
      if (data.aiQuota) {
        updateAiQuota(data.aiQuota);
      }

      if (!res.ok) {
        setError(data.error || "Unable to grade your quiz right now.");
        setSubmitting(false);
        return;
      }

      setQuiz(data.attempt);
      setFeedbackSaved(data.attempt?.userFeedback || null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("Network error while grading your answers. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleFeedback(choice) {
    if (!quizId) return;
    setFeedbackSaving(true);
    try {
      const res = await fetch(`/api/quizzes/${quizId}/feedback`, {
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

  if (loading) {
    return <LoadingSpinner fullScreen label="Loading practice quiz..." />;
  }

  if (!quiz) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#4F46E5]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>
        <div className="rounded-xl border border-[#FECDD3] bg-[#FFF1F2] p-6 text-sm text-[#BE123C]">
          {error || "Quiz not found."}
        </div>
      </div>
    );
  }

  const isGraded = quiz.status === "graded";
  const totalQ = quiz.questions?.length || 0;
  const answeredCount = answers.filter((a) => String(a || "").trim().length > 0).length;
  const progressPct = totalQ > 0 ? Math.round((answeredCount / totalQ) * 100) : 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href={`/dashboard/courses/${quiz.courseId}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#4F46E5] mb-2"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to {quiz.courseCode}</span>
        </Link>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-md bg-[#EEF2FF] px-2.5 py-1 font-mono text-xs font-bold text-[#4F46E5]">
            {quiz.courseCode}
          </span>
          <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-xs font-semibold text-[#475569]">
            {quiz.specificTopic || "All Topics (High-Yield Mix)"}
          </span>
        </div>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0F172A]">
          {quiz.courseTitle} — Practice Quiz
        </h2>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#FECDD3] bg-[#FFF1F2] p-4 text-sm text-[#BE123C]">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {isGraded ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-card">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="font-mono text-xs font-semibold uppercase tracking-wide text-[#4F46E5]">
                  Graded Results &middot; {quiz.focusMode}
                </span>
                <h3 className="mt-1 text-2xl font-bold text-[#0F172A] tabular-nums">
                  {quiz.totalScore} / {quiz.maxTotalScore} Points
                </h3>
                <p className="mt-1 text-sm text-[#475569]">
                  Topic mastery and Weak Topics (&lt; 60%) on your dashboard have been
                  updated automatically.
                </p>
              </div>
              <div
                className={`rounded-2xl border px-5 py-3 text-center ${
                  getScoreStyle(quiz.scorePercentage).badge
                }`}
              >
                <p className="text-3xl font-bold tabular-nums">
                  {quiz.scorePercentage}%
                </p>
                <p className="text-[11px] font-semibold">
                  {getScoreStyle(quiz.scorePercentage).label}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-[#0F172A]">
                  Was this AI grading accurate?
                </p>
                <p className="text-xs text-[#475569]">
                  Feedback is reviewed in the Admin Portal to keep grading fair.
                </p>
              </div>
              {feedbackSaved ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1.5 text-xs font-semibold text-[#006C49]">
                  <CheckCircle2 className="h-4 w-4" />
                  Feedback saved ({feedbackSaved === "accurate" ? "Yes" : "No"})
                </span>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={feedbackSaving}
                    onClick={() => handleFeedback("accurate")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#A7F3D0] bg-white px-3.5 py-2 text-xs font-semibold text-[#006C49] hover:bg-[#ECFDF5]"
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    Yes, Accurate
                  </button>
                  <button
                    type="button"
                    disabled={feedbackSaving}
                    onClick={() => handleFeedback("inaccurate")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#FECDD3] bg-white px-3.5 py-2 text-xs font-semibold text-[#BE123C] hover:bg-[#FFF1F2]"
                  >
                    <ThumbsDown className="h-3.5 w-3.5" />
                    No, Flag Issue
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4">
            {quiz.questions.map((item, idx) => (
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
                    <div className="text-sm text-[#0F172A] whitespace-pre-line">
                      {item.userAnswer ? (
                        <MathText text={item.userAnswer} />
                      ) : (
                        <span className="italic text-[#94A3B8]">
                          No answer submitted
                        </span>
                      )}
                    </div>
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
                    Step-by-Step AI Explanation
                  </p>
                  <div className="text-sm leading-relaxed text-[#334155]">
                    <MathText text={item.explanation} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Link
              href={`/dashboard/courses/${quiz.courseId}`}
              className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Course Analytics
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4338CA]"
            >
              <Sparkles className="h-4 w-4" />
              View Updated Mastery on Dashboard
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold mb-2">
              <span className="text-[#4F46E5] uppercase tracking-wide font-mono">
                Interactive Exam Session
              </span>
              <span className="text-[#0F172A] tabular-nums">
                {answeredCount} of {totalQ} Answered ({progressPct}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
              <div
                className="h-full rounded-full bg-[#4F46E5] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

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
                      {q.type === "MCQ" ? "Multiple Choice" : "Subjective / Short"}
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
                            name={`q-${idx}`}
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
                  <textarea
                    rows={4}
                    value={answers[idx] || ""}
                    onChange={(e) => handleAnswerChange(idx, e.target.value)}
                    disabled={submitting}
                    placeholder="Write your step-by-step solution or conceptual explanation..."
                    className="w-full rounded-xl border border-[#CBD5E1] bg-white p-3.5 text-sm leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20"
                  />
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-card sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[#475569]">
              Gemini AI evaluates your subjective answers using university marking
              rubrics and updates Weak Topics automatically (1 AI Credit).
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#4F46E5] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#4338CA] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Grading with Gemini AI...</span>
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
      )}
    </div>
  );
}
