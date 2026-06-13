import { NextResponse } from "next/server";
import { isAuthed, passwordMatches, sessionCookie } from "../../../lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/admin/session — am I logged in?
export async function GET(request) {
  return NextResponse.json({ authenticated: isAuthed(request) });
}

// POST /api/admin/session — log in with the shared admin password.
export async function POST(request) {
  let password = "";
  try {
    ({ password = "" } = await request.json());
  } catch {
    // ignore malformed body
  }

  if (!passwordMatches(password)) {
    return NextResponse.json({ error: "Incorrect password" }, { status: 401 });
  }

  const res = NextResponse.json({ authenticated: true });
  res.cookies.set(sessionCookie.name, sessionCookie.value(), sessionCookie.options);
  return res;
}

// DELETE /api/admin/session — log out.
export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(sessionCookie.name, "", { ...sessionCookie.options, maxAge: 0 });
  return res;
}
