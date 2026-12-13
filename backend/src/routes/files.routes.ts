import { and, eq, or } from "drizzle-orm";
import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import fs from "node:fs/promises";
import { db } from "../db/index.js";
import { resumes } from "../db/schema.js";
import { requireAuth } from "../middleware/requireAuth.js";
import {
  sanitizeStorageKey,
  storageService,
} from "../services/storage.service.js";
import { HttpError } from "../utils/httpError.js";

function getContentType(key: string): string {
  if (key.endsWith(".pdf")) return "application/pdf";
  if (key.endsWith(".png")) return "image/png";
  return "application/octet-stream";
}

function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    void fn(req, res, next).catch(next);
  };
}

export const filesRouter = Router();

filesRouter.get(
  "/*key",
  requireAuth,
  asyncHandler(async (req, res) => {
    if (!storageService.resolveLocalPath) {
      throw new HttpError(404, "File serving is only enabled for local storage");
    }

    const rawParam = req.params.key;
    const rawKey = Array.isArray(rawParam) ? rawParam.join("/") : rawParam || "";
    const key = sanitizeStorageKey(rawKey);
    const userId = req.user!.id;

    const [owned] = await db
      .select({ id: resumes.id })
      .from(resumes)
      .where(
        and(
          eq(resumes.userId, userId),
          or(eq(resumes.resumeKey, key), eq(resumes.imageKey, key))
        )
      )
      .limit(1);

    if (!owned) {
      throw new HttpError(404, "File not found");
    }

    const filePath = storageService.resolveLocalPath(key);

    try {
      await fs.access(filePath);
    } catch {
      throw new HttpError(404, "File not found");
    }

    res.setHeader("Content-Type", getContentType(key));
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.sendFile(filePath);
  })
);
