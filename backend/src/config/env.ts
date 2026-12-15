import "dotenv/config";
import { z } from "zod";

const booleanFromEnv = z.preprocess((val) => {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") {
    const normalized = val.trim().toLowerCase();
    if (normalized === "true" || normalized === "1") return true;
    if (normalized === "false" || normalized === "0" || normalized === "")
      return false;
  }
  return val;
}, z.boolean());

const envSchema = z
  .object({
    PORT: z.coerce.number().int().positive().default(4000),
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    FRONTEND_URL: z.string().url().default("http://localhost:5173"),
    API_BASE_URL: z.string().url().default("http://localhost:4000"),
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    JWT_SECRET: z
      .string()
      .min(32, "JWT_SECRET must be at least 32 characters long"),
    AI_MOCK: booleanFromEnv.default(false),
    GEMINI_API_KEY: z.string().optional(),
    STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
    S3_BUCKET: z.string().optional(),
    S3_ENDPOINT: z.string().optional(),
    S3_REGION: z.string().trim().min(1).default("us-east-1"),
    S3_ACCESS_KEY_ID: z.string().optional(),
    S3_SECRET_ACCESS_KEY: z.string().optional(),
    S3_FORCE_PATH_STYLE: booleanFromEnv.default(false),
  })
  .superRefine((data, ctx) => {
    if (!data.AI_MOCK && (!data.GEMINI_API_KEY || !data.GEMINI_API_KEY.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["GEMINI_API_KEY"],
        message: "GEMINI_API_KEY is required when AI_MOCK is false",
      });
    }

    if (data.STORAGE_DRIVER === "s3") {
      const s3Fields = ["S3_BUCKET"] as const;

      for (const field of s3Fields) {
        if (!data[field] || !data[field].trim()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [field],
            message: `${field} is required when STORAGE_DRIVER is s3`,
          });
        }
      }

      const accessKeySet =
        typeof data.S3_ACCESS_KEY_ID === "string" &&
        data.S3_ACCESS_KEY_ID.trim().length > 0;
      const secretKeySet =
        typeof data.S3_SECRET_ACCESS_KEY === "string" &&
        data.S3_SECRET_ACCESS_KEY.trim().length > 0;

      if (accessKeySet !== secretKeySet) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["S3_ACCESS_KEY_ID"],
          message:
            "S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY must be set together",
        });
      }
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:");
  for (const issue of parsed.error.issues) {
    const path = issue.path.join(".") || "env";
    console.error(`  - ${path}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsed.data;
