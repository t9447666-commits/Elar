import type { Metadata } from "next";
import Link from "next/link";
import CustomerAccountClient from "@/components/CustomerAccountClient";
import SiteFooter from "@/components/SiteFooter";
import { getCurrentCustomerProfile } from "@/lib/auth/customer-auth";
import { COMPANY_REQUISITES } from "@/lib/company/requisites";
import { getDb } from "@/lib/db";
import type { CustomerOrderHistoryRow } from "@/app/api/account/profile/route";
import { createOrderQuoteToken } from "@/lib/integrations/inn-scoring";

export const metadata: Metadata = {
  title: "Личный кабинет ЮЛ / ИП — ELAR.GROUP",
  description:
    "Личный кабинет постоянных B2B-клиентов ELAR.GROUP: история счетов, повтор заказа в 1 клик, персональные скидки и подписка на прайс новых поступлений.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const profile = await getCurrentCustomerProfile();
  let initialOrders: CustomerOrderHistoryRow[] = [];

  if (profile) {
    const db = getDb();
    const whereClause = profile.isVerifiedInn
      ? "(o.customer_id = ? OR o.customer_inn = ?)"
      : "(o.customer_id = ? OR (o.customer_inn = ? AND LOWER(COALESCE(o.contact_email, '')) = ?))";
    const args = profile.isVerifiedInn
      ? [profile.id, profile.inn]
      : [profile.id, profile.inn, profile.email];

    const rows = db
      .prepare(
        `SELECT o.id, o.order_number AS orderNumber, o.status,
                o.total_rub AS totalRub, o.total_weight_kg AS totalWeightKg,
                o.created_at AS createdAt
         FROM orders o
         WHERE ${whereClause}
         ORDER BY o.id DESC
         LIMIT 30`
      )
      .all(...args) as Array<{
      id: number;
      orderNumber: string;
      status: string;
      totalRub: number;
      totalWeightKg: number;
      createdAt: string;
    }>;

    const itemsStmt = db.prepare(
      `SELECT sku, name, qty, unit, unit_price_rub AS unitPriceRub, line_total_rub AS lineTotalRub
       FROM order_items
       WHERE order_id = ?
       ORDER BY id ASC`
    );

    initialOrders = rows.map((ord) => {
      const items = (
        itemsStmt.all(ord.id) as Array<{
          sku: string;
          name: string;
          qty: number;
          unit: string;
          unitPriceRub: number;
          lineTotalRub: number;
        }>
      ).map((it) => ({ ...it, currentProduct: null }));
      const token = createOrderQuoteToken(ord.orderNumber);
      return {
        ...ord,
        quoteUrl: `/orders/${ord.orderNumber}/quote?token=${token}`,
        items,
      };
    });
  }

  return (
    <div className="min-h-dvh bg-[#f8fafc] text-[#0f172a] flex flex-col">
      <header className="bg-[#0f172a] text-white border-b border-slate-800 px-4 sm:px-6 py-3.5">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded bg-[#d97706] flex items-center justify-center font-mono font-bold text-sm">
              EL
            </span>
            <span className="font-bold tracking-tight">ELAR.GROUP</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
            <Link href="/" className="text-amber-400 hover:underline">
              ← В каталог-терминал
            </Link>
            <Link href="/about#delivery" className="text-slate-300 hover:text-white">
              Доставка и отгрузка
            </Link>
            <a
              href={COMPANY_REQUISITES.phoneHref}
              className="text-slate-200 hover:text-white font-semibold"
            >
              {COMPANY_REQUISITES.phoneDisplay}
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-8 flex-1">
        <CustomerAccountClient
          initialProfile={profile}
          initialOrders={initialOrders}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
