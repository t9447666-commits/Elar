import { getDb } from "@/lib/db";
import { getValidFacetsForCategory } from "@/lib/seo/facets";
import { REGION_LIST } from "@/lib/seo/regions";
import { getAllArticles } from "@/content/spravochnik";

const CHUNK_SIZE = 5000;

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://elar.group").replace(
    /\/$/,
    ""
  );
}

export function getSitemapChunkIds(): number[] {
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
    return Array.from({ length: chunks }, (_, i) => i);
  } catch {
    return [0];
  }
}

export function buildSitemapIndexXml(): string {
  const siteUrl = getSiteUrl();
  const ids = getSitemapChunkIds();
  const items = ids
    .map(
      (id) =>
        `  <sitemap>\n    <loc>${escapeXml(`${siteUrl}/sitemaps/${id}.xml`)}</loc>\n  </sitemap>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${items}
</sitemapindex>`;
}

interface UrlEntry {
  loc: string;
  lastmod?: string;
  changefreq: string;
  priority: string;
}

export function buildSitemapChunkXml(id: number): string {
  const siteUrl = getSiteUrl();
  const entries: UrlEntry[] = [];

  try {
    const db = getDb();

    if (id === 0) {
      entries.push(
        { loc: `${siteUrl}/`, changefreq: "daily", priority: "1.0" },
        { loc: `${siteUrl}/standards`, changefreq: "weekly", priority: "0.85" },
        { loc: `${siteUrl}/calculator`, changefreq: "monthly", priority: "0.8" },
        { loc: `${siteUrl}/about`, changefreq: "monthly", priority: "0.6" },
        { loc: `${siteUrl}/contacts`, changefreq: "monthly", priority: "0.6" },
        { loc: `${siteUrl}/spravochnik`, changefreq: "weekly", priority: "0.85" },
        ...getAllArticles().map((a) => ({
          loc: `${siteUrl}/spravochnik/${a.slug}`,
          lastmod: new Date(a.updatedAt).toISOString(),
          changefreq: "monthly",
          priority: "0.75",
        })),
        ...REGION_LIST.map((r) => ({
          loc: `${siteUrl}/regions/${r.slug}`,
          changefreq: "weekly",
          priority: "0.85",
        }))
      );

      const cats = db
        .prepare(
          `SELECT c.slug
           FROM categories c
           INNER JOIN products p
             ON p.category_id = c.id
             AND p.is_active = 1
             AND p.is_frozen = 0
             AND p.price_per_pack_rub > 0
           WHERE c.is_active = 1
           GROUP BY c.id
           HAVING COUNT(p.id) > 0
           ORDER BY c.id ASC`
        )
        .all() as Array<{ slug: string }>;

      for (const c of cats) {
        entries.push({
          loc: `${siteUrl}/catalog/${encodeURIComponent(c.slug)}`,
          changefreq: "daily",
          priority: "0.85",
        });
        const validFacets = getValidFacetsForCategory(c.slug);
        for (const f of validFacets) {
          entries.push({
            loc: `${siteUrl}/catalog/${encodeURIComponent(c.slug)}/${f.slug}`,
            changefreq: "daily",
            priority: "0.8",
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
      .all(CHUNK_SIZE, offset) as Array<{ slug: string; updatedAt: string | null }>;

    for (const r of rows) {
      let lastmod: string | undefined;
      if (r.updatedAt) {
        const d = new Date(r.updatedAt);
        if (!Number.isNaN(d.getTime())) {
          lastmod = d.toISOString();
        }
      }
      entries.push({
        loc: `${siteUrl}/product/${encodeURIComponent(r.slug)}`,
        lastmod,
        changefreq: "daily",
        priority: "0.7",
      });
    }
  } catch {
    if (entries.length === 0 && id === 0) {
      entries.push({ loc: `${siteUrl}/`, changefreq: "daily", priority: "1.0" });
    }
  }

  const urlsXml = entries
    .map((e) => {
      const lm = e.lastmod ? `\n    <lastmod>${escapeXml(e.lastmod)}</lastmod>` : "";
      return `  <url>\n    <loc>${escapeXml(e.loc)}</loc>${lm}\n    <changefreq>${e.changefreq}</changefreq>\n    <priority>${e.priority}</priority>\n  </url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlsXml}
</urlset>`;
}
