import type { Metadata } from "next";
import SiteFooter from "@/components/SiteFooter";
import Link from "next/link";
import { COMPANY_REQUISITES } from "@/lib/company/requisites";

export const metadata: Metadata = {
  title: `Политика обработки персональных данных — ${COMPANY_REQUISITES.brand}`,
  description: `Политика конфиденциальности и обработки персональных данных ${COMPANY_REQUISITES.shortName} в соответствии с 152-ФЗ РФ.`,
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-dvh bg-[#f8fafc] text-[#0f172a] flex flex-col">
      <header className="bg-[#0f172a] text-white border-b border-slate-800 px-4 sm:px-6 py-3">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3">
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
          <a href={COMPANY_REQUISITES.phoneHref} className="font-mono font-semibold text-amber-400 hover:text-amber-300 whitespace-nowrap">{COMPANY_REQUISITES.phoneDisplay}</a>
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
              Персональные и контактные данные (ФИО представителя контрагента,
              рабочий телефон, адрес электронной почты, реквизиты организации
              или ИП, ИНН, КПП, адрес доставки) обрабатываются исключительно для
              подготовки коммерческих предложений, выставления счетов с НДС 22%,
              проверки контрагента по открытым реестрам ФНС/ЕГРЮЛ и организации
              отгрузки крепежа и метизов.
            </p>
            <p>
              Также автоматически обрабатываются технические данные посещения:
              IP-адрес, сведения о браузере, UTM-метки, технические файлы cookie
              (для сохранения паллеты отгрузки и защиты каталога от
              автоматического парсинга) и обезличенная веб-аналитика сервиса
              «Яндекс.Метрика» (ООО «ЯНДЕКС», РФ).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-base text-[#0f172a]">
              3. Локализация баз данных и отсутствие трансграничной передачи
              (ст. 18 152-ФЗ РФ)
            </h2>
            <p>
              Запись, систематизация, накопление, хранение и уточнение баз
              данных заказов и персональных данных осуществляются строго на
              серверах, расположенных на территории Российской Федерации.
              Трансграничная передача персональных данных не осуществляется:
              оперативные служебные уведомления в мессенджерах формируются в
              обезличенном виде (номер заказа, реквизиты ЮЛ/ИП, сумма и состав
              партии без ФИО, телефона и e-mail физических лиц). Передача данных
              третьим лицам возможна только транспортным компаниям и платёжным
              организациям в объёме, необходимом для исполнения оплаченного
              заказа, либо по законному требованию уполномоченных органов РФ.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-base text-[#0f172a]">
              4. Сроки хранения и права субъекта персональных данных
            </h2>
            <p>
              Персональные данные хранятся в течение срока действия договорных
              отношений и сроков хранения первичной бухгалтерской документации,
              установленных законодательством РФ (не менее 5 лет), либо до
              отзыва согласия субъектом данных.
            </p>
            <p>
              Субъект персональных данных вправе запросить сведения об обработке
              своих данных, потребовать их уточнения, блокирования или
              уничтожения, а также отозвать согласие, направив обращение на{" "}
              <a
                href={`mailto:${COMPANY_REQUISITES.email}`}
                className="text-[#1d4ed8] hover:underline"
              >
                {COMPANY_REQUISITES.email}
              </a>
              . Оператор рассматривает обращение в срок не более 10 рабочих
              дней.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-base text-[#0f172a]">
              5. Использование файлов cookie
            </h2>
            <p>
              На сайте применяются технические cookie (обязательные для работы
              терминала подбора и защиты сессии) и аналитические cookie
              «Яндекс.Метрика». Пользователь может в любой момент ограничить или
              удалить cookie в настройках своего браузера; при отключении
              технических cookie часть функций подбора и оформления заказа может
              работать некорректно.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-base text-[#0f172a]">
              6. Контакты оператора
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
      <SiteFooter />
    </div>
  );
}
