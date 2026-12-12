# ExamLens — System Design Document

## 1. Overview
**ExamLens** is an AI-powered university past-paper analyzer and exam preparation platform built with Next.js (App Router, JavaScript), Tailwind CSS, MongoDB (Mongoose), Zod, Cloudinary, and Google Gemini AI (`@google/genai`), designed for serverless deployment on Vercel.

Students organize their subjects into Courses, upload past exam papers (PDF, JPG, PNG), automatically extract and categorize questions into standardized syllabus topics, visualize exam topic weightages, generate professor-style practice quizzes targeting high-yield or weak topics (<60% accuracy), and receive transparent rubric-based AI grading on conceptual short answers.

---

## 2. User Stories

1. **Account & Security**
   - As a university student, I can register and sign in with my email and password so my past papers, extracted question bank, and quiz performance stay strictly private.
   - As a student, my session persists across page reloads via an HTTP-only signed JWT cookie, and unauthenticated visitors to `/dashboard/*` are redirected to `/login`.
2. **Course Organization**
   - As a student, I can create, edit, and delete university courses (code, title, semester), with deleting a course cascading cleanly to its papers, questions, and quiz attempts.
3. **Past-Paper Upload & Multimodal AI Extraction**
   - As a student, I can upload a PDF, JPG, or PNG past paper (up to 5MB) to a course and see Gemini AI automatically extract each exam question, normalize its syllabus topic, estimate marks, classify question type (`MCQ`, `Short`, `Numerical`, `Long`), and detect the exam year.
4. **Topic Weightage Analytics & Question Bank**
   - As a student, I can inspect a horizontal bar chart showing topic frequency and exam weightage across all uploaded papers in a course, color-coded by my quiz accuracy (`>=75%` Emerald, `60–74%` Amber, `<60%` Rose).
   - As a student, I can search, filter by syllabus topic, and paginate through all extracted past-paper questions.
5. **Targeted Practice Quizzes & AI Rubric Grading**
   - As a student, I can generate a 5-question practice quiz (3 MCQs + 2 Short conceptual questions) grounded in up to 25 of my real past-paper questions, targeting either high-yield topics, weak topics (`<60%` accuracy), or a specific syllabus topic.
   - As a student, my MCQs are graded deterministically and my Short answers are graded in a single structured Gemini AI call with fair partial credit and rubric explanations.
   - As a student, I can rate whether the AI grading was accurate (`Yes` / `No`) to track grading quality.
6. **Weak Topics Alert, History, & Daily AI Quota**
   - As a student, I see a Weak Topics Alert panel on my main dashboard flagging any topic below 60% accuracy with a direct "Practice Now" button.
   - As a student, I can review paginated history of all uploaded papers and past quiz attempts (with expandable question-by-question reviews) and update my profile/target program.
   - To protect AI usage costs, each user is limited to 15 AI operations per UTC calendar day, displayed live in the sidebar.

---

## 3. System Architecture

```mermaid
flowchart LR
    Browser["Next.js Client UI (React + Tailwind + Recharts)"]
    Middleware["Edge Middleware (jose JWT verification)"]
    API["Next.js App Router API Routes (Zod + Strict userId Auth)"]
    Mongo[("MongoDB Atlas (Mongoose cached connection)")]
    Cloud["Cloudinary (PDF/Image Storage)"]
    Gemini["Google Gemini API (@google/genai)"]

    Browser --> Middleware
    Middleware --> API
    API --> Mongo
    API --> Cloud
    API --> Gemini
```

### AI 3-Stage Pipeline (`lib/ai.js` & `lib/prompts.js`)
1. **Stage 1 — Past-Paper Extraction (`extractQuestionsFromPaper`)**:
   - Sends raw file buffer as inline base64 to Gemini with `EXTRACT_PAPER_SYSTEM_PROMPT` (`responseMimeType: "application/json"`).
   - Parses JSON with fence-stripping extractor and validates against `aiExtractedPaperSchema` (Zod). Retries once with a repair prompt if parsing or validation fails.
2. **Stage 2 — Targeted Practice Quiz Generation (`generatePracticeQuiz`)**:
   - Queries up to 25 extracted `Question` records for the course (prioritizing topics `<60%` accuracy when `focusMode === "weak-topics"`, or highest-frequency topics when `focusMode === "high-yield"`).
   - Generates 3 MCQs (4 options, 2 marks each) + 2 Short conceptual questions (5 marks each) with reference answers and marking rubrics, validated with `aiGeneratedQuizSchema`.
3. **Stage 3 — Hybrid Quiz Grading (`gradeQuizAttempt`)**:
   - Auto-grades MCQs deterministically on the server.
   - Sends all Short/Conceptual responses + model answers + rubrics in a single structured Gemini call, validates with `aiGradingResultSchema`, computes `totalScore`, `maxTotalScore`, and `scorePercentage`, and persists `QuizAttempt`.

---

## 4. MongoDB Schema (Mongoose)

| Collection | Key Fields | Indexes & Relationships |
| --- | --- | --- |
| **User** | `name`, `email` (unique, lowercase), `passwordHash` (bcryptjs cost 12), `targetProgram`, `dailyAiCount`, `lastAiReset`, `createdAt` | Unique index on `email` |
| **Course** | `userId`, `code`, `title`, `semester`, `createdAt` | Indexed on `userId`, `(userId, createdAt)` |
| **Paper** | `userId`, `courseId`, `fileName`, `fileUrl`, `examYear`, `status` (`processing` \| `analyzed` \| `failed`), `extractedCount`, `createdAt` | Indexed on `userId`, `courseId`, `(userId, courseId, createdAt)` |
| **Question** | `userId`, `courseId`, `paperId`, `text`, `topic`, `marks`, `questionType` (`MCQ` \| `Short` \| `Numerical` \| `Long`), `examYear`, `createdAt` | Indexed on `userId`, `courseId`, `paperId`, `topic`, `(userId, courseId, topic)` |
| **QuizAttempt** | `userId`, `courseId`, `focusMode` (`high-yield` \| `weak-topics` \| `general`), `questions[]`, `totalScore`, `maxTotalScore`, `scorePercentage`, `userFeedback` (`accurate` \| `inaccurate` \| `null`), `createdAt` | Indexed on `userId`, `courseId`, `(userId, createdAt)`, `(userId, courseId, createdAt)` |

---

## 5. API Endpoints

All protected endpoints verify the HTTP-only JWT cookie (`examlens_session`), validate inputs with Zod, filter every MongoDB query strictly by `{ userId: user.id }`, and return clean JSON errors without exposing stack traces or raw DB messages.

| Method | Endpoint | Auth | AI Credit | Purpose |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | No | Create user account, hash password (`bcryptjs`), set JWT cookie |
| `POST` | `/api/auth/login` | Public | No | Authenticate credentials, reset stale daily AI count, set JWT cookie |
| `POST` | `/api/auth/logout` | Public | No | Clear `examlens_session` HTTP-only cookie |
| `GET` | `/api/auth/me` | Protected | No | Return current authenticated user profile & live AI quota |
| `GET` | `/api/courses` | Protected | No | List user's courses with paper counts, question counts, and top topic |
| `POST` | `/api/courses` | Protected | No | Create a new course |
| `GET` | `/api/courses/[id]` | Protected | No | Fetch course details, papers, topic frequencies, and weak topics |
| `PATCH` | `/api/courses/[id]` | Protected | No | Update course code, title, or semester |
| `DELETE` | `/api/courses/[id]` | Protected | No | Delete course and cascade-delete papers, questions, and quiz attempts |
| `POST` | `/api/papers/upload` | Protected | Yes (1) | Validate PDF/JPG/PNG (<=5MB), upload to Cloudinary, extract questions via Gemini |
| `GET` | `/api/questions` | Protected | No | Searchable, topic-filterable, paginated extracted questions (`courseId`, `topic`, `search`, `page`) |
| `POST` | `/api/quizzes/generate` | Protected | Yes (1) | Generate 5 exam-authentic practice questions grounded in real past papers |
| `POST` | `/api/quizzes/submit` | Protected | Yes (1) | Grade MCQs deterministically + Short answers via Gemini and store `QuizAttempt` |
| `PATCH` | `/api/quizzes/[id]/feedback` | Protected | No | Save student accuracy feedback (`accurate` \| `inaccurate`) on AI grading |
| `GET` | `/api/history` | Protected | No | Paginated list of uploaded past papers and graded quiz attempts |
| `GET` | `/api/stats` | Protected | No | Overall KPIs, global topic frequencies, per-topic accuracy %, and Weak Topics (`<60%`) |
| `PATCH` | `/api/profile` | Protected | No | Update user `name` and `targetProgram` |

---

## 6. Security & Deployment Notes (Vercel)
- **Strict Tenant Isolation**: Every course, paper, question, and quiz query scopes to `userId: user.id`. Invalid or cross-user IDs return `404` without leaking existence.
- **Rate Limiting**: Daily 15-credit AI cap enforced server-side in `lib/auth.js` (`consumeDailyAiCredit`) with UTC calendar-day rollover and HTTP `429` responses.
- **Serverless MongoDB Pooling**: `lib/db.js` caches the Mongoose promise on `global._mongoose` to prevent connection exhaustion across Vercel serverless invocations.
- **Environment Variables**: Configure all keys from `.env.example` in Vercel Project Settings (`MONGODB_URI`, `AUTH_SECRET`, `GEMINI_API_KEY`, `AI_MODEL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`).
