import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

function unsubscribeByToken(token: string): boolean {
  const clean = token.trim();
  if (!clean || clean.length < 16) return false;
  const db = getDb();
  const res = db
    .prepare(
      `UPDATE b2b_customers
       SET newsletter_subscribed = 0
       WHERE unsubscribe_token = ?`
    )
    .run(clean);
  return res.changes > 0;
}

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") || "";
  const ok = unsubscribeByToken(token);
  const html = `<!doctype html>
<html lang="ru">
<head><meta charset="utf-8"><title>Отписка от рассылки — ELAR.GROUP</title></head>
<body style="font-family:system-ui,-apple-system,sans-serif;background:#f8fafc;color:#0f172a;padding:40px 16px;">
  <div style="max-width:520px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:28px;">
    <h1 style="margin:0 0 12px;font-size:20px;">${
      ok ? "Вы отписаны от рассылки ELAR.GROUP" : "Ссылка отписки недействительна"
    }</h1>
    <p style="margin:0 0 20px;font-size:14px;color:#475569;line-height:1.5;">
      ${
        ok
          ? "Ваш E-mail исключён из списка рассылки новых поступлений. Вы можете в любой момент снова включить уведомления в Личном кабинете."
          : "Не удалось найти подписку по указанной ссылке. Вы можете управлять подпиской в Личном кабинете."
      }
    </p>
    <a href="/account" style="display:inline-block;background:#0f172a;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-size:14px;font-weight:600;">Перейти в Личный кабинет →</a>
  </div>
</body>
</html>`;
  return new NextResponse(html, {
    status: ok ? 200 : 400,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

export async function POST(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") || "";
  const ok = unsubscribeByToken(token);
  return NextResponse.json({ ok }, { status: ok ? 200 : 400 });
}
