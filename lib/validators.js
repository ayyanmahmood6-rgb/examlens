import { z } from "zod";

export const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(100, "Name must be at most 100 characters."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password is too long."),
  targetProgram: z
    .string()
    .trim()
    .min(2, "Target program must be at least 2 characters.")
    .max(120, "Target program is too long.")
    .optional()
    .default("BS Computer Science"),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(100, "Name must be at most 100 characters."),
  targetProgram: z
    .string()
    .trim()
    .min(2, "Target program must be at least 2 characters.")
    .max(120, "Target program is too long."),
});

export const createCourseSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Course code is required (e.g., CS-301).")
    .max(30, "Course code is too long."),
  title: z
    .string()
    .trim()
    .min(2, "Course title is required.")
    .max(150, "Course title is too long."),
  semester: z
    .string()
    .trim()
    .max(60, "Semester label is too long.")
    .optional()
    .default(""),
});

export const updateCourseSchema = z
  .object({
    code: z.string().trim().min(2).max(30).optional(),
    title: z.string().trim().min(2).max(150).optional(),
    semester: z.string().trim().max(60).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update.",
  });

export const paperUploadMetaSchema = z.object({
  courseId: z.string().regex(objectIdRegex, "Invalid course ID."),
  examYear: z
    .string()
    .trim()
    .max(20, "Exam year is too long.")
    .optional()
    .default(""),
});

export const generateQuizSchema = z.object({
  courseId: z.string().regex(objectIdRegex, "Invalid course ID."),
  focusMode: z
    .enum(["high-yield", "weak-topics", "general"])
    .optional()
    .default("high-yield"),
  specificTopic: z.string().trim().max(120).optional().default(""),
  topic: z.string().trim().max(120).optional().default(""),
});

export const submitSavedQuizSchema = z.object({
  answers: z.array(z.string()).min(1).max(20),
});

export const adminUserActionSchema = z.object({
  action: z.enum(["toggle_role", "reset_credits", "toggle_active"]),
});

export const submittedQuizQuestionSchema = z.object({
  questionText: z.string().min(1),
  topic: z.string().min(1),
  type: z.enum(["MCQ", "Short"]),
  options: z.array(z.string()).default([]),
  correctAnswer: z.string().min(1),
  maxScore: z.number().positive(),
  explanation: z.string().optional().default(""),
});

export const submitQuizSchema = z.object({
  courseId: z.string().regex(objectIdRegex, "Invalid course ID."),
  focusMode: z
    .enum(["high-yield", "weak-topics", "general"])
    .optional()
    .default("general"),
  questions: z.array(submittedQuizQuestionSchema).min(1).max(20),
  answers: z.array(z.string()).min(1).max(20),
});

export const quizFeedbackSchema = z.object({
  feedback: z.enum(["accurate", "inaccurate"]),
});

// ==========================================
// AI Structured JSON Output Schemas
// ==========================================

export const aiExtractedQuestionSchema = z.object({
  text: z.string().trim().min(5),
  topic: z.string().trim().min(2).max(100),
  marks: z.coerce.number().int().min(1).max(100).catch(5),
  questionType: z.enum(["MCQ", "Short", "Numerical", "Long"]).catch("Short"),
  examYear: z.string().trim().min(1).max(20).catch("Unknown"),
});

export const aiExtractedPaperSchema = z.object({
  examYear: z.string().trim().optional().default("Unknown"),
  questions: z.array(aiExtractedQuestionSchema).min(1, "No questions were extracted from the paper."),
});

export const aiGeneratedQuestionSchema = z
  .object({
    questionText: z.string().trim().min(8),
    topic: z.string().trim().min(2).max(100),
    type: z.enum(["MCQ", "Short"]),
    options: z.array(z.string().trim().min(1)).default([]),
    correctAnswer: z.string().trim().min(1),
    maxScore: z.coerce.number().positive().catch(2),
    explanation: z.string().trim().min(5),
  })
  .superRefine((q, ctx) => {
    if (q.type === "MCQ" && q.options.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "MCQ question must provide options.",
      });
    }
  });

export const aiGeneratedQuizSchema = z.object({
  questions: z.array(aiGeneratedQuestionSchema).min(1).max(10),
});

export const aiGradeItemSchema = z.object({
  index: z.coerce.number().int().min(0),
  score: z.coerce.number().min(0),
  isCorrect: z.boolean(),
  explanation: z.string().trim().min(3),
});

export const aiGradingResultSchema = z.object({
  grades: z.array(aiGradeItemSchema),
});

export function formatZodError(error) {
  if (!error?.issues?.length) {
    return "Invalid input provided.";
  }
  return error.issues.map((issue) => issue.message).join(" ");
}
