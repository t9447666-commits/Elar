import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import PrintQuoteButton from "@/components/PrintQuoteButton";
import { COMPANY_REQUISITES } from "@/lib/company/requisites";
import { getDb } from "@/lib/db";
import { verifyOrderQuoteToken } from "@/lib/integrations/inn-scoring";

interface OrderQuoteProps {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ token?: string }>;
}

function formatRub(val: number): string {
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
}

async function QuoteDocument({ params, searchParams }: OrderQuoteProps) {
  const { orderNumber } = await params;
  const { token } = await searchParams;

  if (!verifyOrderQuoteToken(orderNumber, token)) {
    notFound();
  }

  const db = getDb();
  const order = db
    .prepare(
      `SELECT id, order_number, customer_inn, customer_kpp, customer_name, contact_name,
              contact_phone, contact_email, delivery_comment, total_rub,
              total_weight_kg, created_at
       FROM orders
       WHERE order_number = ?
       LIMIT 1`
    )
    .get(orderNumber) as
    | {
        id: number;
        order_number: string;
        customer_inn: string;
        customer_kpp: string | null;
        customer_name: string;
        contact_name: string | null;
        contact_phone: string;
        contact_email: string | null;
        delivery_comment: string | null;
        total_rub: number;
        total_weight_kg: number;
        created_at: string;
      }
    | undefined;

  if (!order) {
    notFound();
  }

  const items = db
    .prepare(
      `SELECT sku, name, qty, unit, unit_price_rub, line_total_rub
       FROM order_items
       WHERE order_id = ?
       ORDER BY id ASC`
    )
    .all(order.id) as Array<{
    sku: string;
    name: string;
    qty: number;
    unit: string;
    unit_price_rub: number;
    line_total_rub: number;
  }>;

  const vat22 = Math.round(((order.total_rub * 22) / 122) * 100) / 100;

  return (
    <main className="min-h-screen bg-slate-100 py-8 px-4 print:bg-white print:p-0 text-[#0f172a]">
      <div className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-xl shadow-sm p-6 sm:p-10 print:border-0 print:shadow-none">
        {/* Верхняя панель управления (скрывается при печати) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-6 mb-6 border-b border-slate-200 print:hidden">
          <Link
            href="/"
            className="text-xs font-mono text-[#1d4ed8] hover:underline"
          >
            ← Вернуться в терминал ELAR.GROUP
          </Link>
          <PrintQuoteButton />
        </div>

        {/* Шапка КП */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#0f172a] pb-4 mb-6">
          <div>
            <div className="text-xl font-bold tracking-tight font-mono">
              {COMPANY_REQUISITES.brand}
            </div>
            <div className="text-xs text-[#0f172a] font-semibold mt-1">
              Поставщик: {COMPANY_REQUISITES.fullName}
            </div>
            <div className="text-xs text-[#475569]">
              ИНН {COMPANY_REQUISITES.inn} · КПП {COMPANY_REQUISITES.kpp} · ОГРН{" "}
              {COMPANY_REQUISITES.ogrn}
            </div>
            <div className="text-xs text-[#475569]">
              Адрес: {COMPANY_REQUISITES.legalAddress}
            </div>
            <div className="text-xs text-[#475569]">
              Тел.: {COMPANY_REQUISITES.phoneDisplay} · WhatsApp/MAX:{" "}
              {COMPANY_REQUISITES.messengerPhoneDisplay} · E-mail:{" "}
              {COMPANY_REQUISITES.email}
            </div>
          </div>
          <div className="text-left sm:text-right font-mono text-xs">
            <div className="font-bold text-sm">
              КОММЕРЧЕСКОЕ ПРЕДЛОЖЕНИЕ / ЗАЯВКА НА СЧЕТ
            </div>
            <div className="mt-1">№ {order.order_number}</div>
            <div className="text-[#475569]">
              от {order.created_at.slice(0, 10)}
            </div>
          </div>
        </div>

        {/* Реквизиты покупателя */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-lg p-4 mb-6 text-xs">
          <div>
            <div className="font-mono text-[#475569] uppercase text-[10px]">
              Покупатель (ЮЛ / ИП)
            </div>
            <div className="font-bold text-sm mt-0.5">{order.customer_name}</div>
            <div className="font-mono mt-1">
              ИНН: {order.customer_inn}
              {order.customer_kpp ? ` · КПП: ${order.customer_kpp}` : ""}
            </div>
          </div>
          <div>
            <div className="font-mono text-[#475569] uppercase text-[10px]">
              Контакт и логистика
            </div>
            <div className="mt-0.5">
              {order.contact_name ? `${order.contact_name} · ` : ""}
              {order.contact_phone}
            </div>
            {order.contact_email && <div>{order.contact_email}</div>}
            {order.delivery_comment && (
              <div className="text-[#475569] mt-0.5">
                Доставка: {order.delivery_comment}
              </div>
            )}
          </div>
        </div>

        {/* Таблица позиций */}
        <div className="overflow-x-auto mb-6 print:overflow-visible">
          <table className="w-full min-w-[600px] border-collapse text-xs">
            <thead>
              <tr className="bg-[#0f172a] text-white font-mono">
                <th className="p-2 text-left border border-slate-700">№</th>
                <th className="p-2 text-left border border-slate-700">Артикул</th>
                <th className="p-2 text-left border border-slate-700">
                  Наименование крепежа
                </th>
                <th className="p-2 text-right border border-slate-700">
                  Кол-во
                </th>
                <th className="p-2 text-right border border-slate-700">
                  Цена с НДС
                </th>
                <th className="p-2 text-right border border-slate-700">Сумма</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it, idx) => (
                <tr key={`${it.sku}-${idx}`} className="border-b border-slate-200">
                  <td className="p-2 border border-slate-200 font-mono">
                    {idx + 1}
                  </td>
                  <td className="p-2 border border-slate-200 font-mono">
                    {it.sku}
                  </td>
                  <td className="p-2 border border-slate-200">{it.name}</td>
                  <td className="p-2 border border-slate-200 text-right font-mono whitespace-nowrap">
                    {it.qty} {it.unit}.
                  </td>
                  <td className="p-2 border border-slate-200 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatRub(it.unit_price_rub)} ₽
                  </td>
                  <td className="p-2 border border-slate-200 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                    {formatRub(it.line_total_rub)} ₽
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Итого */}
        <div className="flex flex-col items-end space-y-1 text-sm font-mono border-t border-slate-300 pt-4">
          <div>
            Общий расчетный вес партии (для ТК):{" "}
            <strong>{order.total_weight_kg.toFixed(1)} кг</strong>
          </div>
          <div className="text-xs text-[#475569]">
            В том числе НДС (22%): {formatRub(vat22)} ₽
          </div>
          <div className="text-lg font-bold text-[#0f172a] pt-1">
            Итого к оплате с НДС: {formatRub(order.total_rub)} ₽
          </div>
        </div>

        <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] text-[#334155] font-mono space-y-0.5">
          <div className="font-bold text-[#0f172a]">
            БАНКОВСКИЕ РЕКВИЗИТЫ ПОСТАВЩИКА ({COMPANY_REQUISITES.shortName}):
          </div>
          <div>
            Банк: {COMPANY_REQUISITES.bank.name} · БИК {COMPANY_REQUISITES.bank.bik}
          </div>
          <div>
            Р/С: {COMPANY_REQUISITES.bank.rs} · К/С: {COMPANY_REQUISITES.bank.ks}
          </div>
          <div>
            Генеральный директор: {COMPANY_REQUISITES.director}
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-200 text-[11px] text-[#475569]">
          Коммерческое предложение действительно 24 часа. Отгрузка осуществляется
          строго кратно заводским упаковкам после поступления оплаты по счету.
        </div>
      </div>
    </main>
  );
}

export default function OrderQuotePage(props: OrderQuoteProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center font-mono text-xs">
          Формирование документа КП...
        </div>
      }
    >
      <QuoteDocument {...props} />
    </Suspense>
  );
}
