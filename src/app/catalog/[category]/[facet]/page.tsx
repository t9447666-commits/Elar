import type { Metadata } from "next";
import SiteFooter from "@/components/SiteFooter";
import { COMPANY_REQUISITES } from "@/lib/company/requisites";
import Link from "next/link";
import { permanentRedirect } from "next/navigation";
import { getDb } from "@/lib/db";
import {
  getCatalogFacetProducts,
  getCategoryInfo,
  parseFacetSlug,
} from "@/lib/seo/facets";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ category: string; facet: string }>;
  searchParams: Promise<{ page?: string }>;
}): Promise<Metadata> {
  const { category, facet } = await params;
  const sp = await searchParams;
  const page = Math.max(1, Number.parseInt(sp.page || "1", 10) || 1);
  const info = getCategoryInfo(category);
  const parsed = parseFacetSlug(facet);
  if (!info || !parsed) return { title: "Подбор крепежа — ELAR.GROUP" };

  const pageSuffix = page > 1 ? ` — Страница ${page}` : "";
  return {
    title: `${info.name} (${parsed.label}) оптом — ELAR.GROUP | СПб, Москва, РФ (с НДС 22%)${pageSuffix}`,
    description: `Оптовые поставки: ${info.name.toLowerCase()} — ${parsed.label}. Заказ от 30 000 ₽ с НДС 22% по СПб, ЛО, Москве, МО и всей РФ.`,
    alternates: { canonical: `/catalog/${info.slug}/${parsed.slug}` },
  };
}

export default async function CatalogFacetPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string; facet: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { category, facet } = await params;
  const sp = await searchParams;
  const page = Math.max(1, Number.parseInt(sp.page || "1", 10) || 1);
  const pageSize = 48;

  const parsed = parseFacetSlug(facet);
  if (!parsed) {
    const db = getDb();
    const numericId = /^\d+$/.test(facet) ? Number.parseInt(facet, 10) : -1;
    const row = db
      .prepare(
        `SELECT slug FROM products WHERE is_active = 1 AND (slug = ? OR sku = ? OR id = ?) LIMIT 1`
      )
      .get(facet, facet, numericId) as { slug: string } | undefined;
    if (row?.slug) permanentRedirect(`/product/${row.slug}`);
    const catInfo = getCategoryInfo(category);
    permanentRedirect(catInfo ? `/catalog/${catInfo.slug}` : "/");
  }

  const info = getCategoryInfo(category);
  if (!info) permanentRedirect("/");

  const { products, total } = getCatalogFacetProducts({
    categorySlug: info.slug,
    facet: parsed,
    page,
    pageSize,
  });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const pageSuffix = page > 1 ? ` — Страница ${page}` : "";

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Главная", item: "https://elar.group/" },
      { "@type": "ListItem", position: 2, name: info.name, item: `https://elar.group/catalog/${info.slug}` },
      { "@type": "ListItem", position: 3, name: parsed.label, item: `https://elar.group/catalog/${info.slug}/${parsed.slug}` },
    ],
  };

  return (
    <div className="min-h-dvh bg-[#f8fafc] text-[#0f172a] flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <header className="bg-[#0f172a] text-white border-b border-slate-800 px-4 sm:px-6 py-4">
        <div className="max-w-[1720px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="font-mono font-bold text-lg tracking-tight">
            ELAR<span className="text-amber-400">.GROUP</span>
          </Link>
          <div className="flex items-center gap-4 text-xs font-mono">
            <Link href={`/catalog/${info.slug}`} className="text-amber-400 hover:underline">
              ← Все товары раздела «{info.name}»
            </Link>
            <Link href="/spravochnik" className="text-slate-300 hover:text-white">
              Справочник
            </Link>
            <a href={COMPANY_REQUISITES.phoneHref} className="font-mono font-semibold text-amber-400 hover:text-amber-300 whitespace-nowrap">{COMPANY_REQUISITES.phoneDisplay}</a>
          </div>
        </div>
      </header>

      <main className="max-w-[1720px] w-full mx-auto px-4 sm:px-6 py-6 space-y-5 flex-1">
        <div className="text-xs font-mono text-slate-500">
          <Link href="/" className="hover:underline">Главная</Link> /{" "}
          <Link href={`/catalog/${info.slug}`} className="hover:underline">{info.name}</Link> /{" "}
          <span>{parsed.label}</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-[#0f172a]">
          {info.name} — {parsed.label} (с НДС 22%){pageSuffix}
        </h1>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {products.map((p) => (
            <Link
              key={p.sku}
              href={`/product/${p.slug}`}
              className="rounded-lg bg-white border border-slate-200 hover:border-amber-500 p-4 flex flex-col justify-between gap-2 transition-colors"
            >
              <div>
                <div className="text-[11px] font-mono text-slate-500">{p.standardCode || p.sku}</div>
                <div className="font-medium text-sm text-[#0f172a] mt-0.5 line-clamp-2">{p.name}</div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="font-mono font-bold text-sm text-[#0f172a]">{p.pricePerPieceRub.toFixed(2)} ₽/шт</span>
                <span className="text-[11px] font-mono text-emerald-700">с НДС 22%</span>
              </div>
            </Link>
          ))}
        </div>

        {totalPages > 1 && (
          <div className="flex flex-wrap items-center gap-2 pt-4">
            {Array.from({ length: Math.min(totalPages, 15) }, (_, i) => i + 1).map((pNum) => (
              <Link
                key={pNum}
                href={pNum === 1 ? `/catalog/${info.slug}/${parsed.slug}` : `/catalog/${info.slug}/${parsed.slug}?page=${pNum}`}
                className={`px-3 py-1 rounded font-mono text-xs border ${
                  pNum === page
                    ? "bg-[#0f172a] text-white border-[#0f172a]"
                    : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
                }`}
              >
                {pNum}
              </Link>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
