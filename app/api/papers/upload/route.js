import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getCurrentUser, consumeDailyAiCredit } from "@/lib/auth";
import { uploadPaperToCloudinary } from "@/lib/cloudinary";
import { extractQuestionsFromPaper } from "@/lib/ai";
import { paperUploadMetaSchema, formatZodError } from "@/lib/validators";
import Course from "@/models/Course";
import Paper from "@/models/Paper";
import Question from "@/models/Question";
import User from "@/models/User";

export const maxDuration = 60;

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
]);

export async function POST(request) {
  let paperDoc = null;

  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const formData = await request.formData().catch(() => null);
    if (!formData) {
      return NextResponse.json(
        { error: "Expected multipart form data with a file and courseId." },
        { status: 400 }
      );
    }

    const file = formData.get("file");
    const courseId = String(formData.get("courseId") || "");
    const examYear = String(formData.get("examYear") || "");

    const metaParsed = paperUploadMetaSchema.safeParse({ courseId, examYear });
    if (!metaParsed.success) {
      return NextResponse.json(
        { error: formatZodError(metaParsed.error) },
        { status: 400 }
      );
    }

    if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function") {
      return NextResponse.json(
        { error: "Please attach a PDF, JPG, or PNG past-paper file." },
        { status: 400 }
      );
    }

    const mimeType = file.type === "image/jpg" ? "image/jpeg" : file.type;
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Unsupported file type. Only PDF, JPG, and PNG files are allowed." },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        { error: "The uploaded file is empty." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "File exceeds the 5MB maximum size limit." },
        { status: 400 }
      );
    }

    await connectDB();

    // Strict ownership verification
    const course = await Course.findOne({
      _id: metaParsed.data.courseId,
      userId: user.id,
    }).lean();

    if (!course) {
      return NextResponse.json({ error: "Course not found." }, { status: 404 });
    }

    // Enforce per-user daily AI limit (15 operations/day)
    const quota = await consumeDailyAiCredit(user.id);
    if (!quota.allowed) {
      return NextResponse.json(
        { error: quota.message, aiQuota: quota },
        { status: quota.status || 429 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const fileName = file.name || "past-paper";

    // Upload raw file to Cloudinary
    const uploaded = await uploadPaperToCloudinary(buffer, {
      fileName,
      mimeType,
    });

    // Record paper in processing state
    paperDoc = await Paper.create({
      userId: user.id,
      courseId: course._id,
      fileName,
      fileUrl: uploaded.url,
      examYear: metaParsed.data.examYear || "Unknown",
      status: "processing",
      extractedCount: 0,
    });

    // Run Gemini multimodal question extraction + Zod validation
    const extracted = await extractQuestionsFromPaper({
      buffer,
      mimeType,
      courseCode: course.code,
      courseTitle: course.title,
      fallbackExamYear: metaParsed.data.examYear,
    });

    const questionDocs = extracted.questions.map((q) => ({
      userId: user.id,
      courseId: course._id,
      paperId: paperDoc._id,
      text: q.text,
      topic: q.topic,
      marks: q.marks,
      questionType: q.questionType,
      examYear: q.examYear,
    }));

    const insertedQuestions = await Question.insertMany(questionDocs);

    paperDoc.status = "analyzed";
    paperDoc.extractedCount = insertedQuestions.length;
    paperDoc.examYear = extracted.examYear;
    await paperDoc.save();

    return NextResponse.json(
      {
        paper: {
          id: String(paperDoc._id),
          fileName: paperDoc.fileName,
          fileUrl: paperDoc.fileUrl,
          examYear: paperDoc.examYear,
          status: paperDoc.status,
          extractedCount: paperDoc.extractedCount,
          createdAt: paperDoc.createdAt,
        },
        extractedCount: insertedQuestions.length,
        aiQuota: {
          used: quota.used,
          limit: quota.limit,
          remaining: quota.remaining,
        },
        message: `Successfully extracted ${insertedQuestions.length} exam questions.`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/papers/upload]", error);

    if (paperDoc) {
      try {
        paperDoc.status = "failed";
        await paperDoc.save();
      } catch {
        // Ignore secondary status update errors
      }
    }

    if (user?.id) {
      try {
        await User.updateOne({ _id: user.id, dailyAiCount: { $gt: 0 } }, { $inc: { dailyAiCount: -1 } });
      } catch {}
    }
    return NextResponse.json(
      {
        error:
          "Failed to analyze the uploaded past paper. Please ensure the file is readable and try again.",
        debugError: error?.message || String(error), errorName: error?.name || "Error",
      },
      { status: 500 }
    );
  }
}
