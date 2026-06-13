import { createHmac, timingSafeEqual } from "node:crypto";

// Lightweight shared-password auth for the admin UI.
// The session cookie holds an HMAC of the configured password, so rotating
// ADMIN_PASSWORD automatically invalidates every existing session.

export const COOKIE_NAME = "admin_session";
const COOKIE_MAX_AGE = 60 * 60 * 12; // 12 hours

function secret() {
  return process.env.ADMIN_SESSION_SECRET || "dev-secret-change-in-production";
}

function adminPassword() {
  return process.env.ADMIN_PASSWORD || "changeme";
}

// Deterministic token derived from the password. Changing the password (or
// the secret) changes the token and logs everyone out.
export function expectedToken() {
  return createHmac("sha256", secret()).update(adminPassword()).digest("hex");
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

export function passwordMatches(input) {
  return safeEqual(input ?? "", adminPassword());
}

// True when the request carries a valid admin session cookie.
export function isAuthed(request) {
  const cookie = request.cookies?.get?.(COOKIE_NAME)?.value;
  if (!cookie) return false;
  return safeEqual(cookie, expectedToken());
}

export const sessionCookie = {
  name: COOKIE_NAME,
  value: () => expectedToken(),
  options: {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
    secure: process.env.NODE_ENV === "production",
  },
};
