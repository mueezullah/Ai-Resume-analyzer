import type { FastifyReply, FastifyRequest } from "fastify";
import { jwtVerify } from "jose";
import { env } from "../config/env.js";

export const AUTH_COOKIE_NAME = "resumind_token";

export interface AuthUser {
  id: string;
  email: string;
}

declare module "fastify" {
  interface FastifyRequest {
    user?: AuthUser;
  }
}

const jwtSecret = new TextEncoder().encode(env.JWT_SECRET);

export async function requireAuth(
  req: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  const token = req.cookies[AUTH_COOKIE_NAME];
  if (!token) {
    await reply.status(401).send({ error: "Unauthorized" });
    return;
  }

  try {
    const { payload } = await jwtVerify(token, jwtSecret);
    if (typeof payload.sub !== "string" || typeof payload.email !== "string") {
      await reply.status(401).send({ error: "Unauthorized" });
      return;
    }

    req.user = {
      id: payload.sub,
      email: payload.email,
    };
  } catch {
    await reply.status(401).send({ error: "Unauthorized" });
  }
}
