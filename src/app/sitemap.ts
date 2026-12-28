import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";
import { getValidFacetsForCategory } from "@/lib/seo/facets";
import { REGION_LIST } from "@/lib/seo/regions";

const CHUNK_SIZE = 5000;

export async function generateSitemaps() {
  try {
    const db = getDb();
    const row = db
      .prepare(
        `SELECT COUNT(*) AS cnt
         FROM products
         WHERE is_active = 1 AND is_frozen = 0 AND price_per_pack_rub > 0`
      )
      .get() as { cnt: number } | undefined;
    const total = row?.cnt ?? 0;
    const chunks = Math.max(1, Math.ceil(total / CHUNK_SIZE));
    return Array.from({ length: chunks }, (_, id) => ({ id }));
  } catch {
    return [{ id: 0 }];
  }
}

export default async function sitemap({
  id,
}: {
  id: number;
}): Promise<MetadataRoute.Sitemap> {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://elar.group"
  ).replace(/\/$/, "");

  const entries: MetadataRoute.Sitemap = [];

  try {
    const db = getDb();

    if (id === 0) {
      entries.push(
        { url: `${siteUrl}/`, changeFrequency: "daily", priority: 1.0 },
        { url: `${siteUrl}/standards`, changeFrequency: "weekly", priority: 0.85 },
        { url: `${siteUrl}/calculator`, changeFrequency: "monthly", priority: 0.8 },
        { url: `${siteUrl}/about`, changeFrequency: "monthly", priority: 0.6 },
        { url: `${siteUrl}/contacts`, changeFrequency: "monthly", priority: 0.6 },
        ...REGION_LIST.map((r) => ({
          url: `${siteUrl}/regions/${r.slug}`,
          changeFrequency: "weekly" as const,
          priority: 0.85,
        }))
      );

      const cats = db
        .prepare(`SELECT slug FROM categories ORDER BY id ASC`)
        .all() as Array<{ slug: string }>;

      for (const c of cats) {
        entries.push({
          url: `${siteUrl}/catalog/${encodeURIComponent(c.slug)}`,
          changeFrequency: "daily",
          priority: 0.85,
        });
        const validFacets = getValidFacetsForCategory(c.slug);
        for (const f of validFacets) {
          entries.push({
            url: `${siteUrl}/catalog/${encodeURIComponent(c.slug)}/${f.slug}`,
            changeFrequency: "daily",
            priority: 0.8,
          });
        }
      }
    }

    const offset = id * CHUNK_SIZE;
    const rows = db
      .prepare(
        `SELECT slug, updated_at AS updatedAt
         FROM products
         WHERE is_active = 1 AND is_frozen = 0 AND price_per_pack_rub > 0
         ORDER BY id ASC
         LIMIT ? OFFSET ?`
      )
      .all(CHUNK_SIZE, offset) as Array<{ slug: string; updatedAt: string }>;

    for (const r of rows) {
      entries.push({
        url: `${siteUrl}/product/${encodeURIComponent(r.slug)}`,
        lastModified: r.updatedAt ? new Date(r.updatedAt) : undefined,
        changeFrequency: "daily",
        priority: 0.7,
      });
    }
  } catch {
    if (entries.length === 0) {
      entries.push({ url: `${siteUrl}/`, changeFrequency: "daily", priority: 1.0 });
    }
  }

  return entries;
}
