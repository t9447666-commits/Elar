import { NextRequest, NextResponse } from "next/server";
import { banIp, getClientIp } from "@/lib/security/shield";

/**
 * Безопасная для SEO ловушка (запрещена в robots.txt).
 * Настоящие поисковики и ИИ-боты сюда не заходят;
 * скрейперы, игнорирующие robots.txt, автоматически блокируются.
 */
export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  banIp(ip, 24 * 60 * 60 * 1000);
  return NextResponse.json(
    { error: "Access denied by ELAR Shield" },
    { status: 403 }
  );
}
