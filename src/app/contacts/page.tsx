import type { Metadata } from "next";
import SiteFooter from "@/components/SiteFooter";
import Link from "next/link";
import { COMPANY_REQUISITES } from "@/lib/company/requisites";

export const metadata: Metadata = {
  title:
    "Контакты и реквизиты ELAR.GROUP — ООО «Система ресурсов» | Склад и отдел продаж",
  description:
    "Контакты, официальные реквизиты ООО «Система ресурсов» (ИНН 7840070398), адрес склада (Владимировка, зд. 1/1), график работы Пн–Пт 09:00–19:00 и схема проезда.",
  alternates: { canonical: "/contacts" },
};

const BREADCRUMB_LD = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Главная", item: "https://elar.group/" },
    { "@type": "ListItem", position: 2, name: "Контакты", item: "https://elar.group/contacts" },
  ],
};

export default function ContactsPage() {
  return (
    <div className="min-h-dvh bg-[#f8fafc] text-[#0f172a] flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(BREADCRUMB_LD) }}
      />
      <header className="bg-[#0f172a] text-white border-b border-slate-800 px-4 sm:px-6 py-4">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="font-mono font-bold text-lg tracking-tight">
            ELAR<span className="text-amber-400">.GROUP</span>
          </Link>
          <nav className="flex items-center gap-4 text-xs font-mono">
            <Link href="/" className="text-slate-300 hover:text-white">
              Каталог-терминал
            </Link>
            <Link href="/spravochnik" className="text-slate-300 hover:text-white">
              Справочник
            </Link>
            <Link href="/about" className="text-slate-300 hover:text-white">
              О компании
            </Link>
            <a href={COMPANY_REQUISITES.phoneHref} className="font-mono font-semibold text-amber-400 hover:text-amber-300 whitespace-nowrap">{COMPANY_REQUISITES.phoneDisplay}</a>
          </nav>
        </div>
      </header>

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6 flex-1">
        <div className="text-xs font-mono text-slate-500">
          <Link href="/" className="hover:underline">Главная</Link> / <span>Контакты</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-[#0f172a]">
          Контакты и реквизиты {COMPANY_REQUISITES.brand}
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="rounded-xl bg-white border border-slate-200 p-6 space-y-3 text-sm">
            <h2 className="font-bold text-base text-[#0f172a]">Отдел продаж и склад</h2>
            <div>
              <span className="text-slate-500">Телефон:</span>{" "}
              <a href={COMPANY_REQUISITES.phoneHref} className="font-mono font-semibold text-[#1d4ed8] hover:underline">
                {COMPANY_REQUISITES.phoneDisplay}
              </a>
            </div>
            <div>
              <span className="text-slate-500">E-mail:</span>{" "}
              <a href={`mailto:${COMPANY_REQUISITES.email}`} className="font-mono font-semibold text-[#1d4ed8] hover:underline">
                {COMPANY_REQUISITES.email}
              </a>
            </div>
            <div>
              <span className="text-slate-500">График работы:</span>{" "}
              <strong>Пн–Пт 09:00–19:00</strong> (Сб–Вс — выходной)
            </div>
            <div>
              <span className="text-slate-500">Адрес склада:</span>{" "}
              {COMPANY_REQUISITES.warehouseAddress}
            </div>
            <div className="pt-2 flex flex-wrap gap-2">
              <a href={COMPANY_REQUISITES.telegramBotUrl} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded bg-[#0f172a] text-white text-xs font-mono hover:bg-slate-800">
                Telegram-бот
              </a>
              <a href={COMPANY_REQUISITES.whatsappUrl} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded bg-emerald-700 text-white text-xs font-mono hover:bg-emerald-800">
                WhatsApp
              </a>
              <a href={COMPANY_REQUISITES.maxUrl} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded bg-blue-700 text-white text-xs font-mono hover:bg-blue-800">
                MAX
              </a>
            </div>
          </section>

          <section className="rounded-xl bg-white border border-slate-200 p-6 space-y-2 text-xs font-mono text-slate-700">
            <h2 className="font-sans font-bold text-base text-[#0f172a] mb-2">Официальные реквизиты</h2>
            <div>{COMPANY_REQUISITES.fullName}</div>
            <div>ИНН: {COMPANY_REQUISITES.inn} · КПП: {COMPANY_REQUISITES.kpp}</div>
            <div>ОГРН: {COMPANY_REQUISITES.ogrn} от {COMPANY_REQUISITES.ogrnDate}</div>
            <div>Юр. адрес: {COMPANY_REQUISITES.legalAddress}</div>
            <div className="pt-2 border-t border-slate-100">Банк: {COMPANY_REQUISITES.bank.name}</div>
            <div>Р/с: {COMPANY_REQUISITES.bank.rs}</div>
            <div>К/с: {COMPANY_REQUISITES.bank.ks}</div>
            <div>БИК: {COMPANY_REQUISITES.bank.bik}</div>
          </section>
        </div>

        <section className="rounded-xl bg-white border border-slate-200 p-6 space-y-2 text-sm text-slate-700">
          <h2 className="font-bold text-base text-[#0f172a]">Схема проезда</h2>
          <p>
            Складской комплекс расположен в Ломоносовском районе Ленинградской области,
            Низинское с.п., тер. производственно-административная зона Владимировка,
            зд. 1/1 (удобный заезд для большегрузного транспорта с КАД).
          </p>
          <a
            href={`https://yandex.ru/maps/?text=${encodeURIComponent("188501 Ленинградская область Владимировка 1/1")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-xs font-mono text-[#1d4ed8] hover:underline"
          >
            Открыть точку на Яндекс.Картах →
          </a>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
