import Link from "next/link";
import { COMPANY_REQUISITES } from "@/lib/company/requisites";

export default function SiteFooter() {
  return (
    <footer className="bg-[#0f172a] text-slate-300 border-t border-slate-800 px-4 sm:px-6 py-6 text-xs print:hidden mt-auto">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-1">
          <div className="font-mono font-bold text-white text-sm">
            {COMPANY_REQUISITES.brand} · {COMPANY_REQUISITES.shortName}
          </div>
          <div className="text-slate-400">
            ИНН {COMPANY_REQUISITES.inn} · КПП {COMPANY_REQUISITES.kpp} · ОГРН{" "}
            {COMPANY_REQUISITES.ogrn}
          </div>
          <div className="text-slate-400">
            {COMPANY_REQUISITES.warehouseAddress}
          </div>
        </div>

        <div className="space-y-1">
          <div className="font-mono text-slate-400 uppercase text-[10px]">
            Отдел оптовых продаж (ЮЛ и ИП, НДС 22%)
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono">
            <a
              href={COMPANY_REQUISITES.phoneHref}
              className="text-white hover:text-amber-400 font-semibold"
            >
              {COMPANY_REQUISITES.phoneDisplay}
            </a>
            <a
              href={`mailto:${COMPANY_REQUISITES.email}`}
              className="text-amber-400 hover:underline"
            >
              {COMPANY_REQUISITES.email}
            </a>
          </div>
          <div className="text-slate-400 font-mono">
            <a
              href={COMPANY_REQUISITES.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-400 hover:underline"
            >
              WhatsApp {COMPANY_REQUISITES.messengerPhoneDisplay}
            </a>{" "}
            ·{" "}
            <a
              href={COMPANY_REQUISITES.maxUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:underline"
            >
              MAX
            </a>{" "}
            · Telegram:{" "}
            <a
              href={COMPANY_REQUISITES.telegramBotUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky-400 hover:underline"
            >
              @ELAR_service_bot
            </a>
          </div>
        </div>

        <div className="space-y-1 md:text-right text-slate-400">
          <div className="font-mono text-slate-300">
            {COMPANY_REQUISITES.bank.name}
          </div>
          <div className="font-mono text-[11px]">
            Р/С {COMPANY_REQUISITES.bank.rs} · БИК {COMPANY_REQUISITES.bank.bik}
          </div>
          <div className="text-[11px] text-slate-500">
            Обработка данных по{" "}
            <Link
              href="/privacy"
              className="text-slate-300 underline hover:text-amber-400"
            >
              152-ФЗ РФ
            </Link>
            . Оптовые поставки с НДС 22% от 30 000 ₽ · Склад Ломоносов / Петергоф.
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-slate-500">Регионы:</span>
          <Link href="/regions/spb" className="hover:text-amber-400">
            СПб и ЛО
          </Link>
          <Link href="/regions/msk" className="hover:text-amber-400">
            Москва и МО
          </Link>
          <Link href="/regions/rf" className="hover:text-amber-400">
            Промышленные регионы РФ
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/spravochnik" className="hover:text-amber-400">
            Справочник инженера
          </Link>
          <Link href="/standards" className="hover:text-amber-400">
            DIN ↔ ГОСТ ↔ ISO
          </Link>
          <Link href="/calculator" className="hover:text-amber-400">
            Калькулятор веса
          </Link>
          <Link href="/account" className="hover:text-amber-400">
            Личный кабинет
          </Link>
          <Link href="/about" className="hover:text-amber-400">
            О компании и доставке
          </Link>
          <Link href="/contacts" className="hover:text-amber-400">
            Контакты
          </Link>
        </div>
      </div>
    </footer>
  );
}
