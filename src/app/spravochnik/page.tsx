import type { Metadata } from "next";
import SiteFooter from "@/components/SiteFooter";
import { COMPANY_REQUISITES } from "@/lib/company/requisites";
import Link from "next/link";
import {
  getAllArticles,
  getArticlesByCategory,
  SPRAVOCHNIK_CATEGORIES,
} from "@/content/spravochnik";

export const metadata: Metadata = {
  title: "Справочник инженера по крепежу DIN и ГОСТ — ELAR.GROUP",
  description:
    "Инженерные статьи ELAR.GROUP: аналоги DIN/ГОСТ/ISO, классы прочности 5.8–12.9, расчёт веса шт ↔ кг и входной контроль оптовых партий от 30 000 ₽.",
  alternates: { canonical: "/spravochnik" },
};

const BREADCRUMB_LD = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Главная", item: "https://elar.group/" },
    {
      "@type": "ListItem",
      position: 2,
      name: "Справочник инженера",
      item: "https://elar.group/spravochnik",
    },
  ],
};

export default function SpravochnikPage() {
  const totalArticles = getAllArticles().length;

  return (
    <div className="min-h-dvh bg-[#f8fafc] text-[#0f172a] flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(BREADCRUMB_LD) }}
      />
      <header className="bg-[#0f172a] text-white border-b border-slate-800 px-4 sm:px-6 py-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="font-mono font-bold text-lg tracking-tight">
            ELAR<span className="text-amber-400">.GROUP</span>
          </Link>
          <nav className="flex flex-wrap items-center gap-4 text-xs font-mono">
            <Link href="/" className="text-amber-400 hover:underline">
              ← Каталог-терминал
            </Link>
            <Link href="/standards" className="text-slate-300 hover:text-white">
              Стандарты DIN/ГОСТ
            </Link>
            <Link href="/calculator" className="text-slate-300 hover:text-white">
              Калькулятор шт ↔ кг
            </Link>
            <a href={COMPANY_REQUISITES.phoneHref} className="font-mono font-semibold text-amber-400 hover:text-amber-300 whitespace-nowrap">{COMPANY_REQUISITES.phoneDisplay}</a>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10 flex-1">
        <div className="text-xs font-mono text-slate-500">
          <Link href="/" className="hover:underline">
            Главная
          </Link>{" "}
          / <span>Справочник инженера</span>
        </div>

        <section className="space-y-4">
          <div className="inline-block px-2.5 py-1 rounded bg-amber-100 text-amber-900 font-mono text-xs font-bold">
            БАЗА ЗНАНИЙ ELAR.GROUP · {totalArticles} МАТЕРИАЛА
          </div>
          <h1 className="text-2xl sm:text-4xl font-bold text-[#0f172a] tracking-tight">
            Справочник инженера по крепежу и метизам
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-3xl">
            Практические руководства для инженеров ПТО, конструкторов и
            снабженцев: точные таблицы взаимозаменяемости DIN ↔ ГОСТ ↔ ISO,
            механические нагрузки в МПа, расчёт массы партий и чек-листы
            приёмки.
          </p>

          <div className="flex flex-wrap gap-2 pt-2">
            {SPRAVOCHNIK_CATEGORIES.map((cat) => (
              <a
                key={cat.slug}
                href={`#${cat.slug}`}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-amber-500 text-xs font-mono font-bold text-slate-700 hover:text-amber-700 transition-colors"
              >
                {cat.shortTitle}
              </a>
            ))}
          </div>
        </section>

        {SPRAVOCHNIK_CATEGORIES.map((cat) => {
          const catArticles = getArticlesByCategory(cat.slug);
          if (catArticles.length === 0) return null;

          return (
            <section
              key={cat.slug}
              id={cat.slug}
              className="space-y-4 scroll-mt-6"
            >
              <div className="border-l-4 border-amber-500 pl-4">
                <h2 className="text-xl sm:text-2xl font-bold text-[#0f172a]">
                  {cat.title}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  {cat.description}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {catArticles.map((a) => (
                  <Link
                    href={`/spravochnik/${a.slug}`}
                    key={a.slug}
                    className="flex flex-col justify-between p-5 sm:p-6 bg-white rounded-xl border border-slate-200 hover:border-amber-500 transition-all shadow-sm group"
                  >
                    <div>
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {a.relatedStandards.slice(0, 3).map((st) => (
                          <span
                            key={st}
                            className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[11px]"
                          >
                            {st}
                          </span>
                        ))}
                      </div>
                      <h3 className="font-bold text-base sm:text-lg text-[#0f172a] mb-2 group-hover:text-amber-700 transition-colors">
                        {a.h1}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed mb-4">
                        {a.excerpt}
                      </p>
                    </div>
                    <div className="flex items-center justify-between text-xs font-mono text-slate-400 pt-3 border-t border-slate-100">
                      <span>{a.author}</span>
                      <span>
                        {a.updatedAt} · {a.readingMinutes} мин
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}

        <section className="rounded-xl bg-[#0f172a] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-bold">
              Нужно быстро просчитать спецификацию?
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              Оптовые поставки для ЮЛ и ИП от 30 000 ₽ с НДС 22%. Загрузите
              Excel или список позиций в каталог-терминал.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Link
              href="/"
              className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0f172a] font-mono text-xs font-bold transition-colors"
            >
              Открыть каталог →
            </Link>
            <Link
              href="/calculator"
              className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 font-mono text-xs transition-colors"
            >
              Калькулятор шт ↔ кг
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
