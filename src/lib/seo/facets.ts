import { getDb } from "@/lib/db";
import {
  searchPublicProductsAdvanced,
  type PublicProductDTO,
} from "@/lib/db/public-queries";

export interface ParsedFacet {
  slug: string;
  label: string;
  standardQuery?: string;
  strengthClass?: string;
  diameter?: string;
  materialTokens?: string[];
}

export function parseFacetSlug(rawFacet: string): ParsedFacet | null {
  const f = rawFacet.trim().toLowerCase();
  if (!f) return null;

  const dinMatch = f.match(/^din-(\d+[a-z]?)$/i);
  if (dinMatch) {
    const code = `DIN ${dinMatch[1].toUpperCase()}`;
    return { slug: f, label: code, standardQuery: code };
  }

  const gostMatch = f.match(/^gost-(\d+(?:-\d+)?)$/i);
  if (gostMatch) {
    const code = `ГОСТ ${gostMatch[1]}`;
    return { slug: f, label: code, standardQuery: code };
  }

  const isoMatch = f.match(/^iso-(\d+[a-z]?)$/i);
  if (isoMatch) {
    const code = `ISO ${isoMatch[1].toUpperCase()}`;
    return { slug: f, label: code, standardQuery: code };
  }

  const strengthMatch = f.match(/^prochnost-(\d+)-(\d+)$/i);
  if (strengthMatch) {
    const sc = `${strengthMatch[1]}.${strengthMatch[2]}`;
    return { slug: f, label: `Класс прочности ${sc}`, strengthClass: sc };
  }

  if (f === "a2") {
    return { slug: f, label: "Нержавейка A2", materialTokens: ["a2", "а2", "нерж"] };
  }
  if (f === "a4") {
    return { slug: f, label: "Кислотостойкая A4", materialTokens: ["a4", "а4", "кислот"] };
  }
  if (f === "latun") {
    return { slug: f, label: "Латунь", materialTokens: ["латун"] };
  }

  const diaMatch = f.match(/^m(\d+(?:-\d+)?)$/i);
  if (diaMatch) {
    const d = `М${diaMatch[1].replace("-", ".")}`;
    return { slug: f, label: `Диаметр ${d}`, diameter: d };
  }

  return null;
}

export const POPULAR_FACETS: Array<{ slug: string; label: string }> = [
  { slug: "m6", label: "М6" },
  { slug: "m8", label: "М8" },
  { slug: "m10", label: "М10" },
  { slug: "m12", label: "М12" },
  { slug: "m16", label: "М16" },
  { slug: "m20", label: "М20" },
  { slug: "prochnost-8-8", label: "Кл. пр. 8.8" },
  { slug: "prochnost-10-9", label: "Кл. пр. 10.9" },
  { slug: "prochnost-12-9", label: "Кл. пр. 12.9" },
  { slug: "a2", label: "A2 (нерж.)" },
  { slug: "a4", label: "A4 (кислот.)" },
];

export function getCategoryInfo(categorySlug: string): {
  slug: string;
  name: string;
  productCount: number;
} | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT c.slug, c.name, COUNT(p.id) AS productCount
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1 AND p.is_frozen = 0 AND p.price_per_pack_rub > 0
       WHERE c.slug = ?
       GROUP BY c.id
       LIMIT 1`
    )
    .get(categorySlug) as
    | { slug: string; name: string; productCount: number }
    | undefined;
  return row ?? null;
}

export function getValidFacetsForCategory(
  categorySlug: string
): Array<{ slug: string; label: string }> {
  const valid: Array<{ slug: string; label: string }> = [];
  for (const f of POPULAR_FACETS) {
    const parsed = parseFacetSlug(f.slug);
    if (!parsed) continue;
    const found = searchPublicProductsAdvanced({
      categorySlug,
      standardQuery: parsed.standardQuery,
      strengthClass: parsed.strengthClass,
      diameter: parsed.diameter,
      materialTokens: parsed.materialTokens,
      limit: 1,
    });
    if (found.length > 0) {
      valid.push(f);
    }
  }
  return valid;
}

export function getCatalogFacetProducts(opts: {
  categorySlug: string;
  facet?: ParsedFacet | null;
  page: number;
  pageSize?: number;
}): { products: PublicProductDTO[]; total: number } {
  const pageSize = opts.pageSize ?? 48;
  const all = searchPublicProductsAdvanced({
    categorySlug: opts.categorySlug,
    standardQuery: opts.facet?.standardQuery,
    strengthClass: opts.facet?.strengthClass,
    diameter: opts.facet?.diameter,
    materialTokens: opts.facet?.materialTokens,
    limit: 500,
  });

  const offset = Math.max(0, (opts.page - 1) * pageSize);
  return {
    products: all.slice(offset, offset + pageSize),
    total: all.length,
  };
}
