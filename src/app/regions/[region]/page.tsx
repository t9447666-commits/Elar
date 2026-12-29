import type { Metadata } from "next";
import SiteFooter from "@/components/SiteFooter";
import Link from "next/link";
import { notFound } from "next/navigation";
import { COMPANY_REQUISITES } from "@/lib/company/requisites";
import { getPublicCategories } from "@/lib/db/public-queries";
import { REGION_LANDINGS, REGION_LIST } from "@/lib/seo/regions";

export function generateStaticParams() {
  return REGION_LIST.map((r) => ({ region: r.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ region: string }>;
}): Promise<Metadata> {
  const { region } = await params;
  const cfg = REGION_LANDINGS[region];
  if (!cfg) {
    return { title: "Региональные поставки — ELAR.GROUP" };
  }

  const canonical = `/regions/${cfg.slug}`;
  return {
    title: cfg.title,
    description: cfg.description,
    alternates: { canonical },
    openGraph: {
      title: cfg.title,
      description: cfg.description,
      url: canonical,
      type: "website",
      siteName: "ELAR.GROUP",
      locale: "ru_RU",
    },
  };
}

export default async function RegionLandingPage({
  params,
}: {
  params: Promise<{ region: string }>;
}) {
  const { region } = await params;
  const cfg = REGION_LANDINGS[region];
  if (!cfg) notFound();

  const categories = getPublicCategories().slice(0, 12);

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Главная",
        item: "https://elar.group/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: cfg.shortTitle,
        item: `https://elar.group/regions/${cfg.slug}`,
      },
    ],
  };

  return (
    <div className="min-h-dvh bg-[#f8fafc] text-[#0f172a] flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbLd).replace(/</g, "\\u003c"),
        }}
      />

      <header className="bg-[#0f172a] text-white border-b border-slate-800 px-4 sm:px-6 py-4">
        <div className="max-w-[1720px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="font-mono font-bold text-lg tracking-tight">
            ELAR<span className="text-amber-400">.GROUP</span>
          </Link>
          <nav className="flex flex-wrap items-center gap-4 text-xs font-mono">
            <Link href="/" className="text-amber-400 hover:underline">
              ← Каталог-терминал
            </Link>
            <Link href="/standards" className="text-slate-300 hover:text-white">
              DIN ↔ ГОСТ ↔ ISO
            </Link>
            <Link href="/calculator" className="text-slate-300 hover:text-white">
              Калькулятор веса
            </Link>
            <Link href="/contacts" className="text-slate-300 hover:text-white">
              Контакты
            </Link>
            <a href={COMPANY_REQUISITES.phoneHref} className="font-mono font-semibold text-amber-400 hover:text-amber-300 whitespace-nowrap">{COMPANY_REQUISITES.phoneDisplay}</a>
          </nav>
        </div>
      </header>

      <main className="max-w-[1720px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6 flex-1">
        <div className="text-xs font-mono text-slate-500">
          <Link href="/" className="hover:underline">
            Главная
          </Link>{" "}
          / <span>Регионы поставок</span> / <span>{cfg.shortTitle}</span>
        </div>

        <section className="rounded-2xl bg-[#0f172a] text-white p-6 sm:p-8 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-mono">
            <span>ТОЛЬКО ЮЛ И ИП · С НДС 22% · ЗАКАЗ ОТ 30 000 ₽</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold leading-tight">
            {cfg.h1}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-4xl">
            {cfg.deliveryLead}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/?import=1"
              className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition"
            >
              Загрузить спецификацию (Excel / список)
            </Link>
            <Link
              href="/"
              className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-medium text-sm transition"
            >
              Открыть каталог и шахматку размеров
            </Link>
            <a
              href={COMPANY_REQUISITES.telegramBotUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-lg border border-slate-600 hover:border-amber-400 text-slate-200 text-sm transition"
            >
              Отправить заявку в Telegram-бот
            </a>
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 rounded-xl bg-white border border-slate-200 p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#0f172a]">
              Логистика и условия отгрузки: {cfg.areaLabel}
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">{cfg.seoIntro}</p>
            <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
              {cfg.logisticsBullets.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="pt-2">
              <div className="text-xs font-mono uppercase text-slate-500 mb-2">
                Ключевые направления доставки
              </div>
              <div className="flex flex-wrap gap-2">
                {cfg.cities.map((city) => (
                  <span
                    key={city}
                    className="px-2.5 py-1 rounded bg-slate-100 text-slate-800 text-xs font-mono"
                  >
                    {city}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <aside className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#0f172a]">
              Реквизиты и контакты B2B
            </h2>
            <div className="space-y-2 text-sm text-slate-700">
              <div>
                <span className="text-slate-500">Поставщик:</span>{" "}
                <strong>{COMPANY_REQUISITES.shortName}</strong>
              </div>
              <div>
                <span className="text-slate-500">ИНН / КПП:</span>{" "}
                <span className="font-mono">
                  {COMPANY_REQUISITES.inn} / {COMPANY_REQUISITES.kpp}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Склад:</span>{" "}
                {COMPANY_REQUISITES.warehouseAddress}
              </div>
              <div>
                <span className="text-slate-500">График:</span> Пн–Пт 09:00–19:00
              </div>
              <div>
                <span className="text-slate-500">Телефон:</span>{" "}
                <a
                  href={COMPANY_REQUISITES.phoneHref}
                  className="font-semibold text-amber-700 hover:underline"
                >
                  {COMPANY_REQUISITES.phoneDisplay}
                </a>
              </div>
              <div>
                <span className="text-slate-500">Email:</span>{" "}
                <a
                  href={`mailto:${COMPANY_REQUISITES.email}`}
                  className="font-semibold text-amber-700 hover:underline"
                >
                  {COMPANY_REQUISITES.email}
                </a>
              </div>
            </div>
            <div className="border-t border-slate-200 pt-3">
              <div className="text-xs font-mono uppercase text-slate-500 mb-2">
                Другие регионы поставок
              </div>
              <div className="flex flex-col gap-1.5 text-sm">
                {REGION_LIST.filter((r) => r.slug !== cfg.slug).map((r) => (
                  <Link
                    key={r.slug}
                    href={`/regions/${r.slug}`}
                    className="text-amber-700 hover:underline font-medium"
                  >
                    → {r.shortTitle}
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </section>

        <section className="rounded-xl bg-white border border-slate-200 p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#0f172a]">
            Разделы каталога крепежа для заказа в регионе «{cfg.shortTitle}»
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={`/catalog/${c.slug}`}
                className="rounded-lg border border-slate-200 hover:border-amber-500 p-3 transition flex flex-col justify-between"
              >
                <span className="font-semibold text-sm text-[#0f172a]">
                  {c.name}
                </span>
                <span className="text-xs font-mono text-slate-500 mt-1">
                  {c.productCount} позиций →
                </span>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
