import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { buildYandexYmlFeed } from "@/lib/feeds/yml-generator";

interface RouteContext {
  params: Promise<{ secret: string }>;
}

function isValidFeedSecret(provided: string): boolean {
  const configured =
    process.env.YML_FEED_SECRET?.trim() ||
    (process.env.NODE_ENV !== "production" ? "elar-dev-feed-secret" : "");

  if (!configured) return false;

  try {
    const a = Buffer.from(provided);
    const b = Buffer.from(configured);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest, context: RouteContext) {
  const { secret } = await context.params;

  if (!isValidFeedSecret(secret)) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const limitParam = request.nextUrl.searchParams.get("limit");
  const limit = limitParam ? Number.parseInt(limitParam, 10) : 25000;
  const safeLimit = Number.isFinite(limit)
    ? Math.min(Math.max(limit, 1), 60000)
    : 25000;

  const xml = buildYandexYmlFeed(safeLimit);

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=1800",
    },
  });
}
