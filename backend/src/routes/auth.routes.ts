import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import {
  Router,
  type CookieOptions,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import rateLimit from "express-rate-limit";
import { SignJWT } from "jose";
import { z } from "zod";
import { env } from "../config/env.js";
import { db } from "../db/index.js";
import { users } from "../db/schema.js";
import { AUTH_COOKIE_NAME, requireAuth } from "../middleware/requireAuth.js";

const jwtSecret = new TextEncoder().encode(env.JWT_SECRET);
const COOKIE_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 7;

const registerBodySchema = z.object({
  email: z
    .string()
    .trim()
    .email("Invalid email address")
    .transform((value) => value.toLowerCase()),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be at most 128 characters"),
});

const loginBodySchema = z.object({
  email: z
    .string()
    .trim()
    .email("Invalid email address")
    .transform((value) => value.toLowerCase()),
  password: z.string().min(1, "Password is required"),
});

function isCrossSiteRequest(req: Request): boolean {
  try {
    const frontendHost = new URL(env.FRONTEND_URL).hostname;
    const apiHost = (req.hostname || "").split(":")[0];
    if (!apiHost) return true;
    return frontendHost !== apiHost;
  } catch {
    return true;
  }
}

function getCookieOptions(req: Request): CookieOptions {
  if (env.NODE_ENV !== "production") {
    return {
      httpOnly: true,
      path: "/",
      maxAge: COOKIE_MAX_AGE_MS,
      sameSite: "lax",
      secure: false,
    };
  }

  return {
    httpOnly: true,
    path: "/",
    maxAge: COOKIE_MAX_AGE_MS,
    sameSite: isCrossSiteRequest(req) ? "none" : "lax",
    secure: true,
  };
}

async function signAuthToken(userId: string, email: string): Promise<string> {
  return new SignJWT({ email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(jwtSecret);
}

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many authentication attempts, please try again later" },
});

function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    void fn(req, res, next).catch(next);
  };
}

export const authRouter = Router();

authRouter.post(
  "/register",
  authRateLimit,
  asyncHandler(async (req, res) => {
    const { email, password } = registerBodySchema.parse(req.body);

    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing.length > 0) {
      res.status(409).json({ error: "Email already registered" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const [createdUser] = await db
      .insert(users)
      .values({ email, passwordHash })
      .returning({
        id: users.id,
        email: users.email,
        createdAt: users.createdAt,
      });

    if (!createdUser) {
      res.status(500).json({ error: "Failed to create user" });
      return;
    }

    const token = await signAuthToken(createdUser.id, createdUser.email);
    res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions(req));

    res.status(201).json({ user: createdUser });
  })
);

authRouter.post(
  "/login",
  authRateLimit,
  asyncHandler(async (req, res) => {
    const { email, password } = loginBodySchema.parse(req.body);

    const [user] = await db
      .select({
        id: users.id,
        email: users.email,
        passwordHash: users.passwordHash,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const passwordValid = await bcrypt.compare(password, user.passwordHash);
    if (!passwordValid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const token = await signAuthToken(user.id, user.email);
    res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions(req));

    res.status(200).json({
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt,
      },
    });
  })
);

authRouter.post("/logout", (req, res) => {
  const { maxAge: _maxAge, ...clearOptions } = getCookieOptions(req);
  res.clearCookie(AUTH_COOKIE_NAME, clearOptions);
  res.status(200).json({ ok: true });
});

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const authUser = req.user;
    if (!authUser) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const [user] = await db
      .select({
        id: users.id,
        email: users.email,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, authUser.id))
      .limit(1);

    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    res.status(200).json({ user });
  })
);
