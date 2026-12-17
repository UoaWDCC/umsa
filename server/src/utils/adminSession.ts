import { randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";
import type { CookieOptions, Response } from "express";

export const ADMIN_COOKIE = "umsa_admin";
export const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days, matches the JWT expiry

const localSecret = randomBytes(32).toString("hex");
export const jwtSecret = () => {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret && process.env.NODE_ENV === "production")
    throw new Error("JWT_SECRET must be set");
  return secret || localSecret;
};

export function startSession(
  res: Response,
  user: { id: string; email: string; sessionVersion: number },
) {
  const token = jwt.sign(
    { sub: user.id, email: user.email, version: user.sessionVersion },
    jwtSecret(),
    { expiresIn: "7d" },
  );
  res.cookie(ADMIN_COOKIE, token, {
    ...cookieOptions(),
    maxAge: SESSION_MAX_AGE_MS,
  });
}

export const cookieOptions = (): CookieOptions => ({
  httpOnly: true, // JS can never read the token, so XSS can't steal the session
  sameSite: "lax", // not sent on cross-site POSTs
  secure: process.env.NODE_ENV === "production", // HTTPS-only in prod, plain http in dev
  path: "/",
});
