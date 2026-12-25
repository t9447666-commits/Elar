"use client";

import React, { useState } from "react";

const PRESETS = [
  { label: "Болт DIN 933 М10×30 (21.5 кг/1000 шт)", weightPer1000: 21.5, packPieces: 100 },
  { label: "Болт DIN 933 М12×50 (52.4 кг/1000 шт)", weightPer1000: 52.4, packPieces: 50 },
  { label: "Гайка DIN 934 М12 (17.3 кг/1000 шт)", weightPer1000: 17.3, packPieces: 200 },
  { label: "Шайба DIN 125 М12 (6.27 кг/1000 шт)", weightPer1000: 6.27, packPieces: 500 },
  { label: "Анкер-болт М10×100 (78.0 кг/1000 шт)", weightPer1000: 78.0, packPieces: 50 },
];

export default function WeightCalculator() {
  const [mode, setMode] = useState<"pcs_to_kg" | "kg_to_pcs">("pcs_to_kg");
  const [weightPer1000, setWeightPer1000] = useState("52.4");
  const [packPieces, setPackPieces] = useState("50");
  const [inputVal, setInputVal] = useState("1000");

  const w1000 = Math.max(0.01, Number.parseFloat(weightPer1000) || 0);
  const pack = Math.max(1, Number.parseInt(packPieces, 10) || 1);
  const val = Math.max(0, Number.parseFloat(inputVal) || 0);

  const pieces =
    mode === "pcs_to_kg" ? val : Math.round((val * 1000) / w1000);
  const weightKg =
    mode === "pcs_to_kg" ? (val * w1000) / 1000 : val;
  const packs = Math.ceil(pieces / pack);

  return (
    <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-5 shadow-sm">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setMode("pcs_to_kg")}
          className={`px-4 py-2 rounded-lg text-xs font-mono font-semibold border ${
            mode === "pcs_to_kg"
              ? "bg-[#0f172a] text-white border-[#0f172a]"
              : "bg-slate-50 text-slate-700 border-slate-200"
          }`}
        >
          Штуки → Кг и Упаковки
        </button>
        <button
          type="button"
          onClick={() => setMode("kg_to_pcs")}
          className={`px-4 py-2 rounded-lg text-xs font-mono font-semibold border ${
            mode === "kg_to_pcs"
              ? "bg-[#0f172a] text-white border-[#0f172a]"
              : "bg-slate-50 text-slate-700 border-slate-200"
          }`}
        >
          Килограммы → Штуки и Упаковки
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setWeightPer1000(String(p.weightPer1000));
              setPackPieces(String(p.packPieces));
            }}
            className="px-2.5 py-1 rounded bg-slate-100 hover:bg-amber-50 border border-slate-200 text-xs font-mono text-slate-700"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <label className="block space-y-1">
          <span className="text-xs font-mono text-slate-500">
            {mode === "pcs_to_kg" ? "Количество (шт.)" : "Масса (кг)"}
          </span>
          <input
            type="number"
            min={0}
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-mono text-slate-500">
            Масса 1000 шт. (кг)
          </span>
          <input
            type="number"
            min={0.01}
            step="0.01"
            value={weightPer1000}
            onChange={(e) => setWeightPer1000(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-mono text-slate-500">
            В упаковке (шт.)
          </span>
          <input
            type="number"
            min={1}
            value={packPieces}
            onChange={(e) => setPackPieces(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
        <div className="rounded-lg bg-slate-50 p-4">
          <div className="text-xs font-mono text-slate-500">Итого штук</div>
          <div className="text-xl font-mono font-bold text-[#0f172a] mt-1">
            {pieces.toLocaleString("ru-RU")} шт.
          </div>
        </div>
        <div className="rounded-lg bg-slate-50 p-4">
          <div className="text-xs font-mono text-slate-500">Масса для ТК</div>
          <div className="text-xl font-mono font-bold text-[#1d4ed8] mt-1">
            {weightKg.toFixed(2)} кг
          </div>
        </div>
        <div className="rounded-lg bg-slate-50 p-4">
          <div className="text-xs font-mono text-slate-500">Заводских упаковок</div>
          <div className="text-xl font-mono font-bold text-emerald-700 mt-1">
            {packs.toLocaleString("ru-RU")} уп.
          </div>
        </div>
      </div>
    </div>
  );
}
