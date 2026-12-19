"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  UploadCloud,
  FileText,
  Sparkles,
  Target,
  Search,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Pencil,
  X,
  BarChart3,
  HelpCircle,
} from "lucide-react";
import TopicChart from "@/components/TopicChart";
import LoadingSpinner from "@/components/LoadingSpinner";
import EmptyState from "@/components/EmptyState";
import MathText from "@/components/MathText";
import { useUser } from "@/components/UserContext";

const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["application/pdf", "image/jpeg", "image/jpg", "image/png"];

function getStatusBadge(status) {
  if (status === "analyzed") {
    return "bg-[#ECFDF5] text-[#006C49] border-[#A7F3D0]";
  }
  if (status === "failed") {
    return "bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]";
  }
  return "bg-[#EEF2FF] text-[#4F46E5] border-[#C7D2FE]";
}

function getTypeBadge(type) {
  switch (type) {
    case "MCQ":
      return "bg-[#EEF2FF] text-[#4F46E5]";
    case "Numerical":
      return "bg-[#FEF3C7] text-[#92400E]";
    case "Long":
      return "bg-[#ECFDF5] text-[#006C49]";
    default:
      return "bg-[#F1F5F9] text-[#334155]";
  }
}

export default function CourseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params?.id;
  const { updateAiQuota } = useUser();

  const [courseData, setCourseData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Upload state
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [examYear, setExamYear] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadStage, setUploadStage] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState("");

  // Questions bank state
  const [questions, setQuestions] = useState([]);
  const [availableTopics, setAvailableTopics] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [questionsError, setQuestionsError] = useState("");

  // Edit Course modal
  const [editOpen, setEditOpen] = useState(false);
  const [editCode, setEditCode] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editSemester, setEditSemester] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");

  // Quick Practice Quiz generator state
  const [quizTopic, setQuizTopic] = useState("all");
  const [generatingQuiz, setGeneratingQuiz] = useState(false);
  const [quizGenError, setQuizGenError] = useState("");

  const loadCourse = useCallback(async () => {
    if (!courseId) return;
    setError("");
    try {
      const res = await fetch(`/api/courses/${courseId}`, { cache: "no-store" });
      if (res.status === 404) {
        setError("Course not found or you do not have permission to view it.");
        setLoading(false);
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to load course details.");
      }
      const data = await res.json();
      setCourseData(data);
    } catch (err) {
      setError(err.message || "Unable to load course.");
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  const loadQuestions = useCallback(async () => {
    if (!courseId) return;
    setQuestionsLoading(true);
    setQuestionsError("");
    try {
      const qs = new URLSearchParams({
        courseId: String(courseId),
        page: String(page),
        limit: "10",
      });
      if (selectedTopic && selectedTopic !== "all") {
        qs.set("topic", selectedTopic);
      }
      if (activeSearch) {
        qs.set("search", activeSearch);
      }
      const res = await fetch(`/api/questions?${qs.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Unable to fetch questions.");
      }
      const data = await res.json();
      setQuestions(data.questions || []);
      setAvailableTopics(data.topics || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setQuestionsError(err.message || "Failed to load extracted questions.");
    } finally {
      setQuestionsLoading(false);
    }
  }, [courseId, page, selectedTopic, activeSearch]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  function validateAndPickFile(file) {
    setUploadError("");
    setUploadSuccess("");
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setUploadError("Only PDF, JPG, and PNG files are supported.");
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setUploadError("File exceeds the 5MB maximum size limit.");
      return;
    }
    setSelectedFile(file);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    validateAndPickFile(file);
  }

  async function handleUploadPaper(e) {
    e.preventDefault();
    if (!selectedFile || !courseId) {
      setUploadError("Please select a PDF, JPG, or PNG file first.");
      return;
    }

    setUploading(true);
    setUploadError("");
    setUploadSuccess("");
    setUploadStage("Uploading paper and extracting exam questions with Gemini AI...");

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("courseId", String(courseId));
      if (examYear.trim()) {
        formData.append("examYear", examYear.trim());
      }

      const res = await fetch("/api/papers/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json().catch(() => ({}));
      if (data.aiQuota) {
        updateAiQuota(data.aiQuota);
      }

      if (!res.ok) {
        setUploadError([data.error || "Failed to upload and analyze past paper.", data.errorName, data.debugError].filter(Boolean).join(" — "));
        return;
      }

      setUploadSuccess(
        data.message ||
          `Analyzed successfully! Extracted ${data.extractedCount || 0} questions.`
      );
      setSelectedFile(null);
      setExamYear("");
      if (fileInputRef.current) fileInputRef.current.value = "";

      setPage(1);
      await Promise.all([loadCourse(), loadQuestions()]);
    } catch {
      setUploadError("Network error while analyzing past paper. Please try again.");
    } finally {
      setUploading(false);
      setUploadStage("");
    }
  }

  function openEditModal() {
    if (!courseData?.course) return;
    setEditCode(courseData.course.code);
    setEditTitle(courseData.course.title);
    setEditSemester(courseData.course.semester || "");
    setEditError("");
    setEditOpen(true);
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    setSavingEdit(true);
    setEditError("");
    try {
      const res = await fetch(`/api/courses/${courseId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: editCode,
          title: editTitle,
          semester: editSemester,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error || "Could not update course.");
        setSavingEdit(false);
        return;
      }
      setEditOpen(false);
      await loadCourse();
    } catch {
      setEditError("Network error while saving course.");
    } finally {
      setSavingEdit(false);
    }
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    setPage(1);
    setActiveSearch(searchInput.trim());
  }

  async function handleQuickGenerateQuiz() {
    if (!courseId || !courseData?.summary?.questionCount) return;
    setGeneratingQuiz(true);
    setQuizGenError("");
    try {
      const res = await fetch("/api/quizzes/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: String(courseId),
          topic: quizTopic === "all" ? "" : quizTopic,
          focusMode: "high-yield",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.aiQuota) {
        updateAiQuota(data.aiQuota);
      }
      if (!res.ok || !data.quizId) {
        setQuizGenError(data.error || "Unable to generate practice quiz right now.");
        setGeneratingQuiz(false);
        return;
      }
      router.push(`/dashboard/quizzes/${data.quizId}`);
    } catch {
      setQuizGenError("Network error while generating practice quiz. Please try again.");
      setGeneratingQuiz(false);
    }
  }

  if (loading) {
    return <LoadingSpinner fullScreen label="Loading course analytics..." />;
  }

  if (error || !courseData?.course) {
    return (
      <div className="space-y-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#475569] hover:text-[#4F46E5]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
        <div className="rounded-xl border border-[#FECDD3] bg-[#FFF1F2] p-6 text-sm text-[#BE123C]">
          <p className="font-semibold">{error || "Course not found."}</p>
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="mt-3 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#BE123C] border border-[#FECDD3] hover:bg-[#FFE4E6]"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const { course, summary, papers, topics, weakTopics } = courseData;
  const hasQuestions = (summary?.questionCount || 0) > 0;

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#4F46E5] mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Dashboard</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-md bg-[#EEF2FF] px-2.5 py-1 font-mono text-xs font-bold text-[#4F46E5]">
              {course.code}
            </span>
            {course.semester && (
              <span className="rounded-md bg-[#F1F5F9] px-2.5 py-1 text-xs font-medium text-[#475569]">
                {course.semester}
              </span>
            )}
            <button
              type="button"
              onClick={openEditModal}
              className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-xs font-medium text-[#475569] hover:border-[#CBD5E1] hover:text-[#0F172A]"
            >
              <Pencil className="h-3 w-3" />
              Edit
            </button>
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0F172A]">
            {course.title}
          </h2>
        </div>

        {/* Quiz Action Bar */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <Link
            href={
              hasQuestions
                ? `/dashboard/courses/${course.id}/quiz?mode=weak-topics`
                : "#"
            }
            aria-disabled={!hasQuestions}
            onClick={(e) => {
              if (!hasQuestions) e.preventDefault();
            }}
            className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors ${
              hasQuestions
                ? "border-[#FECDD3] bg-[#FFF1F2] text-[#BE123C] hover:bg-[#FFE4E6]"
                : "cursor-not-allowed border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8]"
            }`}
          >
            <Target className="h-4 w-4" />
            <span>Practice Weak Topics</span>
            {weakTopics.length > 0 && (
              <span className="rounded-full bg-[#F43F5E] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                {weakTopics.length}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Prominent Practice Quiz Generator Bar */}
      <section className="rounded-xl border border-[#C7D2FE] bg-gradient-to-r from-[#EEF2FF] via-white to-[#F8FAFC] p-5 shadow-card">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#4F46E5]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI Practice Exam Generator</span>
            </div>
            <h3 className="mt-1 text-base font-bold text-[#0F172A]">
              Generate a 5-Question Exam-Style Practice Quiz
            </h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              Grounded in your extracted past papers with MCQs, subjective problems,
              KaTeX math rendering, and step-by-step Gemini grading.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <select
              aria-label="Select quiz topic"
              value={quizTopic}
              onChange={(e) => setQuizTopic(e.target.value)}
              disabled={!hasQuestions || generatingQuiz}
              className="rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm font-medium text-[#0F172A] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 disabled:opacity-50"
            >
              <option value="all">All Topics (High-Yield Mix)</option>
              {(topics || []).map((t) => (
                <option key={t.topic} value={t.topic}>
                  {t.topic} ({t.count} Qs)
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleQuickGenerateQuiz}
              disabled={!hasQuestions || generatingQuiz}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {generatingQuiz ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Generating Quiz...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>✨ Generate Practice Quiz (1 AI Credit)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {quizGenError && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] p-3 text-xs text-[#BE123C]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{quizGenError}</span>
          </div>
        )}
      </section>

      {/* Course KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-card">
          <p className="text-xs font-semibold text-[#64748B]">Uploaded Papers</p>
          <p className="mt-1 text-2xl font-bold text-[#0F172A] tabular-nums">
            {summary?.paperCount || 0}
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-card">
          <p className="text-xs font-semibold text-[#64748B]">Extracted Questions</p>
          <p className="mt-1 text-2xl font-bold text-[#0F172A] tabular-nums">
            {summary?.questionCount || 0}
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-card">
          <p className="text-xs font-semibold text-[#64748B]">Syllabus Topics</p>
          <p className="mt-1 text-2xl font-bold text-[#0F172A] tabular-nums">
            {topics?.length || 0}
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-card">
          <p className="text-xs font-semibold text-[#64748B]">Course Accuracy</p>
          <p
            className={`mt-1 text-2xl font-bold tabular-nums ${
              summary?.averageAccuracy === null || summary?.averageAccuracy === undefined
                ? "text-[#0F172A]"
                : summary.averageAccuracy >= 75
                  ? "text-[#10B981]"
                  : summary.averageAccuracy >= 60
                    ? "text-[#F59E0B]"
                    : "text-[#F43F5E]"
            }`}
          >
            {summary?.averageAccuracy !== null && summary?.averageAccuracy !== undefined
              ? `${summary.averageAccuracy}%`
              : "—"}
          </p>
        </div>
      </div>

      {/* Upload Dropzone + Topic Weightage Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Upload Past Paper Card */}
        <section className="lg:col-span-5 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-card flex flex-col justify-between">
          <div>
            <h3 className="text-base font-semibold text-[#0F172A]">
              Upload Past Paper
            </h3>
            <p className="mt-1 text-xs text-[#475569]">
              PDF, JPG, or PNG up to 5MB. Gemini AI extracts every question and
              normalizes syllabus topics automatically.
            </p>

            {uploadError && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] p-3 text-xs text-[#BE123C]">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{uploadError}</span>
              </div>
            )}

            {uploadSuccess && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-xs text-[#006C49]">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{uploadSuccess}</span>
              </div>
            )}

            <form onSubmit={handleUploadPaper} className="mt-4 space-y-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                onClick={() => !uploading && fileInputRef.current?.click()}
                className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
                  dragActive
                    ? "border-[#4F46E5] bg-[#EEF2FF]/70"
                    : "border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#4F46E5]/60"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  onChange={(e) => validateAndPickFile(e.target.files?.[0])}
                  className="hidden"
                  disabled={uploading}
                />
                <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl bg-white border border-[#E2E8F0] text-[#4F46E5] shadow-sm">
                  <UploadCloud className="h-5 w-5" />
                </div>
                {selectedFile ? (
                  <div>
                    <p className="truncate text-sm font-semibold text-[#0F172A]">
                      {selectedFile.name}
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B] tabular-nums">
                      {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB &middot; Click
                      to change file
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">
                      Drop past paper here or click to browse
                    </p>
                    <p className="mt-1 text-xs text-[#64748B]">
                      Supports PDF, JPG, PNG (Max 5MB)
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="exam-year"
                  className="block text-xs font-semibold text-[#0F172A] mb-1.5"
                >
                  Exam Year (Optional — AI auto-detects if blank)
                </label>
                <input
                  id="exam-year"
                  type="text"
                  value={examYear}
                  onChange={(e) => setExamYear(e.target.value)}
                  disabled={uploading}
                  placeholder="e.g., 2024 or Fall 2023"
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20"
                />
              </div>

              {uploading && (
                <div className="rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] p-3.5">
                  <div className="flex items-center gap-2.5 text-xs font-semibold text-[#4F46E5]">
                    <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                    <span>{uploadStage}</span>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#C7D2FE]">
                    <div className="h-full w-2/3 animate-pulse rounded-full bg-[#4F46E5]" />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={uploading || !selectedFile}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#4F46E5] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4338CA] disabled:opacity-50"
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Analyzing Paper...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Upload &amp; Analyze Paper (1 AI Credit)</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Uploaded Papers List */}
          {papers && papers.length > 0 && (
            <div className="mt-6 border-t border-[#E2E8F0] pt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B] mb-2.5">
                Recent Papers ({papers.length})
              </p>
              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {papers.map((paper) => (
                  <div
                    key={paper.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <FileText className="h-3.5 w-3.5 text-[#4F46E5] shrink-0" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#0F172A]">
                          {paper.fileName}
                        </p>
                        <p className="text-[11px] text-[#64748B] tabular-nums">
                          {paper.examYear} &middot; {paper.extractedCount} Qs
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${getStatusBadge(
                          paper.status
                        )}`}
                      >
                        {paper.status}
                      </span>
                      <a
                        href={paper.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#64748B] hover:text-[#4F46E5]"
                        title="Open uploaded paper"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Topic Frequency & Exam Weightage Chart */}
        <section className="lg:col-span-7 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-card">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-semibold text-[#0F172A]">
                Topic Frequency &amp; Exam Weightage
              </h3>
              <p className="text-xs text-[#475569]">
                Most frequently tested syllabus topics across all uploaded papers in{" "}
                {course.code}.
              </p>
            </div>
          </div>

          {topics && topics.length > 0 ? (
            <TopicChart data={topics} />
          ) : (
            <EmptyState
              icon={BarChart3}
              title="No topic analytics yet"
              description="Upload your first past paper on the left to visualize exam topic frequencies and weightage."
            />
          )}
        </section>
      </div>

      {/* Extracted Questions Bank */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-card space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-base font-semibold text-[#0F172A]">
              Extracted Past-Paper Question Bank
            </h3>
            <p className="text-xs text-[#475569] tabular-nums">
              {pagination.total} question{pagination.total === 1 ? "" : "s"} indexed
              from {course.code} past exams.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search questions or year..."
                className="w-full sm:w-60 rounded-lg border border-[#CBD5E1] bg-white pl-9 pr-3 py-2 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20"
              />
            </form>

            <select
              value={selectedTopic}
              onChange={(e) => {
                setSelectedTopic(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by syllabus topic"
              className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20"
            >
              <option value="all">All Topics ({availableTopics.length})</option>
              {availableTopics.map((topic) => (
                <option key={topic} value={topic}>
                  {topic}
                </option>
              ))}
            </select>
          </div>
        </div>

        {questionsError && (
          <div className="flex items-center gap-2 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] p-3 text-xs text-[#BE123C]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{questionsError}</span>
          </div>
        )}

        {questionsLoading ? (
          <div className="py-10">
            <LoadingSpinner label="Loading extracted questions..." />
          </div>
        ) : questions.length === 0 ? (
          <EmptyState
            icon={HelpCircle}
            title={
              activeSearch || selectedTopic !== "all"
                ? "No matching questions found"
                : "No extracted questions yet"
            }
            description={
              activeSearch || selectedTopic !== "all"
                ? "Try clearing your search query or switching to All Topics."
                : "Upload a past exam paper above to extract and organize real exam questions here."
            }
            actionLabel={
              activeSearch || selectedTopic !== "all" ? "Reset Filters" : undefined
            }
            onAction={
              activeSearch || selectedTopic !== "all"
                ? () => {
                    setSearchInput("");
                    setActiveSearch("");
                    setSelectedTopic("all");
                    setPage(1);
                  }
                : undefined
            }
          />
        ) : (
          <div className="space-y-3">
            {questions.map((q) => (
              <div
                key={q.id}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/60 p-4 transition-colors hover:border-[#CBD5E1]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-xs font-semibold text-[#4F46E5]">
                      {q.topic}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getTypeBadge(
                        q.questionType
                      )}`}
                    >
                      {q.questionType}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-xs text-[#64748B] tabular-nums">
                    <span>{q.marks} Marks</span>
                    <span>&middot;</span>
                    <span>Year: {q.examYear}</span>
                  </div>
                </div>
                <div className="text-sm leading-relaxed text-[#0F172A] whitespace-pre-line">
                  <MathText text={q.text} />
                </div>
              </div>
            ))}

            {/* Pagination Controls */}
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-4">
                <p className="text-xs text-[#64748B] tabular-nums">
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total}{" "}
                  total)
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
                    disabled={page >= pagination.totalPages}
                    onClick={() =>
                      setPage((p) => Math.min(pagination.totalPages, p + 1))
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
        )}
      </section>

      {/* Edit Course Modal */}
      {editOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
              <h3 className="text-lg font-bold text-[#0F172A]">Edit Course</h3>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#F1F5F9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {editError && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] p-3 text-xs text-[#BE123C]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{editError}</span>
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">
                  Course Code
                </label>
                <input
                  type="text"
                  required
                  value={editCode}
                  onChange={(e) => setEditCode(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">
                  Course Title
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">
                  Semester
                </label>
                <input
                  type="text"
                  value={editSemester}
                  onChange={(e) => setEditSemester(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-sm font-semibold text-[#475569] hover:bg-[#F8FAFC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4338CA] disabled:opacity-60"
                >
                  {savingEdit && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
