import type { Metadata } from "next";
import Link from "next/link";
import { COMPANY_REQUISITES } from "@/lib/company/requisites";

export const metadata: Metadata = {
  title: `Политика обработки персональных данных — ${COMPANY_REQUISITES.brand}`,
  description: `Политика конфиденциальности и обработки персональных данных ${COMPANY_REQUISITES.shortName} в соответствии с 152-ФЗ РФ.`,
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a]">
      <header className="bg-[#0f172a] text-white border-b border-slate-800 px-4 sm:px-6 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded bg-[#d97706] flex items-center justify-center font-mono font-bold text-sm">
              EL
            </span>
            <span className="font-bold tracking-tight">
              {COMPANY_REQUISITES.brand}
            </span>
          </Link>
          <Link
            href="/"
            className="text-xs font-mono text-amber-400 hover:underline"
          >
            ← Вернуться в терминал подбора
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="bg-white border border-[#e2e8f0] rounded-xl p-6 sm:p-8 space-y-5 text-sm leading-relaxed text-[#334155]">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0f172a]">
              Политика обработки персональных данных (152-ФЗ РФ)
            </h1>
            <p className="text-xs font-mono text-[#64748b] mt-1">
              Оператор: {COMPANY_REQUISITES.fullName} · ИНН{" "}
              {COMPANY_REQUISITES.inn} · ОГРН {COMPANY_REQUISITES.ogrn}
            </p>
          </div>

          <section className="space-y-2">
            <h2 className="font-bold text-base text-[#0f172a]">
              1. Общие положения
            </h2>
            <p>
              Настоящая Политика определяет порядок обработки и защиты данных
              представителей юридических лиц и индивидуальных предпринимателей
              на платформе <strong>{COMPANY_REQUISITES.brand}</strong>{" "}
              (оператор — {COMPANY_REQUISITES.shortName}, адрес:{" "}
              {COMPANY_REQUISITES.legalAddress}) в соответствии с Федеральным
              законом от 27.07.2006 № 152-ФЗ «О персональных данных».
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-base text-[#0f172a]">
              2. Цели и состав обрабатываемых данных
            </h2>
            <p>
              Данные (ФИО контактного лица, рабочий телефон, адрес электронной
              почты, реквизиты организации/ИП, ИНН) обрабатываются исключительно
              для подготовки коммерческих предложений, выставления счетов с НДС
              22%, проверки контрагента по открытым реестрам ФНС/ЕГРЮЛ и
              организации отгрузки крепежа и метизов.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-base text-[#0f172a]">
              3. Локализация баз данных и защита (ст. 18 152-ФЗ РФ)
            </h2>
            <p>
              Хранение и обработка баз данных заказов и контактных сведений
              осуществляется строго на серверах, расположенных на территории
              Российской Федерации. Передача данных третьим лицам не
              производится, за исключением транспортных компаний в объеме,
              необходимом для доставки оплаченного заказа.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-base text-[#0f172a]">
              4. Контакты оператора
            </h2>
            <p className="font-mono text-xs bg-slate-50 border border-slate-200 rounded p-3">
              {COMPANY_REQUISITES.fullName}
              <br />
              ИНН {COMPANY_REQUISITES.inn} / КПП {COMPANY_REQUISITES.kpp} / ОГРН{" "}
              {COMPANY_REQUISITES.ogrn}
              <br />
              Тел.:{" "}
              <a
                href={COMPANY_REQUISITES.phoneHref}
                className="text-[#1d4ed8] hover:underline"
              >
                {COMPANY_REQUISITES.phoneDisplay}
              </a>{" "}
              · E-mail:{" "}
              <a
                href={`mailto:${COMPANY_REQUISITES.email}`}
                className="text-[#1d4ed8] hover:underline"
              >
                {COMPANY_REQUISITES.email}
              </a>
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
