import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, createAuthToken } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const { password } = await req.json().catch(() => ({ password: "" }));
  const sitePassword = process.env.SITE_PASSWORD || "";
  const secret = process.env.AUTH_SECRET || "";

  if (!sitePassword || !secret) {
    return NextResponse.json(
      { ok: false, error: "SITE_PASSWORD หรือ AUTH_SECRET ยังไม่ถูกตั้งค่าบนเซิร์ฟเวอร์" },
      { status: 500 }
    );
  }

  if (typeof password !== "string" || password !== sitePassword) {
    return NextResponse.json({ ok: false, error: "รหัสผ่านไม่ถูกต้อง" }, { status: 401 });
  }

  const token = await createAuthToken(secret);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 14, // 14 วัน
  });
  return res;
}
