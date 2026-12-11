import cookieParser from "cookie-parser";
import cors from "cors";
import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import rateLimit from "express-rate-limit";
import { ZodError } from "zod";
import { env } from "./config/env.js";
import { pool } from "./db/index.js";
import { authRouter } from "./routes/auth.routes.js";

const app = express();

app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  })
);
app.use(express.json());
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

    const httpError = error as { status?: number; statusCode?: number; message?: string };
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

const server = app.listen(env.PORT, "0.0.0.0", () => {
  console.log(`Server listening on http://localhost:${env.PORT}`);
});

let shuttingDown = false;
function shutdown(signal: string): void {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Received ${signal}, shutting down gracefully`);
  server.close(async (closeErr) => {
    if (closeErr) {
      console.error("Error closing HTTP server:", closeErr);
    }
    try {
      await pool.end();
      process.exit(closeErr ? 1 : 0);
    } catch (poolErr) {
      console.error("Error closing DB pool:", poolErr);
      process.exit(1);
    }
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
