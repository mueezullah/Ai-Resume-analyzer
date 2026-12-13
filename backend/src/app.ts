import cookieParser from "cookie-parser";
import cors from "cors";
import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import multer from "multer";
import { ZodError } from "zod";
import { env } from "./config/env.js";
import { authRouter } from "./routes/auth.routes.js";
import { filesRouter } from "./routes/files.routes.js";
import { resumeRouter } from "./routes/resume.routes.js";
import { HttpError } from "./utils/httpError.js";

export const app = express();

if (env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(helmet());
app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.use(
  rateLimit({
    windowMs: 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many requests, please try again later" },
  })
);

app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const durationMs = Date.now() - start;
    console.log(
      `${req.method} ${req.originalUrl} ${res.statusCode} ${durationMs}ms`
    );
  });
  next();
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api/auth", authRouter);
app.use("/api/resumes", resumeRouter);
app.use("/api/files", filesRouter);

app.use(
  (error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (error instanceof ZodError) {
      res.status(400).json({
        error: "Validation error",
        issues: error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      });
      return;
    }

    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        res.status(413).json({ error: "File too large (max 10MB)" });
        return;
      }
      res.status(400).json({ error: error.message || "Invalid file upload" });
      return;
    }

    if (error instanceof HttpError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }

    const httpError = error as {
      status?: number;
      statusCode?: number;
      message?: string;
    };
    const statusCode =
      typeof httpError.statusCode === "number"
        ? httpError.statusCode
        : typeof httpError.status === "number"
          ? httpError.status
          : 500;

    if (statusCode >= 500) {
      console.error("Unhandled server error:", error);
      res.status(500).json({ error: "Internal server error" });
      return;
    }

    res.status(statusCode).json({ error: httpError.message || "Request failed" });
  }
);
