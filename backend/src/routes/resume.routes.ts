import { and, desc, eq } from "drizzle-orm";
import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import rateLimit from "express-rate-limit";
import multer from "multer";
import crypto from "node:crypto";
import { z } from "zod";
import { db } from "../db/index.js";
import { resumes, type Resume } from "../db/schema.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { analyzeResumeWithAI } from "../services/ai.service.js";
import { storageService } from "../services/storage.service.js";
import { HttpError } from "../utils/httpError.js";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const PDF_MAGIC = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-
const PNG_MAGIC = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 2,
  },
});

const analyzeRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  keyGenerator: (req) => req.user?.id || req.ip || "anonymous",
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Analyze rate limit exceeded, please try again later" },
});

const uuidSchema = z.string().uuid("Invalid resume ID");

const analyzeBodySchema = z.object({
  companyName: z
    .string()
    .trim()
    .min(1, "Company name is required")
    .max(255, "Company name must be at most 255 characters"),
  jobTitle: z
    .string()
    .trim()
    .min(1, "Job title is required")
    .max(255, "Job title must be at most 255 characters"),
  jobDescription: z
    .string()
    .trim()
    .min(1, "Job description is required")
    .max(20000, "Job description must be at most 20,000 characters"),
});

function hasMagicBytes(buffer: Buffer, signature: Buffer): boolean {
  if (buffer.length < signature.length) return false;
  return buffer.subarray(0, signature.length).equals(signature);
}

function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    void fn(req, res, next).catch(next);
  };
}

async function toResumeSummaryDto(row: Resume) {
  const [resumeUrl, imageUrl] = await Promise.all([
    storageService.getUrl(row.resumeKey),
    row.imageKey ? storageService.getUrl(row.imageKey) : Promise.resolve(null),
  ]);

  return {
    id: row.id,
    companyName: row.companyName,
    jobTitle: row.jobTitle,
    feedback: row.feedback,
    imageUrl,
    resumeUrl,
    createdAt: row.createdAt,
  };
}

async function toResumeDetailDto(row: Resume) {
  const summary = await toResumeSummaryDto(row);
  return {
    ...summary,
    jobDescription: row.jobDescription,
  };
}

export const resumeRouter = Router();

resumeRouter.use(requireAuth);

resumeRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;
    const rows = await db
      .select()
      .from(resumes)
      .where(eq(resumes.userId, userId))
      .orderBy(desc(resumes.createdAt));

    const items = await Promise.all(rows.map(toResumeSummaryDto));
    res.json({ resumes: items });
  })
);

resumeRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;
    const id = uuidSchema.parse(req.params.id);

    const [row] = await db
      .select()
      .from(resumes)
      .where(and(eq(resumes.id, id), eq(resumes.userId, userId)))
      .limit(1);

    if (!row) {
      throw new HttpError(404, "Resume not found");
    }

    const dto = await toResumeDetailDto(row);
    res.json({ resume: dto });
  })
);

resumeRouter.post(
  "/analyze",
  analyzeRateLimit,
  upload.fields([
    { name: "pdf", maxCount: 1 },
    { name: "image", maxCount: 1 },
  ]),
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;
    const files = req.files as
      | Record<string, Express.Multer.File[]>
      | undefined;

    const pdfFile = files?.pdf?.[0];
    const imageFile = files?.image?.[0];

    if (!pdfFile || !imageFile) {
      throw new HttpError(400, "Both pdf and image files are required");
    }

    if (
      pdfFile.mimetype !== "application/pdf" ||
      !hasMagicBytes(pdfFile.buffer, PDF_MAGIC)
    ) {
      throw new HttpError(400, "Invalid PDF file");
    }

    if (
      imageFile.mimetype !== "image/png" ||
      !hasMagicBytes(imageFile.buffer, PNG_MAGIC)
    ) {
      throw new HttpError(400, "Invalid PNG preview image");
    }

    const { companyName, jobTitle, jobDescription } = analyzeBodySchema.parse(
      req.body
    );

    const resumeId = crypto.randomUUID();
    const resumeKey = `${userId}/${resumeId}/resume.pdf`;
    const imageKey = `${userId}/${resumeId}/preview.png`;

    let uploaded = false;
    try {
      await Promise.all([
        storageService.put(resumeKey, pdfFile.buffer, "application/pdf"),
        storageService.put(imageKey, imageFile.buffer, "image/png"),
      ]);
      uploaded = true;

      const feedback = await analyzeResumeWithAI({
        pdfBuffer: pdfFile.buffer,
        jobTitle,
        jobDescription,
      });

      const [inserted] = await db
        .insert(resumes)
        .values({
          id: resumeId,
          userId,
          companyName,
          jobTitle,
          jobDescription,
          resumeKey,
          imageKey,
          feedback,
        })
        .returning();

      if (!inserted) {
        throw new HttpError(500, "Failed to save resume analysis");
      }

      const dto = await toResumeDetailDto(inserted);
      res.status(201).json({ resume: dto });
    } catch (err) {
      if (uploaded) {
        await storageService
          .deleteMany([resumeKey, imageKey])
          .catch((cleanupErr) => {
            console.error("Failed to clean up orphaned files:", cleanupErr);
          });
      }
      throw err;
    }
  })
);

resumeRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;
    const id = uuidSchema.parse(req.params.id);

    const [row] = await db
      .select()
      .from(resumes)
      .where(and(eq(resumes.id, id), eq(resumes.userId, userId)))
      .limit(1);

    if (!row) {
      throw new HttpError(404, "Resume not found");
    }

    const keysToDelete = [row.resumeKey];
    if (row.imageKey) {
      keysToDelete.push(row.imageKey);
    }

    await storageService.deleteMany(keysToDelete);
    await db
      .delete(resumes)
      .where(and(eq(resumes.id, id), eq(resumes.userId, userId)));

    res.json({ ok: true });
  })
);

resumeRouter.delete(
  "/",
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;

    const rows = await db
      .select({
        resumeKey: resumes.resumeKey,
        imageKey: resumes.imageKey,
      })
      .from(resumes)
      .where(eq(resumes.userId, userId));

    const keysToDelete: string[] = [];
    for (const row of rows) {
      keysToDelete.push(row.resumeKey);
      if (row.imageKey) {
        keysToDelete.push(row.imageKey);
      }
    }

    if (keysToDelete.length > 0) {
      await storageService.deleteMany(keysToDelete);
    }

    await db.delete(resumes).where(eq(resumes.userId, userId));

    res.json({ ok: true });
  })
);
