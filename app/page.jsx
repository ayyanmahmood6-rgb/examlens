import React from "react";
import Link from "next/link";
import {
  FileUp,
  BarChart3,
  Target,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  BookOpen,
} from "lucide-react";
import ExamLensLogo from "@/components/ExamLensLogo";

const WORKFLOW_STEPS = [
  {
    step: "01",
    icon: FileUp,
    title: "Upload Past Papers",
    description:
      "Drop PDFs or photos of previous midterms and finals. Gemini AI extracts every question, estimates marks, and normalizes syllabus topics automatically.",
  },
  {
    step: "02",
    icon: BarChart3,
    title: "See Topic Weightage",
    description:
      "Visualize exact exam frequency across years. Instantly spot which chapters professors test every semester and which ones carry the most marks.",
  },
  {
    step: "03",
    icon: Target,
    title: "Practice Weak Topics",
    description:
      "Generate exam-authentic 5-question drills modeled on your real papers, get AI rubric grading on short answers, and target topics under 60% mastery.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/">
            <ExamLensLogo size="md" showBadge />
          </Link>
          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/login"
              className="rounded-lg px-3.5 py-2 text-sm font-semibold text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
            >
              Log In
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#4338CA]"
            >
              <span>Get Started</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 pt-14 pb-16 sm:px-6 lg:px-8 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E2DFFF] bg-[#EEF2FF] px-3.5 py-1 text-xs font-semibold text-[#4F46E5]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>AI-Powered University Past-Paper Analyzer</span>
              </div>

              <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#0F172A] sm:text-5xl sm:leading-[1.12]">
                Study what actually shows up on{" "}
                <span className="text-[#4F46E5]">your university exams.</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#475569] sm:text-lg">
                Upload past exam papers in seconds. ExamLens extracts every question,
                maps syllabus topic weightages, generates professor-style practice
                quizzes, and grades your conceptual answers with transparent rubrics.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#4F46E5] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#4338CA]"
                >
                  <span>Start Analyzing Papers Free</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-6 py-3 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
                >
                  <span>Sign In to Dashboard</span>
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#475569]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                  PDF, JPG &amp; PNG Support
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#4F46E5]" />
                  Private Per-Student Bank
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4 text-[#F59E0B]" />
                  Rubric-Based AI Grading
                </span>
              </div>
            </div>

            {/* Clean Visual Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-card">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
                  <div>
                    <span className="font-mono text-xs font-semibold text-[#4F46E5]">
                      CS-301 &middot; WORKFLOW PREVIEW
                    </span>
                    <h2 className="mt-0.5 text-base font-bold text-[#0F172A]">
                      Operating Systems — Topic Weightage
                    </h2>
                  </div>
                  <span className="rounded-full bg-[#ECFDF5] px-2.5 py-1 text-xs font-semibold text-[#006C49]">
                    Exam Ready
                  </span>
                </div>

                <div className="mt-5 space-y-4">
                  {[
                    {
                      topic: "CPU Scheduling",
                      weight: "32%",
                      width: "88%",
                      bar: "bg-[#10B981]",
                      tag: "Strong · 84%",
                      tagStyle: "bg-[#ECFDF5] text-[#006C49]",
                    },
                    {
                      topic: "Memory Management",
                      weight: "26%",
                      width: "72%",
                      bar: "bg-[#F59E0B]",
                      tag: "Moderate · 68%",
                      tagStyle: "bg-[#FEF3C7] text-[#92400E]",
                    },
                    {
                      topic: "Deadlocks & Banker's Algo",
                      weight: "24%",
                      width: "66%",
                      bar: "bg-[#F43F5E]",
                      tag: "Weak · 45%",
                      tagStyle: "bg-[#FFE4E6] text-[#BE123C]",
                    },
                    {
                      topic: "Process Synchronization",
                      weight: "18%",
                      width: "50%",
                      bar: "bg-[#4F46E5]",
                      tag: "High-Yield",
                      tagStyle: "bg-[#EEF2FF] text-[#4F46E5]",
                    },
                  ].map((row) => (
                    <div key={row.topic}>
                      <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                        <span className="font-semibold text-[#0F172A] truncate">
                          {row.topic}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-[#475569] tabular-nums">
                            {row.weight}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${row.tagStyle}`}
                          >
                            {row.tag}
                          </span>
                        </div>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${row.bar}`}
                          style={{ width: row.width }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-6 rounded-xl border border-[#FECDD3] bg-[#FFF1F2] p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#BE123C]">
                      Weak Topic Detected: Deadlocks
                    </p>
                    <p className="text-[11px] text-[#9F1239] mt-0.5">
                      24% exam weightage &middot; Needs focused practice
                    </p>
                  </div>
                  <Link
                    href="/register"
                    className="shrink-0 rounded-full bg-[#F43F5E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#E11D48]"
                  >
                    Drill Topic
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3-Step Visual Workflow */}
        <section className="border-t border-[#E2E8F0] bg-white py-16 lg:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">
                How ExamLens Works
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                From raw past papers to targeted exam mastery in 3 steps
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              {WORKFLOW_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 transition-colors hover:border-[#C7D2FE]"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#4F46E5] text-white">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-mono text-sm font-bold text-[#94A3B8]">
                        STEP {item.step}
                      </span>
                    </div>
                    <h3 className="mt-5 text-lg font-semibold text-[#0F172A]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E2E8F0] bg-[#F8FAFC] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <ExamLensLogo size="sm" />
          <p className="text-xs text-[#64748B]">
            Built for university students preparing smarter with past-paper intelligence.
          </p>
        </div>
      </footer>
    </div>
  );
}
