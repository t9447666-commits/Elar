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

const RENDERERS: Record<SpravochnikDiagramType, () => string> = {
  "bolt-thread-compare": renderBoltThreadCompare,
  "strength-chart": renderStrengthChart,
  "weight-formula": renderWeightFormula,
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
