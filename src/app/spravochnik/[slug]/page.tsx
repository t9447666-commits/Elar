import type { Metadata } from "next";
import SiteFooter from "@/components/SiteFooter";
import { COMPANY_REQUISITES } from "@/lib/company/requisites";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getAllArticles,
  getArticleBySlug,
  getCategoryMeta,
  getRelatedArticles,
} from "@/content/spravochnik";

export function generateStaticParams() {
  return getAllArticles().map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const a = getArticleBySlug(slug);
  if (!a) return {};

  return {
    title: a.seoTitle,
    description: a.seoDescription,
    alternates: { canonical: `/spravochnik/${a.slug}` },
    openGraph: {
      type: "article",
      title: a.seoTitle,
      description: a.seoDescription,
      url: `https://elar.group/spravochnik/${a.slug}`,
      publishedTime: a.publishedAt,
      modifiedTime: a.updatedAt,
      authors: [a.author],
      images: [`https://elar.group/images/spravochnik/${a.slug}.svg`],
    },
  };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const a = getArticleBySlug(slug);
  if (!a) notFound();

  const category = getCategoryMeta(a.category);
  const related = getRelatedArticles(a.slug, 2);
  const canonicalUrl = `https://elar.group/spravochnik/${a.slug}`;

  const articleLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.h1,
    description: a.seoDescription,
    author: {
      "@type": "Person",
      name: a.author,
      jobTitle: a.authorRole,
    },
    publisher: {
      "@type": "Organization",
      name: "ELAR.GROUP (ООО «Система ресурсов»)",
      url: "https://elar.group",
    },
    datePublished: a.publishedAt,
    dateModified: a.updatedAt,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonicalUrl,
    },
    image: `https://elar.group/images/spravochnik/${a.slug}.svg`,
  };

  const breadcrumbLd = {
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
      {
        "@type": "ListItem",
        position: 3,
        name: a.h1,
        item: canonicalUrl,
      },
    ],
  };

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: a.faq.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <div className="min-h-dvh bg-[#f8fafc] text-[#0f172a] flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />

      <header className="bg-[#0f172a] text-white border-b border-slate-800 px-4 sm:px-6 py-4">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="font-mono font-bold text-lg tracking-tight">
            ELAR<span className="text-amber-400">.GROUP</span>
          </Link>
          <nav className="flex flex-wrap items-center gap-4 text-xs font-mono">
            <Link href="/spravochnik" className="text-amber-400 hover:underline">
              ← Справочник
            </Link>
            <Link href="/standards" className="text-slate-300 hover:text-white">
              Стандарты
            </Link>
            <Link href="/calculator" className="text-slate-300 hover:text-white">
              Калькулятор
            </Link>
            <a href={COMPANY_REQUISITES.phoneHref} className="font-mono font-semibold text-amber-400 hover:text-amber-300 whitespace-nowrap">{COMPANY_REQUISITES.phoneDisplay}</a>
          </nav>
        </div>
      </header>

      <main className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8 flex-1">
        <nav aria-label="Breadcrumb" className="text-xs font-mono text-slate-500">
          <Link href="/" className="hover:underline">
            Главная
          </Link>{" "}
          /{" "}
          <Link href="/spravochnik" className="hover:underline">
            Справочник инженера
          </Link>
          {category ? (
            <>
              {" "}
              /{" "}
              <Link href={`/spravochnik#${category.slug}`} className="hover:underline">
                {category.shortTitle}
              </Link>
            </>
          ) : null}
        </nav>

        <header className="space-y-4">
          <h1 className="text-2xl sm:text-4xl font-bold text-[#0f172a] leading-tight">
            {a.h1}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            {a.excerpt}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-slate-500 border-y border-slate-200 py-3">
            <span className="font-bold text-[#0f172a]">Автор: {a.author}</span>
            <span className="hidden sm:inline text-slate-400">·</span>
            <span>{a.authorRole}</span>
            <span className="hidden sm:inline text-slate-400">·</span>
            <span>Обновлено: {a.updatedAt}</span>
            <span className="hidden sm:inline text-slate-400">·</span>
            <span>{a.readingMinutes} мин чтения</span>
          </div>
        </header>

        <section className="rounded-xl bg-white border border-slate-200 border-l-4 border-l-amber-500 p-5 sm:p-6 shadow-sm">
          <h2 className="text-sm font-mono uppercase tracking-wider font-bold text-amber-700 mb-3">
            Коротко для инженера и снабженца
          </h2>
          <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
            {a.tldr.map((point, idx) => (
              <li key={idx} className="flex gap-2.5">
                <span className="text-amber-500 font-bold shrink-0">▪</span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>

        <nav className="rounded-xl bg-slate-100/80 border border-slate-200 p-4 sm:p-5">
          <div className="text-xs font-mono uppercase text-slate-500 font-bold mb-2">
            Содержание статьи
          </div>
          <ol className="space-y-1.5 text-sm text-slate-700 list-decimal list-inside">
            {a.sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="hover:text-amber-700 hover:underline">
                  {s.heading}
                </a>
              </li>
            ))}
            <li>
              <a href="#faq" className="hover:text-amber-700 hover:underline">
                Частые вопросы снабженцев и инженеров
              </a>
            </li>
          </ol>
        </nav>

        <figure className="rounded-xl bg-white border border-slate-200 p-3 sm:p-4 shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/images/spravochnik/${a.slug}.svg`}
            alt={a.diagram.alt}
            width={800}
            height={360}
            className="w-full h-auto rounded-lg"
          />
          <figcaption className="text-xs text-slate-500 mt-3 px-1">
            {a.diagram.caption}
          </figcaption>
        </figure>

        <article className="space-y-10">
          {a.sections.map((s) => (
            <section key={s.id} id={s.id} className="space-y-4 scroll-mt-6">
              <h2 className="text-xl sm:text-2xl font-bold text-[#0f172a]">
                {s.heading}
              </h2>

              {s.paragraphs.map((p, idx) => (
                <p
                  key={idx}
                  className="text-sm sm:text-base text-slate-700 leading-relaxed"
                >
                  {p}
                </p>
              ))}

              {s.bullets && s.bullets.length > 0 ? (
                <ul className="space-y-2.5 bg-white rounded-xl border border-slate-200 p-4 sm:p-5 text-sm sm:text-base text-slate-700">
                  {s.bullets.map((b, idx) => (
                    <li key={idx} className="flex gap-2.5 leading-relaxed">
                      <span className="text-amber-600 font-bold shrink-0">→</span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              ) : null}

              {s.table ? (
                <div className="rounded-xl bg-white border border-slate-200 overflow-hidden shadow-sm">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-mono font-bold text-slate-600">
                    {s.table.caption}
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="bg-slate-50/70 border-b border-slate-200 font-mono text-slate-600">
                          {s.table.headers.map((h) => (
                            <th key={h} className="px-4 py-3 font-bold">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {s.table.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-slate-50">
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={`px-4 py-2.5 ${
                                  cIdx === 0
                                    ? "font-mono font-bold text-[#0f172a]"
                                    : "text-slate-700"
                                }`}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}

              {s.callout ? (
                <div
                  className={`rounded-xl p-4 sm:p-5 border text-sm leading-relaxed ${
                    s.callout.type === "warning"
                      ? "bg-amber-50 border-amber-300 text-amber-950"
                      : "bg-sky-50 border-sky-200 text-sky-950"
                  }`}
                >
                  <div className="font-mono text-xs font-bold uppercase mb-1">
                    {s.callout.type === "warning" ? "⚠ Внимание" : "✓ Практика"} ·{" "}
                    {s.callout.title}
                  </div>
                  <p>{s.callout.text}</p>
                </div>
              ) : null}
            </section>
          ))}
        </article>

        <section className="rounded-xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4 shadow-sm">
          <h2 className="text-base sm:text-lg font-bold text-[#0f172a]">
            Подобрать в каталоге ELAR.GROUP
          </h2>
          <div className="flex flex-wrap gap-2">
            {a.relatedStandards.map((st) => (
              <Link
                key={st}
                href={`/?q=${encodeURIComponent(st)}`}
                className="px-3 py-1.5 rounded-lg bg-[#0f172a] hover:bg-amber-600 text-white font-mono text-xs transition-colors"
              >
                Найти {st} →
              </Link>
            ))}
            {a.relatedFacets.map((f) => (
              <Link
                key={f.href}
                href={f.href}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-amber-100 text-[#0f172a] border border-slate-200 font-mono text-xs transition-colors"
              >
                {f.label}
              </Link>
            ))}
            {a.showCalculatorCta ? (
              <Link
                href="/calculator"
                className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-mono text-xs font-bold transition-colors"
              >
                Калькулятор шт ↔ кг
              </Link>
            ) : null}
          </div>
        </section>

        <section id="faq" className="space-y-4 scroll-mt-6">
          <h2 className="text-xl sm:text-2xl font-bold text-[#0f172a]">
            Частые вопросы
          </h2>
          <div className="space-y-3">
            {a.faq.map((item, idx) => (
              <details
                key={idx}
                open={idx === 0}
                className="rounded-xl bg-white border border-slate-200 p-4 sm:p-5 shadow-sm group"
              >
                <summary className="cursor-pointer font-bold text-sm sm:text-base text-[#0f172a] list-none flex items-center justify-between gap-3">
                  <span>{item.q}</span>
                  <span className="font-mono text-amber-600 text-lg shrink-0 group-open:rotate-45 transition-transform">
                    +
                  </span>
                </summary>
                <p className="mt-3 pt-3 border-t border-slate-100 text-sm text-slate-700 leading-relaxed">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        <section className="rounded-xl bg-[#0f172a] text-white p-6 sm:p-8 space-y-4">
          <div className="inline-block px-2.5 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30 font-mono text-xs">
            ТОЛЬКО ЮЛ И ИП · ОТ 30 000 ₽ · С НДС 22%
          </div>
          <h2 className="text-xl sm:text-2xl font-bold">
            Оптовая поставка крепежа по вашей спецификации
          </h2>
          <p className="text-sm text-slate-300 max-w-2xl">
            Загрузите Excel, PDF или вставьте список позиций текстом — система
            подберёт аналоги DIN ↔ ГОСТ, пересчитает вес и кратность упаковок,
            сформирует КП и проверит контрагента по ИНН.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/"
              className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0f172a] font-mono text-xs font-bold transition-colors"
            >
              Загрузить спецификацию в каталог →
            </Link>
            <Link
              href="/contacts"
              className="px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 font-mono text-xs transition-colors"
            >
              Контакты и реквизиты
            </Link>
          </div>
        </section>

        {related.length > 0 ? (
          <section className="space-y-4 pt-2">
            <h2 className="text-lg font-bold text-[#0f172a]">Читайте также</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {related.map((r) => (
                <Link
                  key={r.slug}
                  href={`/spravochnik/${r.slug}`}
                  className="p-4 bg-white rounded-xl border border-slate-200 hover:border-amber-500 transition-colors"
                >
                  <div className="font-bold text-sm text-[#0f172a] mb-1">
                    {r.h1}
                  </div>
                  <div className="text-xs font-mono text-slate-400">
                    {r.author} · {r.readingMinutes} мин чтения
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}
