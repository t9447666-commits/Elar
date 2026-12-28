import { NextResponse } from "next/server";
import {
  buildSitemapChunkXml,
  getSitemapChunkIds,
} from "@/lib/seo/sitemap-xml";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await context.params;
  const match = rawId.match(/^(\d+)\.xml$/);
  if (!match) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const id = Number.parseInt(match[1], 10);
  const validIds = getSitemapChunkIds();
  if (!validIds.includes(id)) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const xml = buildSitemapChunkXml(id);
  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
