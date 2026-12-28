import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { COMPANY_REQUISITES } from "@/lib/company/requisites";
import {
  findProductAnalogs,
  getPublicProductBySlug,
} from "@/lib/db/public-queries";
import { getYandexImagePath } from "@/lib/media/blueprint-map";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

function formatRub(val: number): string {
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = getPublicProductBySlug(slug);
  if (!product) {
    return { title: "Товар не найден — ELAR.GROUP" };
  }
  const title = `${product.name} — купить оптом от ${formatRub(product.pricePerPieceRub)} ₽/шт. | ELAR.GROUP`;
  const description = `${product.name} (артикул #${product.sku}). Оптовая поставка крепежа и метизов для ЮЛ и ИП с НДС 22%. Склад Ломоносов и Удаленный склад. Минимальный заказ от 30 000 ₽.`;
  const canonicalPath = `/product/${product.slug}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title,
      description,
      url: canonicalPath,
      type: "website",
      siteName: "ELAR.GROUP",
      locale: "ru_RU",
      images: [
        {
          url: getYandexImagePath(product.categoryName || product.name),
          alt: product.name,
        },
      ],
    },
  };
}

async function ProductCardContent({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = getPublicProductBySlug(slug);
  if (!product) {
    notFound();
  }

  const analogs = findProductAnalogs(product.sku, 6);
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://elar.group"
  ).replace(/\/$/, "");

  const productDescription = [
    product.name,
    product.standardCode ? `Стандарт: ${product.standardCode}.` : null,
    product.strengthClass ? `Класс прочности: ${product.strengthClass}.` : null,
    product.coating ? `Покрытие: ${product.coating}.` : null,
    "Оптовая поставка для ЮЛ и ИП с НДС 22% от 30 000 ₽. Отгрузка со склада в ЛО и доставка по РФ.",
  ]
    .filter(Boolean)
    .join(" ");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    sku: product.sku,
    mpn: product.sku,
    name: product.name,
    description: productDescription,
    image: `${siteUrl}${getYandexImagePath(product.categoryName || product.name)}`,
    category: product.categoryName || "Крепеж и метизы",
    brand: { "@type": "Brand", name: "ELAR.GROUP" },
    offers: {
      "@type": "Offer",
      url: `${siteUrl}/product/${product.slug}`,
      priceCurrency: "RUB",
      price: product.pricePerPieceRub.toFixed(2),
      itemCondition: "https://schema.org/NewCondition",
      availability: "https://schema.org/InStock",
      seller: { "@type": "Organization", name: "ЭЛАР (ELAR.GROUP)" },
    },
  };

  const breadcrumbItems: Array<{
    "@type": string;
    position: number;
    name: string;
    item: string;
  }> = [
    { "@type": "ListItem", position: 1, name: "Главная", item: `${siteUrl}/` },
  ];
  if (product.categorySlug && product.categoryName) {
    breadcrumbItems.push({
      "@type": "ListItem",
      position: 2,
      name: product.categoryName,
      item: `${siteUrl}/catalog/${product.categorySlug}`,
    });
  }
  breadcrumbItems.push({
    "@type": "ListItem",
    position: breadcrumbItems.length + 1,
    name: product.name,
    item: `${siteUrl}/product/${product.slug}`,
  });

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbItems,
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbLd).replace(/</g, "\\u003c"),
        }}
      />

      <header className="bg-[#0f172a] text-white border-b border-slate-800 px-4 sm:px-6 py-3">
        <div className="max-w-[1720px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded bg-[#d97706] flex items-center justify-center font-mono font-bold text-sm">
              EL
            </span>
            <span className="font-bold tracking-tight">ELAR.GROUP</span>
          </Link>
          <div className="flex items-center gap-3 text-xs font-mono">
            <span className="text-amber-400">ОПТ ОТ 30 000 ₽ · НДС 22%</span>
            <a
              href={COMPANY_REQUISITES.phoneHref}
              className="text-slate-200 hover:text-white"
            >
              {COMPANY_REQUISITES.phoneDisplay}
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-[1720px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6 flex-1">
        <nav className="text-xs font-mono text-[#475569] flex flex-wrap gap-1.5">
          <Link href="/" className="text-[#1d4ed8] hover:underline">
            Терминал подбора
          </Link>
          <span>/</span>
          <span>{product.categoryName || "Крепеж"}</span>
          <span>/</span>
          <span className="text-[#0f172a]">#{product.sku}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-xl overflow-hidden border border-slate-300 bg-[#0f172a]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.blueprintPath}
              alt={`${product.name} — чертеж ELAR.GROUP`}
              className="w-full h-auto block"
            />
          </div>

          <div className="lg:col-span-7 rounded-xl bg-white border border-[#e2e8f0] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
              <span className="px-2 py-0.5 rounded bg-slate-100 text-[#475569]">
                SKU #{product.sku}
              </span>
              {product.standardCode && (
                <span className="px-2 py-0.5 rounded bg-blue-50 text-[#1d4ed8] font-semibold">
                  {product.standardCode}
                </span>
              )}
              {product.isHighStrength && (
                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
                  ВЫСОКОПРОЧНЫЙ
                </span>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl font-bold leading-snug">
              {product.name}
            </h1>

            <div className="rounded-lg bg-[#f8fafc] border border-[#e2e8f0] p-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="text-[11px] font-mono text-[#475569]">
                  ЦЕНА ЗА 1 ШТУКУ (С НДС 22%)
                </div>
                <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#0f172a]">
                  {formatRub(product.pricePerPieceRub)} ₽{" "}
                  <span className="text-sm font-normal text-[#475569]">
                    / шт.
                  </span>
                </div>
                <div className="text-xs font-mono text-[#475569] mt-1 tabular-nums">
                  Заводская тара: {product.packPieces} шт. ({formatRub(product.pricePerPackRub)} ₽)
                  {product.pricePerKgRub > 0
                    ? ` · ${product.pricePerKgRub.toFixed(0)} ₽/кг`
                    : ""}
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {product.lomonosovQty > 0 && (
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-xs">
                      Склад Ломоносов: {product.lomonosovQty.toLocaleString("ru-RU")} шт.
                    </span>
                  )}
                  {product.remoteInStock && (
                    <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 font-mono text-xs">
                      Удаленный склад: в наличии (1–3 дн.)
                    </span>
                  )}
                </div>
              </div>

              <Link
                href="/"
                className="px-4 py-2.5 rounded-lg bg-[#d97706] hover:bg-[#b45309] text-white text-sm font-semibold transition-colors"
              >
                Открыть в терминале подбора →
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                <div className="text-[#475569]">Диаметр / Длина</div>
                <div className="font-mono font-semibold mt-0.5">
                  {product.diameter || "—"}
                  {product.lengthMm ? ` × ${product.lengthMm} мм` : ""}
                </div>
              </div>
              <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                <div className="text-[#475569]">Прочность / Твердость</div>
                <div className="font-mono font-semibold mt-0.5">
                  {product.strengthClass || product.hardness || "—"}
                </div>
              </div>
              <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                <div className="text-[#475569]">Покрытие</div>
                <div className="font-semibold mt-0.5">
                  {product.coating || "Без покрытия"}
                </div>
              </div>
              <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                <div className="text-[#475569]">Фасовка упаковки</div>
                <div className="font-mono font-semibold mt-0.5">
                  {product.packPieces} шт.
                </div>
              </div>
              <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                <div className="text-[#475569]">Вес упаковки</div>
                <div className="font-mono font-semibold mt-0.5">
                  {product.packWeightKg > 0 ? `${product.packWeightKg} кг` : "—"}
                </div>
              </div>
              <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                <div className="text-[#475569]">Условия продажи</div>
                <div className="font-semibold mt-0.5">
                  ЮЛ/ИП от 30 000 ₽
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Применимые аналоги */}
        {analogs.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-base font-bold">
              Применимые аналоги (DIN ↔ ГОСТ ↔ ISO и замены)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {analogs.map((an) => (
                <Link
                  key={an.sku}
                  href={`/product/${an.slug}`}
                  className="rounded-lg bg-white border border-[#e2e8f0] hover:border-[#1d4ed8] p-3.5 transition-colors space-y-1"
                >
                  <div className="text-[11px] font-mono text-[#1d4ed8]">
                    {an.standardCode || `#${an.sku}`}
                  </div>
                  <div className="text-sm font-semibold line-clamp-2">
                    {an.name}
                  </div>
                  <div className="text-xs font-mono text-[#475569] tabular-nums">
                    {formatRub(an.pricePerPackRub)} ₽/уп ({an.packPieces} шт)
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default function ProductPage(props: ProductPageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center font-mono text-xs">
          Загрузка карточки товара ELAR.GROUP...
        </div>
      }
    >
      <ProductCardContent {...props} />
    </Suspense>
  );
}
