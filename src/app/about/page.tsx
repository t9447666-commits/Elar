import type { Metadata } from "next";
import SiteFooter from "@/components/SiteFooter";
import Link from "next/link";
import { COMPANY_REQUISITES } from "@/lib/company/requisites";

export const metadata: Metadata = {
  title:
    "О компании ЭЛАР (ELAR.GROUP) — Доставка и условия отгрузки крепежа с НДС 22%",
  description:
    "Условия оптовой поставки, оплаты и доставки крепежа ELAR.GROUP (ООО «Система ресурсов»). Самовывоз со склада Ломоносов / Петергоф, доставка по СПб, Москве и РФ от 30 000 ₽ с НДС 22%.",
  alternates: {
    canonical: "/about",
  },
};

const BREADCRUMB_LD = {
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
      name: "О компании",
      item: "https://elar.group/about",
    },
  ],
};

export default function AboutPage() {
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
            <Link href="/contacts" className="text-slate-300 hover:text-white">
              Контакты и реквизиты
            </Link>
            <a href={COMPANY_REQUISITES.phoneHref} className="font-mono font-semibold text-amber-400 hover:text-amber-300 whitespace-nowrap">{COMPANY_REQUISITES.phoneDisplay}</a>
          </nav>
        </div>
      </header>

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6 flex-1">
        <div className="text-xs font-mono text-slate-500">
          <Link href="/" className="hover:underline">
            Главная
          </Link>{" "}
          / <span>О компании</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-[#0f172a]">
          О компании {COMPANY_REQUISITES.brand} ({COMPANY_REQUISITES.shortName})
        </h1>

        <section className="rounded-xl bg-white border border-slate-200 p-6 space-y-4 text-sm leading-relaxed text-slate-700">
          <p>
            <strong>{COMPANY_REQUISITES.brand}</strong> — федеральная B2B-платформа
            оптовых поставок промышленного крепежа и метизов по стандартам{" "}
            <strong>DIN, ГОСТ, ISO</strong>. Работаем исключительно с юридическими
            лицами и индивидуальными предпринимателями по безналичному расчёту{" "}
            <strong>с НДС 22%</strong>.
          </p>
          <p>
            Минимальная сумма заказа — <strong>от 30 000 ₽</strong>. Собственный
            складской терминал расположен в Ленинградской области (Ломоносовский
            район, тер. Владимировка, зд. 1/1), отгрузки выполняются по
            Санкт-Петербургу, Ленинградской области, Москве, Московской области,
            СЗФО, ЦФО и во все промышленные регионы РФ через ведущие ТК.
          </p>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <div className="text-xs font-mono text-slate-500 uppercase">
              Формат работы
            </div>
            <div className="mt-1 font-bold text-base">Только ЮЛ и ИП · с НДС 22%</div>
            <p className="mt-1 text-xs text-slate-600">
              Полный пакет закрывающих документов (УПД / счёт-фактура) и ЭДО.
            </p>
          </div>
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <div className="text-xs font-mono text-slate-500 uppercase">
              Минимальный заказ
            </div>
            <div className="mt-1 font-bold text-base">От 30 000 ₽</div>
            <p className="mt-1 text-xs text-slate-600">
              Сборка спецификаций из Excel/текста и расчёт веса для ТК за 5 секунд.
            </p>
          </div>
          <div className="rounded-xl bg-white border border-slate-200 p-5">
            <div className="text-xs font-mono text-slate-500 uppercase">
              График работы
            </div>
            <div className="mt-1 font-bold text-base">Пн–Пт 09:00–19:00</div>
            <p className="mt-1 text-xs text-slate-600">
              Склад и отдел продаж:{" "}
              <a
                href={COMPANY_REQUISITES.phoneHref}
                className="font-mono font-semibold text-[#1d4ed8] hover:underline"
              >
                {COMPANY_REQUISITES.phoneDisplay}
              </a>
            </p>
          </div>
        </section>

        <section
          id="delivery"
          className="rounded-xl bg-white border border-slate-200 p-6 space-y-4 text-sm leading-relaxed text-slate-700"
        >
          <h2 className="text-lg sm:text-xl font-bold text-[#0f172a]">
            Доставка и условия отгрузки
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-1.5">
              <div className="font-bold text-[#0f172a]">
                1. Самовывоз — Склад Ломоносов / Петергоф
              </div>
              <p className="text-xs sm:text-sm text-slate-600">
                Отгрузка позиций из наличия собственного склада ({COMPANY_REQUISITES.warehouseAddress}) выполняется в день поступления оплаты или на следующий рабочий день (Пн–Пт 09:00–19:00). Позиции с удалённого склада комплектуются к отгрузке за 1–2 рабочих дня.
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-1.5">
              <div className="font-bold text-[#0f172a]">
                2. Доставка по Санкт-Петербургу, ЛО, Москве и всей РФ
              </div>
              <p className="text-xs sm:text-sm text-slate-600">
                Оперативная автодоставка по Санкт-Петербургу и Ленинградской области, регулярные отправки в Москву, МО и все регионы России через ТК «Деловые Линии», «ПЭК», «СДЭК», «Байкал Сервис». Вес партии для ТК рассчитывается автоматически при сборке заказа на сайте.
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-1.5">
              <div className="font-bold text-[#0f172a]">
                3. Оплата по счёту с НДС 22% и документооборот (ЭДО)
              </div>
              <p className="text-xs sm:text-sm text-slate-600">
                Работаем строго с юридическими лицами и ИП по безналичному расчёту (минимальная сумма счёта — 30 000 ₽ с НДС 22%). Передаём УПД, счета-фактуры и сертификаты качества на крепёж как в бумажном виде, так и через ЭДО (Диадок / СБИС).
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-1.5">
              <div className="font-bold text-[#0f172a]">
                4. Поштучный расчёт и комплектация спецификаций
              </div>
              <p className="text-xs sm:text-sm text-slate-600">
                Все цены на платформе указаны за 1 штуку с учётом НДС 22%. По позициям собственного склада отгружаем точное количество в штуках; по отдельным заводским позициям с удалённого склада менеджер при выставлении счёта при необходимости согласует округление до стандартной заводской коробки.
              </p>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
