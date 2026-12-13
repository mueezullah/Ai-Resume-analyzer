import { app } from "./app.js";
import { env } from "./config/env.js";
import { pool } from "./db/index.js";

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
