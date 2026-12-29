import type { Metadata } from "next";
import SiteFooter from "@/components/SiteFooter";
import { COMPANY_REQUISITES } from "@/lib/company/requisites";
import Link from "next/link";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Таблица соответствия стандартов DIN ↔ ГОСТ ↔ ISO — ELAR.GROUP",
  description:
    "Справочник аналогов крепежа и метизов DIN, ГОСТ, ISO с быстрым переходом к оптовому заказу от 30 000 ₽ с НДС 22%.",
  alternates: { canonical: "/standards" },
};

export default function StandardsPage() {
  let rows: Array<{
    code: string;
    standardType: string;
    title: string | null;
    gostAnalog: string | null;
    isoAnalog: string | null;
  }> = [];

  try {
    const db = getDb();
    const rawRows = db
      .prepare(
        `SELECT code, standard_type AS standardType, title, analog_codes AS analogCodes
         FROM standards
         ORDER BY
           CASE standard_type
             WHEN 'DIN' THEN 1
             WHEN 'GOST' THEN 2
             WHEN 'ISO' THEN 3
             ELSE 4
           END,
           code ASC
         LIMIT 700`
      )
      .all() as Array<{
      code: string;
      standardType: string;
      title: string | null;
      analogCodes: string | null;
    }>;

    rows = rawRows.map((r) => {
      let analogs: string[] = [];
      if (r.analogCodes) {
        try {
          const parsed = JSON.parse(r.analogCodes);
          if (Array.isArray(parsed)) {
            analogs = parsed.filter((x): x is string => typeof x === "string" && x.trim().length > 0);
          }
        } catch {
          analogs = [];
        }
      }
      const gostList = analogs.filter((a) => /^ГОСТ/i.test(a.trim()));
      const isoList = analogs.filter((a) => /^ISO/i.test(a.trim()));
      return {
        code: r.code,
        standardType: r.standardType,
        title: r.title,
        gostAnalog: gostList.length > 0 ? gostList.join(", ") : null,
        isoAnalog: isoList.length > 0 ? isoList.join(", ") : null,
      };
    });
  } catch (err) {
    console.error("[standards] DB query failed:", err);
    rows = [];
  }

  return (
    <div className="min-h-dvh bg-[#f8fafc] text-[#0f172a] flex flex-col">
      <header className="bg-[#0f172a] text-white border-b border-slate-800 px-4 sm:px-6 py-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="font-mono font-bold text-lg tracking-tight">
            ELAR<span className="text-amber-400">.GROUP</span>
          </Link>
          <nav className="flex items-center gap-4 text-xs font-mono">
            <Link href="/spravochnik" className="text-slate-300 hover:text-white">Справочник</Link>
            <Link href="/" className="text-amber-400 hover:underline">
              ← Каталог-терминал
            </Link>
            <Link href="/calculator" className="text-slate-300 hover:text-white">
              Калькулятор шт ↔ кг
            </Link>
            <a href={COMPANY_REQUISITES.phoneHref} className="font-mono font-semibold text-amber-400 hover:text-amber-300 whitespace-nowrap">{COMPANY_REQUISITES.phoneDisplay}</a>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-5 flex-1">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0f172a]">
          Таблица соответствия стандартов DIN ↔ ГОСТ ↔ ISO ({rows.length})
        </h1>

        <div className="rounded-xl bg-white border border-slate-200 overflow-x-auto shadow-sm">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-mono text-slate-600">
                <th className="px-4 py-3">Стандарт</th>
                <th className="px-4 py-3">Наименование</th>
                <th className="px-4 py-3">Аналог ГОСТ</th>
                <th className="px-4 py-3">Аналог ISO</th>
                <th className="px-4 py-3 text-right">Заказ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.code} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-mono font-bold text-[#0f172a]">
                    {r.code}
                  </td>
                  <td className="px-4 py-2.5 text-slate-700">
                    {r.title || "Крепёжное изделие"}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-600">
                    {r.gostAnalog || "—"}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-600">
                    {r.isoAnalog || "—"}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Link
                      href={`/?q=${encodeURIComponent(r.code)}`}
                      className="inline-block px-2.5 py-1 rounded bg-[#0f172a] text-white text-xs font-mono hover:bg-amber-600 transition-colors"
                    >
                      Купить
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
