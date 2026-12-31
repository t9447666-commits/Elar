import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentAdminRole } from "@/lib/auth/admin-auth";
import { getAdminOrderProcurementRadar } from "@/lib/db/admin-queries";

interface PageProps {
  params: Promise<{ id: string }>;
}

function formatRub(val: number): string {
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
}

async function RadarContent({ params }: PageProps) {
  const role = await getCurrentAdminRole();
  if (!role) {
    redirect("/admin");
  }

  const { id } = await params;
  const orderId = Number.parseInt(id, 10);
  if (!Number.isFinite(orderId) || orderId <= 0) {
    notFound();
  }

  const radar = getAdminOrderProcurementRadar(orderId);
  if (!radar) {
    notFound();
  }

  const { order, items } = radar;
  const tlBadge =
    order.trafficLight === "GREEN"
      ? "bg-emerald-100 text-emerald-800"
      : order.trafficLight === "RED"
        ? "bg-red-100 text-red-800"
        : "bg-amber-100 text-amber-800";
  const tlText =
    order.trafficLight === "GREEN"
      ? "🟢 ИНН НАДЕЖНЫЙ"
      : order.trafficLight === "RED"
        ? "🔴 СТОП-ФАКТОР"
        : "🟡 ПРОВЕРИТЬ";

  return (
    <div className="min-h-dvh bg-[#f8fafc] text-[#0f172a]">
      <header className="bg-[#0f172a] text-white border-b border-slate-800 px-4 sm:px-6 py-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 font-mono text-xs text-slate-200"
            >
              ← Все заказы
            </Link>
            <span className="font-bold font-mono text-sm sm:text-base">
              Закупочный радар · {order.orderNumber}
            </span>
          </div>
          <span className="px-2.5 py-1 rounded bg-[#d97706] font-mono font-bold text-xs">
            {role}
          </span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Карточка клиента и итоговая маржа сделки */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-lg bg-white border border-[#e2e8f0] p-4 space-y-2">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              <span className={`px-2 py-0.5 rounded font-semibold ${tlBadge}`}>
                {tlText}
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-100">
                Канал: {order.channel}
              </span>
              <span className="px-2 py-0.5 rounded bg-blue-50 text-[#1d4ed8]">
                Статус: {order.status}
              </span>
            </div>
            <div className="text-base font-bold">{order.customerName}</div>
            <div className="text-xs font-mono text-[#475569]">
              ИНН: {order.customerInn} · Тел.: {order.contactPhone}{" "}
              {order.contactEmail ? `· ${order.contactEmail}` : ""}
            </div>
            {order.riskFactors.length > 0 && (
              <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded p-2">
                {order.riskFactors.join("; ")}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 rounded-lg bg-[#0f172a] text-white p-4 grid grid-cols-3 gap-3 items-center font-mono">
            <div>
              <div className="text-[10px] text-slate-400">ВЫРУЧКА (НДС 22%)</div>
              <div className="text-sm sm:text-base font-bold tabular-nums mt-0.5">
                {formatRub(radar.totalRevenueRub)} ₽
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">ЗАКУПКА / СКЛАД</div>
              <div className="text-sm sm:text-base font-bold tabular-nums mt-0.5 text-slate-200">
                {formatRub(radar.totalEstimatedCostRub)} ₽
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">МАРЖА СДЕЛКИ</div>
              <div
                className={`text-sm sm:text-base font-bold tabular-nums mt-0.5 ${
                  radar.totalEstimatedProfitRub >= 0
                    ? "text-emerald-400"
                    : "text-red-400"
                }`}
              >
                {radar.totalEstimatedProfitRub >= 0 ? "+" : ""}
                {formatRub(radar.totalEstimatedProfitRub)} ₽ ({radar.totalMarginPct}%)
              </div>
            </div>
          </div>
        </div>

        {/* Позиции заказа с источниками (Свой склад vs Конкуренты) */}
        <div className="space-y-3">
          {items.map((item, idx) => {
            const hasOwn = item.ownWarehouseQty > 0;
            const riskBadge =
              item.riskLevel === "KILL_20"
                ? "bg-red-100 text-red-800"
                : item.riskLevel === "ALARM_10"
                  ? "bg-amber-100 text-amber-800"
                  : item.riskLevel === "PROFIT"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-100 text-slate-700";

            return (
              <div
                key={item.id}
                className="rounded-lg bg-white border border-[#e2e8f0] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                      <span className="text-[#475569]">#{idx + 1}</span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-100">
                        SKU {item.sku}
                      </span>
                      {hasOwn ? (
                        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                          ЕСТЬ НА СВОЕМ СКЛАДЕ ({item.ownWarehouseQty})
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-[#1d4ed8] font-semibold">
                          ПОД ПЕРЕКУПКУ У ПОСТАВЩИКОВ
                        </span>
                      )}
                      {item.estimatedProfitRub !== null && (
                        <span className={`px-2 py-0.5 rounded font-bold ${riskBadge}`}>
                          Маржа:{" "}
                          {item.estimatedProfitRub >= 0 ? "+" : ""}
                          {formatRub(item.estimatedProfitRub)} ₽ (
                          {item.estimatedMarginPct}%)
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-sm sm:text-base mt-1">
                      {item.name}
                    </div>
                  </div>

                  <div className="text-right font-mono text-xs tabular-nums">
                    <div className="text-sm font-bold text-[#0f172a]">
                      {item.qtyPacks.toLocaleString("ru-RU")} {item.unit || "шт"}. ×{" "}
                      {formatRub(item.unitPriceRub)} ₽ ={" "}
                      {formatRub(item.lineTotalRub)} ₽
                    </div>
                    {hasOwn && (
                      <div className="text-emerald-700 mt-0.5">
                        {item.ownWarehouseLocation}: себест.{" "}
                        {formatRub(item.ownWarehouseCostRub)} ₽/шт
                        {item.packPieces > 1
                          ? ` × ${item.packPieces} шт = ${formatRub(item.ownWarehousePackCostRub)} ₽/уп`
                          : ""}
                      </div>
                    )}
                  </div>
                </div>

                {/* Таблица предложений конкурентов из competitor_offers */}
                {item.competitorOffers.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-xs font-mono">
                      <thead>
                        <tr className="bg-slate-100 text-[#475569]">
                          <th className="p-2 text-left border border-slate-200">
                            Поставщик / База
                          </th>
                          <th className="p-2 text-left border border-slate-200">
                            Город
                          </th>
                          <th className="p-2 text-left border border-slate-200">
                            Наличие
                          </th>
                          <th className="p-2 text-right border border-slate-200">
                            Закупка (1 шт. / тара)
                          </th>
                          <th className="p-2 text-right border border-slate-200">
                            Разница за 1 шт.
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {item.competitorOffers.map((off) => {
                          const offPieceRub =
                            off.priceRub / Math.max(1, item.packPieces || 1);
                          const clientPieceRub =
                            item.unit === "шт"
                              ? item.unitPriceRub
                              : item.unitPriceRub / Math.max(1, item.packPieces || 1);
                          const diff = clientPieceRub - offPieceRub;
                          return (
                            <tr key={off.competitorCode}>
                              <td className="p-2 border border-slate-200 font-semibold">
                                {off.competitorName}{" "}
                                <span className="text-[#475569] font-normal">
                                  ({off.domain})
                                </span>
                              </td>
                              <td className="p-2 border border-slate-200">
                                {off.city}
                              </td>
                              <td className="p-2 border border-slate-200">
                                {off.inStock ? (
                                  <span className="text-emerald-700">
                                    {off.stockQtyText || "В наличии"}
                                  </span>
                                ) : (
                                  <span className="text-amber-700">Под заказ</span>
                                )}
                              </td>
                              <td className="p-2 border border-slate-200 text-right tabular-nums font-bold">
                                {formatRub(offPieceRub)} ₽/шт{" "}
                                <span className="text-[11px] font-normal text-[#475569]">
                                  ({formatRub(off.priceRub)} ₽ / {item.packPieces} шт)
                                </span>
                              </td>
                              <td
                                className={`p-2 border border-slate-200 text-right tabular-nums font-bold ${
                                  diff >= 0 ? "text-emerald-700" : "text-red-600"
                                }`}
                              >
                                {diff >= 0 ? "+" : ""}
                                {formatRub(diff)} ₽
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-xs text-[#475569] font-mono bg-slate-50 border border-slate-200 rounded p-2.5">
                    Предложения конкурентов по этой позиции ещё не загружены. Загрузите прайс во вкладке «Импорт прайсов конкурентов».
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}

export default function AdminOrderRadarPage(props: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0f172a] text-white flex items-center justify-center font-mono text-xs">
          Загрузка Закупочного радара...
        </div>
      }
    >
      <RadarContent {...props} />
    </Suspense>
  );
}
