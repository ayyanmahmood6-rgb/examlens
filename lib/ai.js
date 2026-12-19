import { GoogleGenAI } from "@google/genai";
import {
  EXTRACT_PAPER_SYSTEM_PROMPT,
  GENERATE_QUIZ_SYSTEM_PROMPT,
  GRADE_QUIZ_SYSTEM_PROMPT,
} from "@/lib/prompts";
import {
  aiExtractedPaperSchema,
  aiGeneratedQuizSchema,
  aiGradingResultSchema,
} from "@/lib/validators";

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not configured.");
  }
  return new GoogleGenAI({ apiKey });
}

function getModelName() {
  return "gemini-2.5-flash";
}

export function extractJsonFromText(rawText) {
  if (!rawText || typeof rawText !== "string") {
    throw new Error("Empty response received from AI model.");
  }

  let cleaned = rawText.trim();

  // Strip markdown code fences if present
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  }

  // Isolate outermost JSON object if extra commentary slipped in
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  return JSON.parse(cleaned);
}

async function generateStructuredJson({
  contents,
  systemInstruction,
  schema,
  temperature = 0.2,
  maxRetries = 1,
}) {
  const ai = getAiClient();
  const model = getModelName();

  let currentContents = contents;
  let lastError = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const response = await ai.models.generateContent({
      model,
      contents: currentContents,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        temperature,
      },
    });

    const rawText = response?.text || "";
    try {
      const parsed = extractJsonFromText(rawText);
      const validated = schema.safeParse(parsed);
      if (validated.success) {
        return validated.data;
      }
      lastError = new Error(
        `AI output failed validation: ${validated.error.issues
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join("; ")}`
      );
    } catch (err) {
      lastError = err;
    }

    if (attempt < maxRetries) {
      // Retry once with explicit repair guidance
      const baseParts = Array.isArray(contents) ? contents : [{ role: "user", parts: [{ text: String(contents) }] }];
      currentContents = [
        ...baseParts,
        {
          role: "model",
          parts: [{ text: rawText || "{}" }],
        },
        {
          role: "user",
          parts: [
            {
              text: `Your previous output could not be parsed or failed schema validation (${lastError?.message || "Invalid JSON"}). Return ONLY a single valid JSON object strictly conforming to the requested schema with no markdown fences.`,
            },
          ],
        },
      ];
    }
  }

  throw new Error(
    "The AI service returned an unreadable response. Please try again in a moment."
  );
}

/**
 * Step 1: Past-Paper Extraction
 * Sends the uploaded PDF or image buffer (inline base64) to Gemini and returns validated questions.
 */
export async function extractQuestionsFromPaper({
  buffer,
  mimeType,
  courseCode,
  courseTitle,
  fallbackExamYear = "",
}) {
  const userPrompt = [
    `Course: ${courseCode} - ${courseTitle}`,
    fallbackExamYear
      ? `User-provided Exam Year hint: ${fallbackExamYear} (use this if no year is clearly printed on the document).`
      : `Detect the exam year from the paper header, or use "Unknown" if absent.`,
    "Extract every exam question cleanly and categorize each with a standardized syllabus topic, marks, questionType, and examYear.",
  ].join("\n");

  const contents = [
    {
      role: "user",
      parts: [
        {
          inlineData: {
            mimeType,
            data: buffer.toString("base64"),
          },
        },
        { text: userPrompt },
      ],
    },
  ];

  const data = await generateStructuredJson({
    contents,
    systemInstruction: EXTRACT_PAPER_SYSTEM_PROMPT,
    schema: aiExtractedPaperSchema,
    temperature: 0.15,
    maxRetries: 1,
  });

  const resolvedPaperYear =
    fallbackExamYear?.trim() ||
    (data.examYear && data.examYear !== "Unknown" ? data.examYear : "") ||
    data.questions.find((q) => q.examYear && q.examYear !== "Unknown")?.examYear ||
    "Unknown";

  const normalizedQuestions = data.questions.map((q) => ({
    text: q.text.trim(),
    topic: q.topic.trim(),
    marks: Number.isFinite(q.marks) && q.marks > 0 ? Math.round(q.marks) : 5,
    questionType: q.questionType,
    examYear:
      q.examYear && q.examYear !== "Unknown" ? q.examYear : resolvedPaperYear,
  }));

  return {
    examYear: resolvedPaperYear,
    questions: normalizedQuestions,
  };
}

/**
 * Step 2: Targeted Practice Quiz Generation
 * Generates 5 exam-authentic questions (3 MCQs + 2 Short) grounded in real extracted past-paper questions.
 */
export async function generatePracticeQuiz({
  courseCode,
  courseTitle,
  focusMode = "high-yield",
  specificTopic = "",
  sampleQuestions = [],
  weakTopics = [],
  highYieldTopics = [],
}) {
  const focusDescription = specificTopic
    ? `Focus specifically on the topic "${specificTopic}".`
    : focusMode === "weak-topics" && weakTopics.length > 0
      ? `Prioritize the student's weak topics (below 60% accuracy): ${weakTopics.join(", ")}.`
      : focusMode === "high-yield" && highYieldTopics.length > 0
        ? `Prioritize the highest-frequency exam topics: ${highYieldTopics.join(", ")}.`
        : "Cover a balanced mix of core syllabus topics from the past papers.";

  const formattedSamples = sampleQuestions
    .slice(0, 25)
    .map(
      (q, idx) =>
        `${idx + 1}. [Topic: ${q.topic} | Type: ${q.questionType} | Marks: ${q.marks} | Year: ${q.examYear}] ${q.text}`
    )
    .join("\n");

  const userPrompt = [
    `Course: ${courseCode} - ${courseTitle}`,
    `Focus Mode: ${focusMode}`,
    `Directive: ${focusDescription}`,
    "",
    "Reference Past-Paper Questions from this course:",
    formattedSamples,
    "",
    "Generate EXACTLY 5 new exam-authentic practice questions (3 MCQs with 4 options each and maxScore 2, followed by 2 Short/Conceptual questions with maxScore 5) matching the professor's rigor and style.",
  ].join("\n");

  const data = await generateStructuredJson({
    contents: [{ role: "user", parts: [{ text: userPrompt }] }],
    systemInstruction: GENERATE_QUIZ_SYSTEM_PROMPT,
    schema: aiGeneratedQuizSchema,
    temperature: 0.4,
    maxRetries: 1,
  });

  // Normalize options & MCQ answer matching
  const normalizedQuestions = data.questions.slice(0, 5).map((q) => {
    if (q.type === "MCQ") {
      const options = q.options.slice(0, 4);
      const exactMatch = options.find(
        (opt) => opt.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase()
      );
      return {
        questionText: q.questionText,
        topic: q.topic,
        type: "MCQ",
        options,
        correctAnswer: exactMatch || options[0] || q.correctAnswer,
        maxScore: 2,
        explanation: q.explanation,
      };
    }
    return {
      questionText: q.questionText,
      topic: q.topic,
      type: "Short",
      options: [],
      correctAnswer: q.correctAnswer,
      maxScore: 5,
      explanation: q.explanation,
    };
  });

  return normalizedQuestions;
}

/**
 * Step 3: AI Answer Grading
 * Auto-grades MCQs deterministically and grades Short/Conceptual answers via a single structured Gemini call.
 */
export async function gradeQuizAttempt({ courseTitle, questions, answers }) {
  const gradedItems = questions.map((q, index) => {
    const userAnswer = String(answers[index] ?? "").trim();
    const maxScore = Number(q.maxScore || (q.type === "MCQ" ? 2 : 5));

    if (q.type === "MCQ") {
      const isCorrect =
        userAnswer.length > 0 &&
        userAnswer.toLowerCase() === String(q.correctAnswer || "").trim().toLowerCase();
      return {
        questionText: q.questionText,
        topic: q.topic,
        type: "MCQ",
        options: Array.isArray(q.options) ? q.options : [],
        correctAnswer: q.correctAnswer,
        userAnswer,
        isCorrect,
        score: isCorrect ? maxScore : 0,
        maxScore,
        explanation: q.explanation || (isCorrect ? "Correct selection." : `The correct answer is: ${q.correctAnswer}`),
      };
    }

    return {
      questionText: q.questionText,
      topic: q.topic,
      type: "Short",
      options: [],
      correctAnswer: q.correctAnswer,
      userAnswer,
      isCorrect: false,
      score: 0,
      maxScore,
      explanation: q.explanation || "",
      _needsAiGrading: true,
      _index: index,
    };
  });

  const shortItemsToGrade = gradedItems.filter((item) => item._needsAiGrading);

  if (shortItemsToGrade.length > 0) {
    const gradingPayload = shortItemsToGrade.map((item) => ({
      index: item._index,
      topic: item.topic,
      questionText: item.questionText,
      modelAnswer: item.correctAnswer,
      markingRubric: item.explanation,
      maxScore: item.maxScore,
      studentAnswer: item.userAnswer || "(No answer submitted)",
    }));

    const userPrompt = [
      `Course: ${courseTitle}`,
      "Grade each student short-answer response below fairly according to the model answer and marking rubric:",
      JSON.stringify(gradingPayload, null, 2),
    ].join("\n\n");

    const aiGrades = await generateStructuredJson({
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      systemInstruction: GRADE_QUIZ_SYSTEM_PROMPT,
      schema: aiGradingResultSchema,
      temperature: 0.1,
      maxRetries: 1,
    });

    const gradeMap = new Map(aiGrades.grades.map((g) => [g.index, g]));

    for (const item of shortItemsToGrade) {
      const grade = gradeMap.get(item._index);
      if (grade) {
        const clampedScore = Math.max(
          0,
          Math.min(item.maxScore, Math.round(grade.score * 2) / 2)
        );
        const isBlank = !item.userAnswer;
        item.score = isBlank ? 0 : clampedScore;
        item.isCorrect = !isBlank && (grade.isCorrect || item.score >= item.maxScore * 0.6);
        item.explanation = grade.explanation;
      } else {
        item.score = 0;
        item.isCorrect = false;
        item.explanation = item.userAnswer
          ? "Could not evaluate this answer automatically. Compare with the reference answer above."
          : "No answer was submitted. Review the reference answer to master this topic.";
      }
    }
  }

  const finalQuestions = gradedItems.map(({ _needsAiGrading, _index, ...clean }) => clean);
  const totalScore = finalQuestions.reduce((sum, q) => sum + q.score, 0);
  const maxTotalScore = finalQuestions.reduce((sum, q) => sum + q.maxScore, 0);
  const scorePercentage =
    maxTotalScore > 0 ? Math.round((totalScore / maxTotalScore) * 100) : 0;

  return {
    questions: finalQuestions,
    totalScore: Math.round(totalScore * 10) / 10,
    maxTotalScore,
    scorePercentage,
  };
}
