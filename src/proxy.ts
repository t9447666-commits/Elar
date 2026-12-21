import { NextResponse, type NextRequest } from "next/server";
import {
  SHIELD_COOKIE_NAME,
  createShieldTicket,
  verifyShieldTicket,
} from "@/lib/security/shield";

/**
 * Автоматически выдает подписанный HMAC-тикет браузерной сессии
 * при заходе на страницы витрины (без капч и задержек для клиентов).
 */
export function proxy(request: NextRequest) {
  const response = NextResponse.next();

  if (
    !request.nextUrl.pathname.startsWith("/api/") &&
    !verifyShieldTicket(request)
  ) {
    const ua = request.headers.get("user-agent") || "";
    const ticket = createShieldTicket(ua);
    response.cookies.set(SHIELD_COOKIE_NAME, ticket, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 30 * 60,
    });
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|images/).*)"],
};
