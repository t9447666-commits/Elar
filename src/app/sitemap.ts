import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://elar.group"
  ).replace(/\/$/, "");

  const entries: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      changeFrequency: "daily",
      priority: 1.0,
    },
  ];

  try {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT slug, updated_at AS updatedAt
         FROM products
         WHERE is_active = 1 AND is_frozen = 0 AND price_per_pack_rub > 0
         ORDER BY benchmark_in_stock DESC, id ASC
         LIMIT 5000`
      )
      .all() as Array<{ slug: string; updatedAt: string }>;

    for (const r of rows) {
      entries.push({
        url: `${siteUrl}/product/${encodeURIComponent(r.slug)}`,
        lastModified: r.updatedAt ? new Date(r.updatedAt) : undefined,
        changeFrequency: "daily",
        priority: 0.7,
      });
    }
  } catch {
    // Безопасный фолбэк при отсутствии БД во время сборки
  }

  return entries;
}
