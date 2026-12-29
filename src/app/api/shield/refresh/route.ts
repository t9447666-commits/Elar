import { NextRequest, NextResponse } from "next/server";
import {
  SHIELD_COOKIE_NAME,
  SHIELD_COOKIE_MAX_AGE_SEC,
  createShieldTicket,
  getClientIp,
  isIpBanned,
} from "@/lib/security/shield";

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  if (isIpBanned(ip)) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  // Разрешаем продление тикета только из браузерного same-origin контекста
  const secFetchSite = request.headers.get("sec-fetch-site");
  const referer = request.headers.get("referer") || "";
  const origin = request.headers.get("origin") || "";
  const host = request.headers.get("host") || "";

  const isSameOrigin =
    secFetchSite === "same-origin" ||
    (host.length > 0 &&
      (referer.includes(host) || origin.includes(host)));

  if (!isSameOrigin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const ua = request.headers.get("user-agent") || "";
  const ticket = createShieldTicket(ua);
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const isHttps =
    forwardedProto === "https" || request.nextUrl.protocol === "https:";

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SHIELD_COOKIE_NAME, ticket, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: SHIELD_COOKIE_MAX_AGE_SEC,
  });
  return res;
}
