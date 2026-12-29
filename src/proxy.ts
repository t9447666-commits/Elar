import { NextResponse, type NextRequest } from "next/server";
import {
  SHIELD_COOKIE_NAME,
  SHIELD_COOKIE_MAX_AGE_SEC,
  createShieldTicket,
  verifyShieldTicket,
} from "@/lib/security/shield";

/**
 * Автоматически выдает подписанный HMAC-тикет браузерной сессии
 * при заходе на страницы витрины (без капч и задержек для клиентов).
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (!pathname.startsWith("/api/")) {
    const decodedLower = decodeURIComponent(pathname).toLowerCase();

    // 1. Точные 301-редиректы наследия 1С-Битрикса (.php и /company)
    const legacyMap: Record<string, string> = {
      "/index.php": "/",
      "/contacts.php": "/contacts",
      "/about.php": "/about",
      "/catalog.php": "/",
      "/price.php": "/",
      "/contacts/about us.php": "/about",
      "/contacts/about_us.php": "/about",
      "/contacts/kontakt_elar.php": "/contacts",
      "/company": "/about",
      "/company/": "/about",
      "/catalog": "/",
      "/product": "/",
      "/regions": "/regions/spb",
      "/delivery": "/regions/rf",
      "/payment": "/about",
      "/price": "/",
      "/search": "/",
      "/basket": "/",
      "/cart": "/",
      "/personal": "/",
      "/auth": "/",
    };

    const legacyTarget = legacyMap[decodedLower];
    if (legacyTarget) {
      const targetUrl = new URL(legacyTarget + search, request.url);
      return NextResponse.redirect(targetUrl, 301);
    }

    // Fallback для любых иных проиндексированных .php-страниц старого сайта
    if (decodedLower.endsWith(".php")) {
      const fallbackPath = decodedLower.includes("contact")
        ? "/contacts"
        : decodedLower.includes("about") || decodedLower.includes("company")
          ? "/about"
          : "/";
      const targetUrl = new URL(fallbackPath + search, request.url);
      return NextResponse.redirect(targetUrl, 301);
    }

    // 2. Нормализация URL: без завершающего слеша и только нижний регистр
    let normalizedPath = pathname;
    if (normalizedPath.length > 1 && normalizedPath.endsWith("/")) {
      normalizedPath = normalizedPath.slice(0, -1);
    }
    if (normalizedPath !== normalizedPath.toLowerCase()) {
      normalizedPath = normalizedPath.toLowerCase();
    }

    if (normalizedPath !== pathname) {
      const targetUrl = new URL(normalizedPath + search, request.url);
      return NextResponse.redirect(targetUrl, 301);
    }
  }

  const response = NextResponse.next();

  if (
    !request.nextUrl.pathname.startsWith("/api/") &&
    !verifyShieldTicket(request)
  ) {
    const ua = request.headers.get("user-agent") || "";
    const ticket = createShieldTicket(ua);
    const forwardedProto = request.headers.get("x-forwarded-proto");
    const isHttps =
      forwardedProto === "https" || request.nextUrl.protocol === "https:";
    response.cookies.set(SHIELD_COOKIE_NAME, ticket, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: SHIELD_COOKIE_MAX_AGE_SEC,
    });
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|images/).*)"],
};
