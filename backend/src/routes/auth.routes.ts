import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { SignJWT } from "jose";
import { z } from "zod";
import { env } from "../config/env.js";
import { db } from "../db/index.js";
import { users } from "../db/schema.js";
import { AUTH_COOKIE_NAME, requireAuth } from "../middleware/requireAuth.js";

const jwtSecret = new TextEncoder().encode(env.JWT_SECRET);
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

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

function isCrossSiteRequest(req: FastifyRequest): boolean {
  try {
    const frontendHost = new URL(env.FRONTEND_URL).hostname;
    const apiHost = (req.hostname || "").split(":")[0];
    if (!apiHost) return true;
    return frontendHost !== apiHost;
  } catch {
    return true;
  }
}

function getCookieOptions(req: FastifyRequest) {
  if (env.NODE_ENV !== "production") {
    return {
      httpOnly: true,
      path: "/",
      maxAge: COOKIE_MAX_AGE_SECONDS,
      sameSite: "lax" as const,
      secure: false,
    };
  }

  return {
    httpOnly: true,
    path: "/",
    maxAge: COOKIE_MAX_AGE_SECONDS,
    sameSite: isCrossSiteRequest(req) ? ("none" as const) : ("lax" as const),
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

const authRateLimit = {
  config: {
    rateLimit: {
      max: 10,
      timeWindow: "15 minutes",
    },
  },
};

export async function authRoutes(app: FastifyInstance): Promise<void> {
  app.post("/register", authRateLimit, async (req, reply) => {
    const { email, password } = registerBodySchema.parse(req.body);

    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing.length > 0) {
      return reply.status(409).send({ error: "Email already registered" });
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
      return reply.status(500).send({ error: "Failed to create user" });
    }

    const token = await signAuthToken(createdUser.id, createdUser.email);
    reply.setCookie(AUTH_COOKIE_NAME, token, getCookieOptions(req));

    return reply.status(201).send({ user: createdUser });
  });

  app.post("/login", authRateLimit, async (req, reply) => {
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
      return reply.status(401).send({ error: "Invalid credentials" });
    }

    const passwordValid = await bcrypt.compare(password, user.passwordHash);
    if (!passwordValid) {
      return reply.status(401).send({ error: "Invalid credentials" });
    }

    const token = await signAuthToken(user.id, user.email);
    reply.setCookie(AUTH_COOKIE_NAME, token, getCookieOptions(req));

    return reply.status(200).send({
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt,
      },
    });
  });

  app.post("/logout", async (req, reply) => {
    const { maxAge: _maxAge, ...clearOptions } = getCookieOptions(req);
    reply.clearCookie(AUTH_COOKIE_NAME, clearOptions);
    return reply.status(200).send({ ok: true });
  });

  app.get("/me", { preHandler: [requireAuth] }, async (req, reply) => {
    const authUser = req.user;
    if (!authUser) {
      return reply.status(401).send({ error: "Unauthorized" });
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
      return reply.status(401).send({ error: "Unauthorized" });
    }

    return reply.status(200).send({ user });
  });
}
