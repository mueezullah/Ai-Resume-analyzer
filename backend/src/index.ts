import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import Fastify from "fastify";
import { ZodError } from "zod";
import { env } from "./config/env.js";
import { pool } from "./db/index.js";
import { authRoutes } from "./routes/auth.routes.js";

const app = Fastify({
  logger: true,
});

await app.register(cors, {
  origin: env.FRONTEND_URL,
  credentials: true,
});

await app.register(cookie);

await app.register(rateLimit, {
  max: 100,
  timeWindow: "1 minute",
});

app.setErrorHandler((error, _req, reply) => {
  if (error instanceof ZodError) {
    return reply.status(400).send({
      error: "Validation error",
      issues: error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  const fastifyError = error as { statusCode?: number; message?: string };
  const statusCode =
    typeof fastifyError.statusCode === "number" ? fastifyError.statusCode : 500;

  if (statusCode >= 500) {
    app.log.error(error);
    return reply.status(500).send({ error: "Internal server error" });
  }

  return reply
    .status(statusCode)
    .send({ error: fastifyError.message || "Request failed" });
});

app.get("/api/health", async () => {
  return { status: "ok", timestamp: new Date().toISOString() };
});

await app.register(authRoutes, { prefix: "/api/auth" });

let shuttingDown = false;
async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  app.log.info(`Received ${signal}, shutting down gracefully`);
  try {
    await app.close();
    await pool.end();
    process.exit(0);
  } catch (err) {
    app.log.error(err, "Error during shutdown");
    process.exit(1);
  }
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

try {
  await app.listen({ port: env.PORT, host: "0.0.0.0" });
} catch (err) {
  app.log.error(err);
  await pool.end();
  process.exit(1);
}
