import fs from "node:fs";
import path from "node:path";
import { getAllArticles } from "../../content/spravochnik";
import type { SpravochnikDiagramType } from "../../content/spravochnik/types";

const OUT_DIR = path.join(process.cwd(), "public", "images", "spravochnik");

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderBoltThreadCompare(): string {
  const fullThreadLines: string[] = [];
  for (let x = 152; x <= 468; x += 10) {
    fullThreadLines.push(
      `<line x1="${x}" y1="88" x2="${x - 5}" y2="120" stroke="#60a5fa" stroke-width="1.5"/>`
    );
  }
  const partialThreadLines: string[] = [];
  for (let x = 312; x <= 468; x += 10) {
    partialThreadLines.push(
      `<line x1="${x}" y1="224" x2="${x - 5}" y2="256" stroke="#60a5fa" stroke-width="1.5"/>`
    );
  }

  return `
  <text x="40" y="38" fill="#f59e0b" font-family="monospace" font-size="14" font-weight="bold">СРАВНЕНИЕ ГЕОМЕТРИИ РЕЗЬБЫ: DIN 933 vs DIN 931 / ГОСТ 7798-70</text>
  <line x1="40" y1="48" x2="760" y2="48" stroke="#334155" stroke-width="1"/>

  <text x="40" y="72" fill="#e2e8f0" font-family="monospace" font-size="13" font-weight="bold">DIN 933 (ISO 4017) — полная резьба до головки</text>
  <rect x="96" y="74" width="44" height="60" rx="3" fill="#1e293b" stroke="#f59e0b" stroke-width="2.2"/>
  <line x1="96" y1="90" x2="140" y2="90" stroke="#f59e0b" stroke-width="1.3"/>
  <line x1="96" y1="118" x2="140" y2="118" stroke="#f59e0b" stroke-width="1.3"/>
  <rect x="140" y="88" width="336" height="32" fill="#1e293b" stroke="#e2e8f0" stroke-width="2"/>
  ${fullThreadLines.join("\n  ")}
  <line x1="96" y1="146" x2="140" y2="146" stroke="#f59e0b" stroke-width="1.2"/>
  <text x="118" y="160" fill="#f59e0b" font-family="monospace" font-size="11" text-anchor="middle">k</text>
  <line x1="78" y1="74" x2="78" y2="134" stroke="#f59e0b" stroke-width="1.2"/>
  <text x="68" y="108" fill="#f59e0b" font-family="monospace" font-size="11" text-anchor="end">S</text>
  <line x1="490" y1="88" x2="490" y2="120" stroke="#60a5fa" stroke-width="1.2"/>
  <text x="500" y="108" fill="#60a5fa" font-family="monospace" font-size="12">d</text>
  <rect x="535" y="74" width="225" height="60" rx="6" fill="#1e293b" stroke="#334155" stroke-width="1"/>
  <text x="548" y="95" fill="#60a5fa" font-family="monospace" font-size="11" font-weight="bold">Полная нарезка (L = b)</text>
  <text x="548" y="112" fill="#94a3b8" font-family="monospace" font-size="10">Стяжка тонких листов и</text>
  <text x="548" y="125" fill="#94a3b8" font-family="monospace" font-size="10">глухие резьбовые отверстия</text>

  <text x="40" y="206" fill="#e2e8f0" font-family="monospace" font-size="13" font-weight="bold">DIN 931 (ISO 4014 / ГОСТ 7798-70) — гладкий стержень + резьба b</text>
  <rect x="96" y="210" width="44" height="60" rx="3" fill="#1e293b" stroke="#f59e0b" stroke-width="2.2"/>
  <line x1="96" y1="226" x2="140" y2="226" stroke="#f59e0b" stroke-width="1.3"/>
  <line x1="96" y1="254" x2="140" y2="254" stroke="#f59e0b" stroke-width="1.3"/>
  <rect x="140" y="224" width="166" height="32" fill="#334155" stroke="#e2e8f0" stroke-width="2"/>
  <rect x="306" y="224" width="170" height="32" fill="#1e293b" stroke="#e2e8f0" stroke-width="2"/>
  ${partialThreadLines.join("\n  ")}
  <text x="223" y="244" fill="#e2e8f0" font-family="monospace" font-size="10" text-anchor="middle">гладкая зона (срез)</text>
  <line x1="306" y1="274" x2="476" y2="274" stroke="#60a5fa" stroke-width="1.5"/>
  <line x1="306" y1="260" x2="306" y2="280" stroke="#64748b" stroke-width="1"/>
  <line x1="476" y1="260" x2="476" y2="305" stroke="#64748b" stroke-width="1"/>
  <text x="391" y="289" fill="#60a5fa" font-family="monospace" font-size="11" text-anchor="middle">b = 2d + 6 (L ≤ 125 мм)</text>

  <line x1="140" y1="302" x2="476" y2="302" stroke="#f59e0b" stroke-width="1.5"/>
  <line x1="140" y1="260" x2="140" y2="308" stroke="#64748b" stroke-width="1"/>
  <text x="308" y="318" fill="#f59e0b" font-family="monospace" font-size="12" text-anchor="middle">L (номинальная длина болта)</text>

  <rect x="535" y="210" width="225" height="66" rx="6" fill="#1e293b" stroke="#f59e0b" stroke-width="1"/>
  <text x="548" y="230" fill="#f59e0b" font-family="monospace" font-size="11" font-weight="bold">Работа на срез и фланцы</text>
  <text x="548" y="247" fill="#cbd5e1" font-family="monospace" font-size="10">Ключ S отличается на:</text>
  <text x="548" y="262" fill="#e2e8f0" font-family="monospace" font-size="11" font-weight="bold">M10 · M12 · M14 · M22</text>
`;
}

function renderStrengthChart(): string {
  const items = [
    { cls: "5.8", rm: 500, re: 400, nut: "Гайка 5/6", x: 110 },
    { cls: "8.8", rm: 800, re: 640, nut: "Гайка 8", x: 270 },
    { cls: "10.9", rm: 1000, re: 900, nut: "Гайка 10", x: 430 },
    { cls: "12.9", rm: 1200, re: 1080, nut: "Гайка 12", x: 590 },
  ];
  const baseY = 278;
  const maxVal = 1200;
  const maxH = 175;

  const bars = items
    .map((it) => {
      const hRm = Math.round((it.rm / maxVal) * maxH);
      const hRe = Math.round((it.re / maxVal) * maxH);
      const yRm = baseY - hRm;
      const yRe = baseY - hRe;
      return `
  <rect x="${it.x}" y="${yRm}" width="52" height="${hRm}" rx="3" fill="#60a5fa" opacity="0.85"/>
  <text x="${it.x + 26}" y="${yRm - 7}" fill="#93c5fd" font-family="monospace" font-size="11" font-weight="bold" text-anchor="middle">${it.rm}</text>
  <rect x="${it.x + 58}" y="${yRe}" width="52" height="${hRe}" rx="3" fill="#f59e0b" opacity="0.9"/>
  <text x="${it.x + 84}" y="${yRe - 7}" fill="#fbbf24" font-family="monospace" font-size="11" font-weight="bold" text-anchor="middle">${it.re}</text>
  <text x="${it.x + 55}" y="298" fill="#e2e8f0" font-family="monospace" font-size="14" font-weight="bold" text-anchor="middle">${it.cls}</text>
  <text x="${it.x + 55}" y="315" fill="#94a3b8" font-family="monospace" font-size="10" text-anchor="middle">${it.nut}</text>`;
    })
    .join("\n");

  return `
  <text x="40" y="38" fill="#f59e0b" font-family="monospace" font-size="14" font-weight="bold">КЛАССЫ ПРОЧНОСТИ БОЛТОВ ПО ISO 898-1 (МПа)</text>
  <line x1="40" y1="48" x2="760" y2="48" stroke="#334155" stroke-width="1"/>

  <rect x="460" y="60" width="12" height="12" rx="2" fill="#60a5fa"/>
  <text x="478" y="70" fill="#cbd5e1" font-family="monospace" font-size="11">Rm — разрыв (МПа)</text>
  <rect x="612" y="60" width="12" height="12" rx="2" fill="#f59e0b"/>
  <text x="630" y="70" fill="#cbd5e1" font-family="monospace" font-size="11">Re — текучесть (МПа)</text>

  <line x1="80" y1="95" x2="80" y2="278" stroke="#475569" stroke-width="1.5"/>
  <line x1="80" y1="278" x2="740" y2="278" stroke="#475569" stroke-width="1.5"/>
  <line x1="80" y1="205" x2="740" y2="205" stroke="#1e293b" stroke-width="1" stroke-dasharray="4,4"/>
  <text x="72" y="209" fill="#64748b" font-family="monospace" font-size="10" text-anchor="end">500</text>
  <line x1="80" y1="132" x2="740" y2="132" stroke="#1e293b" stroke-width="1" stroke-dasharray="4,4"/>
  <text x="72" y="136" fill="#64748b" font-family="monospace" font-size="10" text-anchor="end">1000</text>
  <text x="72" y="281" fill="#64748b" font-family="monospace" font-size="10" text-anchor="end">0</text>

  ${bars}
`;
}

function renderWeightFormula(): string {
  return `
  <text x="40" y="38" fill="#f59e0b" font-family="monospace" font-size="14" font-weight="bold">АЛГОРИТМ ПЕРЕСЧЁТА КРЕПЕЖА: ШТУКИ ↔ КИЛОГРАММЫ ↔ УПАКОВКИ</text>
  <line x1="40" y1="48" x2="760" y2="48" stroke="#334155" stroke-width="1"/>

  <rect x="40" y="74" width="720" height="74" rx="8" fill="#1e293b" stroke="#f59e0b" stroke-width="1.8"/>
  <text x="400" y="102" fill="#94a3b8" font-family="monospace" font-size="11" text-anchor="middle">БАЗОВАЯ ФОРМУЛА ТЕОРЕТИЧЕСКОЙ МАССЫ ПАРТИИ</text>
  <text x="400" y="130" fill="#e2e8f0" font-family="monospace" font-size="20" font-weight="bold" text-anchor="middle">Масса (кг) = (Кол-во шт × Масса 1000 шт) / 1000</text>

  <rect x="40" y="176" width="220" height="122" rx="8" fill="#1e293b" stroke="#60a5fa" stroke-width="1.5"/>
  <text x="58" y="200" fill="#60a5fa" font-family="monospace" font-size="12" font-weight="bold">1. СМЕТА (ШТ)</text>
  <text x="58" y="224" fill="#e2e8f0" font-family="monospace" font-size="11">Пример: M12×50 DIN 933</text>
  <text x="58" y="244" fill="#cbd5e1" font-family="monospace" font-size="11">2 000 шт × 56,4 кг</text>
  <text x="58" y="264" fill="#f59e0b" font-family="monospace" font-size="13" font-weight="bold">= 112,8 кг нетто</text>
  <text x="58" y="284" fill="#94a3b8" font-family="monospace" font-size="10">без учёта допуска</text>

  <path d="M266 237 L286 237 M280 231 L286 237 L280 243" fill="none" stroke="#f59e0b" stroke-width="2"/>

  <rect x="290" y="176" width="220" height="122" rx="8" fill="#1e293b" stroke="#f59e0b" stroke-width="1.5"/>
  <text x="308" y="200" fill="#f59e0b" font-family="monospace" font-size="12" font-weight="bold">2. ДОПУСК ±3–5%</text>
  <text x="308" y="224" fill="#e2e8f0" font-family="monospace" font-size="11">Разброс проката и цинка</text>
  <text x="308" y="244" fill="#cbd5e1" font-family="monospace" font-size="11">Запас +5%: +5,6 кг</text>
  <text x="308" y="264" fill="#f59e0b" font-family="monospace" font-size="13" font-weight="bold">≈ 118,4 кг расчёт</text>
  <text x="308" y="284" fill="#94a3b8" font-family="monospace" font-size="10">HDG (горячий цинк): +6–7%</text>

  <path d="M516 237 L536 237 M530 231 L536 237 L530 243" fill="none" stroke="#f59e0b" stroke-width="2"/>

  <rect x="540" y="176" width="220" height="122" rx="8" fill="#1e293b" stroke="#34d399" stroke-width="1.5"/>
  <text x="558" y="200" fill="#34d399" font-family="monospace" font-size="12" font-weight="bold">3. КРАТНО ТАРЕ</text>
  <text x="558" y="224" fill="#e2e8f0" font-family="monospace" font-size="11">Заводская коробка 25 кг</text>
  <text x="558" y="244" fill="#cbd5e1" font-family="monospace" font-size="11">Округление вверх: 5 кор.</text>
  <text x="558" y="264" fill="#34d399" font-family="monospace" font-size="13" font-weight="bold">= 125 кг (≈ 2 215 шт)</text>
  <text x="558" y="284" fill="#94a3b8" font-family="monospace" font-size="10">+ гайки/шайбы под 2 215 шт</text>
`;
}

function renderNutHeightCompare(): string {
  const rows = [
    { d: "M10", sDin: "17", sIso: "16", mDin: "8,0", mIso: "8,4", diff: "+0,4" },
    { d: "M12", sDin: "19", sIso: "18", mDin: "10,0", mIso: "10,8", diff: "+0,8" },
    { d: "M14", sDin: "22", sIso: "21", mDin: "11,0", mIso: "12,8", diff: "+1,8" },
    { d: "M22", sDin: "32", sIso: "34", mDin: "18,0", mIso: "19,4", diff: "+1,4" },
  ];

  const tableRows = rows
    .map((r, idx) => {
      const y = 136 + idx * 36;
      const bg = idx % 2 === 0 ? "#1e293b" : "#0f172a";
      return `
  <rect x="378" y="${y - 20}" width="382" height="32" rx="3" fill="${bg}" stroke="#334155" stroke-width="0.8"/>
  <text x="394" y="${y}" fill="#e2e8f0" font-family="monospace" font-size="12" font-weight="bold">${r.d}</text>
  <text x="454" y="${y}" fill="#60a5fa" font-family="monospace" font-size="11">${r.sDin} / ${r.sIso} мм</text>
  <text x="572" y="${y}" fill="#f59e0b" font-family="monospace" font-size="11">${r.mDin} / ${r.mIso} мм</text>
  <text x="746" y="${y}" fill="#34d399" font-family="monospace" font-size="11" font-weight="bold" text-anchor="end">${r.diff} мм</text>`;
    })
    .join("");

  return `
  <text x="40" y="38" fill="#f59e0b" font-family="monospace" font-size="14" font-weight="bold">СРАВНЕНИЕ ГАЕК: DIN 934 vs ISO 4032 / ГОСТ 5915-70</text>
  <line x1="40" y1="48" x2="760" y2="48" stroke="#334155" stroke-width="1"/>

  <rect x="40" y="66" width="318" height="202" rx="8" fill="#1e293b" stroke="#334155" stroke-width="1"/>
  <text x="58" y="88" fill="#e2e8f0" font-family="monospace" font-size="12" font-weight="bold">Профиль высоты m (пример M16)</text>

  <text x="112" y="114" fill="#60a5fa" font-family="monospace" font-size="11" font-weight="bold" text-anchor="middle">DIN 934</text>
  <rect x="70" y="138" width="84" height="72" rx="4" fill="#0f172a" stroke="#60a5fa" stroke-width="2"/>
  <line x1="92" y1="138" x2="92" y2="210" stroke="#60a5fa" stroke-width="1.2"/>
  <line x1="132" y1="138" x2="132" y2="210" stroke="#60a5fa" stroke-width="1.2"/>
  <text x="112" y="232" fill="#93c5fd" font-family="monospace" font-size="11" text-anchor="middle">m = 13,0 мм</text>
  <text x="112" y="248" fill="#94a3b8" font-family="monospace" font-size="10" text-anchor="middle">≈ 0,8 · d</text>

  <text x="266" y="114" fill="#f59e0b" font-family="monospace" font-size="11" font-weight="bold" text-anchor="middle">ISO 4032</text>
  <rect x="224" y="124" width="84" height="86" rx="4" fill="#0f172a" stroke="#f59e0b" stroke-width="2"/>
  <line x1="246" y1="124" x2="246" y2="210" stroke="#f59e0b" stroke-width="1.2"/>
  <line x1="286" y1="124" x2="286" y2="210" stroke="#f59e0b" stroke-width="1.2"/>
  <line x1="164" y1="138" x2="216" y2="138" stroke="#64748b" stroke-width="1" stroke-dasharray="3,3"/>
  <line x1="164" y1="124" x2="216" y2="124" stroke="#34d399" stroke-width="1.2" stroke-dasharray="3,3"/>
  <text x="190" y="118" fill="#34d399" font-family="monospace" font-size="10" font-weight="bold" text-anchor="middle">+1,8 мм</text>
  <text x="266" y="232" fill="#fbbf24" font-family="monospace" font-size="11" text-anchor="middle">m = 14,8 мм</text>
  <text x="266" y="248" fill="#94a3b8" font-family="monospace" font-size="10" text-anchor="middle">≈ 0,9 · d</text>

  <text x="378" y="84" fill="#e2e8f0" font-family="monospace" font-size="12" font-weight="bold">4 диаметра с разным ключом S и высотой m</text>
  <rect x="378" y="92" width="382" height="22" rx="3" fill="#334155"/>
  <text x="394" y="107" fill="#cbd5e1" font-family="monospace" font-size="10" font-weight="bold">Резьба</text>
  <text x="454" y="107" fill="#cbd5e1" font-family="monospace" font-size="10" font-weight="bold">S (DIN / ISO)</text>
  <text x="572" y="107" fill="#cbd5e1" font-family="monospace" font-size="10" font-weight="bold">m (DIN / ISO)</text>
  <text x="746" y="107" fill="#cbd5e1" font-family="monospace" font-size="10" font-weight="bold" text-anchor="end">Δm</text>
  ${tableRows}

  <rect x="40" y="280" width="720" height="36" rx="6" fill="#1e293b" stroke="#f59e0b" stroke-width="1.2"/>
  <text x="56" y="302" fill="#fbbf24" font-family="monospace" font-size="11" font-weight="bold">ВЫВОД:</text>
  <text x="112" y="302" fill="#e2e8f0" font-family="monospace" font-size="11">Ключ S у ISO 4032 совпадает с ГОСТ 5915-70; высота m у ISO 4032 выше на 5–16% против срыва резьбы.</text>
`;
}

function renderStainlessA2A4Compare(): string {
  const rows = [
    {
      env: "Сухой цех / склад",
      a2: "Отлично",
      a2Col: "#34d399",
      a4: "Избыточно",
      a4Col: "#60a5fa",
      rec: "Брать A2 (экономия 30–50%)",
    },
    {
      env: "Улица (без соли)",
      a2: "Стойкая",
      a2Col: "#34d399",
      a4: "Отлично",
      a4Col: "#34d399",
      rec: "A2 для рядовых фасадов/узлов",
    },
    {
      env: "Реагенты / бассейны",
      a2: "РИСК питтинга",
      a2Col: "#f59e0b",
      a4: "Стойкая",
      a4Col: "#34d399",
      rec: "Строго A4 (хлориды разрушают A2)",
    },
    {
      env: "Море / химия / CIP",
      a2: "Коррозия",
      a2Col: "#f87171",
      a4: "Стойкая",
      a4Col: "#34d399",
      rec: "Только A4 (+2–3% молибдена)",
    },
  ];

  const rowBlocks = rows
    .map((r, idx) => {
      const y = 132 + idx * 40;
      const bg = idx % 2 === 0 ? "#1e293b" : "#0f172a";
      return `
  <rect x="40" y="${y - 24}" width="720" height="36" rx="4" fill="${bg}" stroke="#334155" stroke-width="0.9"/>
  <text x="56" y="${y - 2}" fill="#e2e8f0" font-family="monospace" font-size="12" font-weight="bold">${r.env}</text>
  <rect x="256" y="${y - 17}" width="128" height="22" rx="4" fill="#0f172a" stroke="${r.a2Col}" stroke-width="1.2"/>
  <text x="320" y="${y - 2}" fill="${r.a2Col}" font-family="monospace" font-size="11" font-weight="bold" text-anchor="middle">${r.a2}</text>
  <rect x="398" y="${y - 17}" width="128" height="22" rx="4" fill="#0f172a" stroke="${r.a4Col}" stroke-width="1.2"/>
  <text x="462" y="${y - 2}" fill="${r.a4Col}" font-family="monospace" font-size="11" font-weight="bold" text-anchor="middle">${r.a4}</text>
  <text x="540" y="${y - 2}" fill="#cbd5e1" font-family="monospace" font-size="10">${r.rec}</text>`;
    })
    .join("");

  return `
  <text x="40" y="38" fill="#f59e0b" font-family="monospace" font-size="14" font-weight="bold">МАТРИЦА СТОЙКОСТИ НЕРЖАВЕЙКИ: A2 (AISI 304) vs A4 (AISI 316)</text>
  <line x1="40" y1="48" x2="760" y2="48" stroke="#334155" stroke-width="1"/>

  <rect x="40" y="58" width="352" height="32" rx="5" fill="#1e293b" stroke="#60a5fa" stroke-width="1.2"/>
  <text x="54" y="78" fill="#60a5fa" font-family="monospace" font-size="11" font-weight="bold">A2 (AISI 304): 18% Cr · 8–10% Ni · 0% Mo</text>
  <rect x="408" y="58" width="352" height="32" rx="5" fill="#1e293b" stroke="#34d399" stroke-width="1.2"/>
  <text x="422" y="78" fill="#34d399" font-family="monospace" font-size="11" font-weight="bold">A4 (AISI 316): 17% Cr · 12% Ni · 2–3% Mo</text>

  <rect x="40" y="96" width="720" height="20" rx="3" fill="#334155"/>
  <text x="56" y="110" fill="#cbd5e1" font-family="monospace" font-size="10" font-weight="bold">СРЕДА ЭКСПЛУАТАЦИИ</text>
  <text x="320" y="110" fill="#cbd5e1" font-family="monospace" font-size="10" font-weight="bold" text-anchor="middle">A2 (AISI 304)</text>
  <text x="462" y="110" fill="#cbd5e1" font-family="monospace" font-size="10" font-weight="bold" text-anchor="middle">A4 (AISI 316)</text>
  <text x="540" y="110" fill="#cbd5e1" font-family="monospace" font-size="10" font-weight="bold">ИНЖЕНЕРНЫЙ ВЫБОР</text>
  ${rowBlocks}

  <rect x="40" y="280" width="720" height="36" rx="6" fill="#1e293b" stroke="#f59e0b" stroke-width="1.2"/>
  <text x="56" y="302" fill="#f59e0b" font-family="monospace" font-size="11" font-weight="bold">МОНТАЖ:</text>
  <text x="118" y="302" fill="#e2e8f0" font-family="monospace" font-size="11">Для пар A2/A4 снижайте обороты гайковёрта и наносите антизадирную пасту против прикипания.</text>
`;
}

function renderIncomingQcSteps(): string {
  const steps = [
    {
      num: "01",
      title: "ДОКУМЕНТЫ",
      color: "#60a5fa",
      lines: ["Паспорт 3.1/2.2", "Номер плавки", "DIN / ГОСТ", "Время: 2 мин"],
    },
    {
      num: "02",
      title: "МАРКИРОВКА",
      color: "#60a5fa",
      lines: ["Клеймо завода", "8.8 / 10.9 / A4", "Нет трещин", "Время: 2 мин"],
    },
    {
      num: "03",
      title: "ГЕОМЕТРИЯ",
      color: "#f59e0b",
      lines: ["Штангенциркуль", "Ключ S и L / b", "Прогон гайки", "Время: 2 мин"],
    },
    {
      num: "04",
      title: "ПОКРЫТИЕ",
      color: "#f59e0b",
      lines: ["Ровный цинк", "Риск H2 на 10.9", "Без белой ржи", "Время: 2 мин"],
    },
    {
      num: "05",
      title: "ВЕС И ТАРА",
      color: "#34d399",
      lines: ["Проба 100 шт", "Допуск ±3–5%", "Акт ТОРГ-2", "Время: 2 мин"],
    },
  ];

  const cards = steps
    .map((s, i) => {
      const x = 40 + i * 146;
      const arrow =
        i < steps.length - 1
          ? `<path d="M${x + 135} 166 L${x + 144} 166 M${x + 140} 162 L${x + 144} 166 L${x + 140} 170" fill="none" stroke="#f59e0b" stroke-width="1.8"/>`
          : "";
      return `
  <rect x="${x}" y="78" width="132" height="176" rx="8" fill="#1e293b" stroke="${s.color}" stroke-width="1.6"/>
  <rect x="${x}" y="78" width="132" height="30" rx="8" fill="#0f172a"/>
  <text x="${x + 12}" y="98" fill="${s.color}" font-family="monospace" font-size="12" font-weight="bold">${s.num} · ${s.title}</text>
  <line x1="${x}" y1="108" x2="${x + 132}" y2="108" stroke="${s.color}" stroke-width="1"/>
  <text x="${x + 12}" y="134" fill="#e2e8f0" font-family="monospace" font-size="11">${s.lines[0]}</text>
  <text x="${x + 12}" y="160" fill="#cbd5e1" font-family="monospace" font-size="11">${s.lines[1]}</text>
  <text x="${x + 12}" y="186" fill="#cbd5e1" font-family="monospace" font-size="11">${s.lines[2]}</text>
  <rect x="${x + 12}" y="214" width="108" height="24" rx="4" fill="#0f172a" stroke="#334155" stroke-width="1"/>
  <text x="${x + 66}" y="230" fill="${s.color}" font-family="monospace" font-size="10" font-weight="bold" text-anchor="middle">${s.lines[3]}</text>
  ${arrow}`;
    })
    .join("");

  return `
  <text x="40" y="38" fill="#f59e0b" font-family="monospace" font-size="14" font-weight="bold">ВХОДНОЙ КОНТРОЛЬ ПАРТИИ МЕТИЗОВ ЗА 10 МИНУТ (5 ШАГОВ)</text>
  <line x1="40" y1="48" x2="760" y2="48" stroke="#334155" stroke-width="1"/>
  ${cards}

  <rect x="40" y="274" width="720" height="42" rx="6" fill="#1e293b" stroke="#f59e0b" stroke-width="1.2"/>
  <text x="56" y="293" fill="#f59e0b" font-family="monospace" font-size="11" font-weight="bold">СТОП-ПРИЁМКА ДО ПОДПИСАНИЯ УПД:</text>
  <text x="56" y="309" fill="#e2e8f0" font-family="monospace" font-size="11">Нет клейма на 8.8–12.9, закусывает гайку или пересорт плавки → фото ярлыка и акт ТОРГ-2.</text>
`;
}

const RENDERERS: Record<SpravochnikDiagramType, () => string> = {
  "bolt-thread-compare": renderBoltThreadCompare,
  "strength-chart": renderStrengthChart,
  "weight-formula": renderWeightFormula,
  "nut-height-compare": renderNutHeightCompare,
  "stainless-a2-a4-compare": renderStainlessA2A4Compare,
  "incoming-qc-steps": renderIncomingQcSteps,
};

function generateAll(): void {
  if (!fs.existsSync(OUT_DIR)) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
  }

  for (const article of getAllArticles()) {
    const renderer = RENDERERS[article.diagram.type];
    const body = renderer();

    const svg = `<svg viewBox="0 0 800 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeXml(article.diagram.alt)}">
  <title>${escapeXml(article.diagram.title)} — ELAR.GROUP</title>
  <desc>${escapeXml(article.diagram.caption)}</desc>
  <defs>
    <pattern id="elar-grid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#1e293b" stroke-width="0.6"/>
    </pattern>
  </defs>
  <rect width="800" height="360" fill="#0f172a"/>
  <rect width="800" height="360" fill="url(#elar-grid)"/>
  <rect x="12" y="12" width="776" height="336" rx="6" fill="none" stroke="#334155" stroke-width="1.2"/>
${body}
  <text x="40" y="338" fill="#64748b" font-family="monospace" font-size="10">Справочник инженера · Опт крепежа и метизов от 30 000 ₽ с НДС</text>
  <text x="760" y="338" fill="#f59e0b" font-family="monospace" font-size="11" font-weight="bold" text-anchor="end">ELAR.GROUP</text>
</svg>
`;

    const outPath = path.join(OUT_DIR, `${article.slug}.svg`);
    fs.writeFileSync(outPath, svg, "utf8");
    console.log(`Generated: public/images/spravochnik/${article.slug}.svg`);
  }
}

generateAll();
