import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  type AdminRole,
  issueTwoFactorChallenge,
  signAdminSessionToken,
  verifyAdminPassword,
  verifyTwoFactorChallenge,
} from "@/lib/auth/admin-auth";
import { checkRateLimit, getClientIp } from "@/lib/security/shield";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`admin_auth:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Слишком много попыток входа. Повторите через ${rl.retryAfterSec} сек.` },
      { status: 429 }
    );
  }

  try {
    const body = (await request.json()) as {
      step?: "password" | "otp";
      role?: AdminRole;
      password?: string;
      challengeId?: string;
      code?: string;
    };

    if (body.step === "password") {
      const role: AdminRole = body.role === "OWNER" ? "OWNER" : "MANAGER";
      const password = String(body.password || "");
      if (!verifyAdminPassword(role, password)) {
        return NextResponse.json(
          { error: "Неверный пароль" },
          { status: 401 }
        );
      }

      const challenge = await issueTwoFactorChallenge(role);
      return NextResponse.json({
        ok: true,
        step: "otp_required",
        ...challenge,
      });
    }

    if (body.step === "otp") {
      const verification = verifyTwoFactorChallenge(
        String(body.challengeId || ""),
        String(body.code || "")
      );
      if (!verification.ok) {
        return NextResponse.json(
          { error: verification.error },
          { status: 401 }
        );
      }

      const token = signAdminSessionToken(verification.role);
      const forwardedProto = request.headers.get("x-forwarded-proto");
      const isHttps =
        forwardedProto === "https" || request.nextUrl.protocol === "https:";
      const res = NextResponse.json({ ok: true, role: verification.role });
      res.cookies.set(ADMIN_SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: isHttps,
        path: "/",
        maxAge: 12 * 60 * 60,
      });
      return res;
    }

    return NextResponse.json({ error: "Некорректный шаг входа" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Ошибка авторизации" }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(ADMIN_SESSION_COOKIE);
  return res;
}
