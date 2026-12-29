import type { Metadata } from "next";
import SiteFooter from "@/components/SiteFooter";
import { COMPANY_REQUISITES } from "@/lib/company/requisites";
import Link from "next/link";
import WeightCalculator from "@/components/WeightCalculator";

export const metadata: Metadata = {
  title: "Калькулятор крепежа шт ↔ кг ↔ уп. — ELAR.GROUP",
  description:
    "Инженерный B2B-калькулятор перевода крепежа и метизов: штуки в килограммы и заводские упаковки для расчёта веса груза в ТК.",
  alternates: { canonical: "/calculator" },
};

export default function CalculatorPage() {
  return (
    <div className="min-h-dvh bg-[#f8fafc] text-[#0f172a] flex flex-col">
      <header className="bg-[#0f172a] text-white border-b border-slate-800 px-4 sm:px-6 py-4">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="font-mono font-bold text-lg tracking-tight">
            ELAR<span className="text-amber-400">.GROUP</span>
          </Link>
          <nav className="flex items-center gap-4 text-xs font-mono">
            <Link href="/spravochnik" className="text-slate-300 hover:text-white">Справочник</Link>
            <Link href="/" className="text-amber-400 hover:underline">
              ← Каталог-терминал
            </Link>
            <Link href="/standards" className="text-slate-300 hover:text-white">
              Таблица DIN ↔ ГОСТ ↔ ISO
            </Link>
            <a href={COMPANY_REQUISITES.phoneHref} className="font-mono font-semibold text-amber-400 hover:text-amber-300 whitespace-nowrap">{COMPANY_REQUISITES.phoneDisplay}</a>
          </nav>
        </div>
      </header>

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6 flex-1">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0f172a]">
          Калькулятор крепежа: шт ↔ кг ↔ упаковки
        </h1>
        <WeightCalculator />
      </main>
      <SiteFooter />
    </div>
  );
}
