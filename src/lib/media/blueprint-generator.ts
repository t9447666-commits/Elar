import fs from "node:fs";
import path from "node:path";

export interface BlueprintSpec {
  slug: string;
  title: string;
  standardHint: string;
  dimensionsLabel: string;
  drawingSvg: string;
}

const OUT_DIR = path.join(process.cwd(), "public", "images", "blueprints");

export const BLUEPRINT_SPECS: BlueprintSpec[] = [
  {
    slug: "bolty",
    title: "БОЛТ ШЕСТИГРАННЫЙ",
    standardHint: "DIN 933 / ГОСТ 7798-70",
    dimensionsLabel: "d × L · s · k",
    drawingSvg: `
      <rect x="78" y="88" width="44" height="64" rx="4" fill="#1e293b" stroke="#f59e0b" stroke-width="2.5"/>
      <line x1="78" y1="106" x2="122" y2="106" stroke="#f59e0b" stroke-width="1.5"/>
      <line x1="78" y1="134" x2="122" y2="134" stroke="#f59e0b" stroke-width="1.5"/>
      <rect x="122" y="102" width="166" height="36" fill="#1e293b" stroke="#e2e8f0" stroke-width="2.5"/>
      <path d="M168 102 L162 138 M182 102 L176 138 M196 102 L190 138 M210 102 L204 138 M224 102 L218 138 M238 102 L232 138 M252 102 L246 138 M266 102 L260 138 M280 102 L274 138" stroke="#60a5fa" stroke-width="1.5"/>
      <line x1="122" y1="166" x2="288" y2="166" stroke="#f59e0b" stroke-width="1.5"/>
      <line x1="122" y1="144" x2="122" y2="174" stroke="#64748b" stroke-width="1"/>
      <line x1="288" y1="144" x2="288" y2="174" stroke="#64748b" stroke-width="1"/>
      <text x="205" y="182" fill="#f59e0b" font-family="monospace" font-size="13" text-anchor="middle">L (длина)</text>
      <text x="316" y="125" fill="#60a5fa" font-family="monospace" font-size="13">d</text>
    `,
  },
  {
    slug: "gajki",
    title: "ГАЙКА ШЕСТИГРАННАЯ",
    standardHint: "DIN 934 / ГОСТ 5915-70",
    dimensionsLabel: "d × m · s",
    drawingSvg: `
      <polygon points="160,64 218,98 218,162 160,196 102,162 102,98" fill="#1e293b" stroke="#f59e0b" stroke-width="2.5"/>
      <circle cx="160" cy="130" r="30" fill="#0f172a" stroke="#e2e8f0" stroke-width="2.5"/>
      <circle cx="160" cy="130" r="38" fill="none" stroke="#60a5fa" stroke-width="1.5" stroke-dasharray="5,4"/>
      <rect x="262" y="74" width="38" height="112" rx="3" fill="#1e293b" stroke="#e2e8f0" stroke-width="2.5"/>
      <line x1="262" y1="102" x2="300" y2="102" stroke="#60a5fa" stroke-width="1.5"/>
      <line x1="262" y1="158" x2="300" y2="158" stroke="#60a5fa" stroke-width="1.5"/>
      <text x="281" y="206" fill="#f59e0b" font-family="monospace" font-size="12" text-anchor="middle">m</text>
      <text x="160" y="50" fill="#f59e0b" font-family="monospace" font-size="12" text-anchor="middle">s (ключ)</text>
    `,
  },
  {
    slug: "shajby",
    title: "ШАЙБА ПЛОСКАЯ / ГРОВЕР",
    standardHint: "DIN 125 / DIN 127",
    dimensionsLabel: "d1 × d2 × h",
    drawingSvg: `
      <circle cx="165" cy="128" r="66" fill="#1e293b" stroke="#f59e0b" stroke-width="2.5"/>
      <circle cx="165" cy="128" r="32" fill="#0f172a" stroke="#e2e8f0" stroke-width="2.5"/>
      <rect x="274" y="64" width="16" height="128" fill="#1e293b" stroke="#e2e8f0" stroke-width="2.5"/>
      <line x1="274" y1="96" x2="290" y2="96" stroke="#60a5fa" stroke-width="1.5"/>
      <line x1="274" y1="160" x2="290" y2="160" stroke="#60a5fa" stroke-width="1.5"/>
      <text x="282" y="208" fill="#f59e0b" font-family="monospace" font-size="12" text-anchor="middle">h</text>
      <text x="165" y="48" fill="#60a5fa" font-family="monospace" font-size="12" text-anchor="middle">d2</text>
    `,
  },
  {
    slug: "vinty",
    title: "ВИНТ ЦИЛИНДРИЧЕСКИЙ",
    standardHint: "DIN 912 / ГОСТ 11738-84",
    dimensionsLabel: "d × L · dk · s",
    drawingSvg: `
      <rect x="86" y="84" width="48" height="72" rx="4" fill="#1e293b" stroke="#f59e0b" stroke-width="2.5"/>
      <rect x="96" y="106" width="22" height="28" fill="#0f172a" stroke="#60a5fa" stroke-width="1.5"/>
      <rect x="134" y="104" width="154" height="32" fill="#1e293b" stroke="#e2e8f0" stroke-width="2.5"/>
      <path d="M160 104 L154 136 M174 104 L168 136 M188 104 L182 136 M202 104 L196 136 M216 104 L210 136 M230 104 L224 136 M244 104 L238 136 M258 104 L252 136 M272 104 L266 136" stroke="#60a5fa" stroke-width="1.5"/>
      <text x="210" y="176" fill="#f59e0b" font-family="monospace" font-size="13" text-anchor="middle">L (длина)</text>
    `,
  },
  {
    slug: "shpilki",
    title: "ШПИЛЬКА РЕЗЬБОВАЯ",
    standardHint: "DIN 975 / ГОСТ 22042-76",
    dimensionsLabel: "d × 1000 / 2000 мм",
    drawingSvg: `
      <rect x="64" y="106" width="272" height="28" rx="2" fill="#1e293b" stroke="#e2e8f0" stroke-width="2.5"/>
      <path d="M78 106 L72 134 M94 106 L88 134 M110 106 L104 134 M126 106 L120 134 M142 106 L136 134 M158 106 L152 134 M174 106 L168 134 M190 106 L184 134 M206 106 L200 134 M222 106 L216 134 M238 106 L232 134 M254 106 L248 134 M270 106 L264 134 M286 106 L280 134 M302 106 L296 134 M318 106 L312 134" stroke="#f59e0b" stroke-width="1.5"/>
      <text x="200" y="172" fill="#60a5fa" font-family="monospace" font-size="13" text-anchor="middle">L = 1000 / 2000 мм</text>
    `,
  },
  {
    slug: "ankery",
    title: "АНКЕР КЛИНОВОЙ / БОЛТОВОЙ",
    standardHint: "М6–М24 · БЕТОН / КИРПИЧ",
    dimensionsLabel: "d × L · распор",
    drawingSvg: `
      <rect x="76" y="104" width="160" height="32" fill="#1e293b" stroke="#e2e8f0" stroke-width="2.5"/>
      <rect x="236" y="96" width="52" height="48" rx="3" fill="#1e293b" stroke="#f59e0b" stroke-width="2.5"/>
      <polygon points="288,92 326,108 326,132 288,148" fill="#1e293b" stroke="#60a5fa" stroke-width="2.5"/>
      <rect x="94" y="92" width="22" height="56" rx="2" fill="#0f172a" stroke="#f59e0b" stroke-width="2"/>
      <text x="200" y="182" fill="#f59e0b" font-family="monospace" font-size="12" text-anchor="middle">распорный узел</text>
    `,
  },
  {
    slug: "samorezy",
    title: "САМОРЕЗ / ШУРУП",
    standardHint: "DIN 7981 / DIN 7982 / ГОСТ",
    dimensionsLabel: "d × L · острие / сверло",
    drawingSvg: `
      <polygon points="82,88 106,104 106,136 82,152" fill="#1e293b" stroke="#f59e0b" stroke-width="2.5"/>
      <polygon points="106,104 280,104 320,120 280,136 106,136" fill="#1e293b" stroke="#e2e8f0" stroke-width="2.5"/>
      <path d="M126 100 L120 140 M148 100 L142 140 M170 100 L164 140 M192 100 L186 140 M214 100 L208 140 M236 100 L230 140 M258 100 L252 140 M280 102 L274 138" stroke="#60a5fa" stroke-width="1.8"/>
      <text x="200" y="178" fill="#f59e0b" font-family="monospace" font-size="12" text-anchor="middle">d × L (мм)</text>
    `,
  },
  {
    slug: "takelazh",
    title: "ТАКЕЛАЖ / РЫМ-БОЛТ",
    standardHint: "DIN 580 / DIN 582 / ТРОС",
    dimensionsLabel: "d × г/п",
    drawingSvg: `
      <circle cx="200" cy="88" r="44" fill="none" stroke="#f59e0b" stroke-width="12"/>
      <circle cx="200" cy="88" r="44" fill="none" stroke="#e2e8f0" stroke-width="1.5"/>
      <rect x="174" y="130" width="52" height="18" rx="3" fill="#1e293b" stroke="#e2e8f0" stroke-width="2"/>
      <rect x="184" y="148" width="32" height="52" fill="#1e293b" stroke="#60a5fa" stroke-width="2.5"/>
      <path d="M184 162 L216 158 M184 176 L216 172 M184 190 L216 186" stroke="#f59e0b" stroke-width="1.5"/>
    `,
  },
  {
    slug: "zaklyopki",
    title: "ЗАКЛЕПКА ВЫТЯЖНАЯ",
    standardHint: "DIN 7337 · Al / St / A2",
    dimensionsLabel: "d × L · бортик",
    drawingSvg: `
      <rect x="116" y="88" width="16" height="64" rx="4" fill="#1e293b" stroke="#f59e0b" stroke-width="2.5"/>
      <rect x="132" y="102" width="96" height="36" fill="#1e293b" stroke="#e2e8f0" stroke-width="2.5"/>
      <line x1="228" y1="120" x2="316" y2="120" stroke="#60a5fa" stroke-width="6" stroke-linecap="round"/>
      <circle cx="234" cy="120" r="10" fill="#0f172a" stroke="#f59e0b" stroke-width="2"/>
    `,
  },
  {
    slug: "homuty",
    title: "ХОМУТ ЧЕРВЯЧНЫЙ / СИЛОВОЙ",
    standardHint: "DIN 3017 · NORMA / W1–W4",
    dimensionsLabel: "Ø мин–макс · ширина",
    drawingSvg: `
      <circle cx="200" cy="128" r="58" fill="none" stroke="#e2e8f0" stroke-width="10"/>
      <circle cx="200" cy="128" r="58" fill="none" stroke="#60a5fa" stroke-width="1.5" stroke-dasharray="6,4"/>
      <rect x="172" y="54" width="56" height="28" rx="4" fill="#1e293b" stroke="#f59e0b" stroke-width="2.5"/>
      <rect x="228" y="61" width="22" height="14" rx="2" fill="#f59e0b"/>
    `,
  },
  {
    slug: "dyubeli",
    title: "ДЮБЕЛЬ РАСПОРНЫЙ",
    standardHint: "ФАСАД / РАМА / БЕТОН",
    dimensionsLabel: "d × L · полиамид",
    drawingSvg: `
      <rect x="92" y="92" width="16" height="56" rx="3" fill="#1e293b" stroke="#f59e0b" stroke-width="2.5"/>
      <polygon points="108,100 282,106 306,120 282,134 108,140" fill="#1e293b" stroke="#e2e8f0" stroke-width="2.5"/>
      <line x1="154" y1="120" x2="294" y2="120" stroke="#60a5fa" stroke-width="2"/>
      <path d="M140 100 L146 112 M176 102 L182 112 M212 104 L218 112 M248 105 L254 112" stroke="#f59e0b" stroke-width="2"/>
    `,
  },
  {
    slug: "perforirovannyj",
    title: "ПЕРФОРИРОВАННЫЙ КРЕПЕЖ",
    standardHint: "УГОЛОК / ПЛАСТИНА · ЦИНК",
    dimensionsLabel: "A × B × C × t",
    drawingSvg: `
      <path d="M116 64 L176 64 L176 144 L296 144 L296 184 L116 184 Z" fill="#1e293b" stroke="#e2e8f0" stroke-width="2.5"/>
      <circle cx="146" cy="92" r="7" fill="#0f172a" stroke="#f59e0b" stroke-width="2"/>
      <circle cx="146" cy="124" r="7" fill="#0f172a" stroke="#f59e0b" stroke-width="2"/>
      <circle cx="196" cy="164" r="7" fill="#0f172a" stroke="#60a5fa" stroke-width="2"/>
      <circle cx="232" cy="164" r="7" fill="#0f172a" stroke="#60a5fa" stroke-width="2"/>
      <circle cx="268" cy="164" r="7" fill="#0f172a" stroke="#60a5fa" stroke-width="2"/>
    `,
  },
];

function buildBlueprintSvg(spec: BlueprintSpec): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260" width="400" height="260" role="img" aria-label="${spec.title} — ELAR.GROUP">
  <defs>
    <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" stroke-width="0.8"/>
    </pattern>
  </defs>
  <rect width="400" height="260" fill="#0f172a"/>
  <rect width="400" height="260" fill="url(#grid)"/>
  <rect x="8" y="8" width="384" height="244" rx="6" fill="none" stroke="#334155" stroke-width="1.5"/>

  <g opacity="0.11" transform="rotate(-24 200 130)">
    <text x="200" y="100" fill="#f8fafc" font-family="monospace" font-weight="700" font-size="24" text-anchor="middle" letter-spacing="4">ELAR.GROUP</text>
    <text x="200" y="158" fill="#f8fafc" font-family="monospace" font-weight="700" font-size="24" text-anchor="middle" letter-spacing="4">ELAR.GROUP</text>
  </g>

  <g>
    ${spec.drawingSvg}
  </g>

  <line x1="8" y1="216" x2="392" y2="216" stroke="#334155" stroke-width="1.2"/>
  <text x="20" y="236" fill="#f8fafc" font-family="monospace" font-weight="700" font-size="11">${spec.title}</text>
  <text x="20" y="248" fill="#94a3b8" font-family="monospace" font-size="9">${spec.standardHint} · ${spec.dimensionsLabel}</text>
  <rect x="292" y="222" width="90" height="22" rx="3" fill="#1e293b" stroke="#f59e0b" stroke-width="1"/>
  <text x="337" y="237" fill="#f59e0b" font-family="monospace" font-weight="700" font-size="10" text-anchor="middle">ELAR.GROUP</text>
</svg>
`;
}

export function generateAllBlueprints(): string[] {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const generated: string[] = [];

  for (const spec of BLUEPRINT_SPECS) {
    const filePath = path.join(OUT_DIR, `${spec.slug}.svg`);
    fs.writeFileSync(filePath, buildBlueprintSvg(spec), "utf-8");
    generated.push(filePath);
  }
  return generated;
}

if (require.main === module) {
  const files = generateAllBlueprints();
  console.log(`✅ Сгенерировано инженерных SVG-чертежей с водяным знаком ELAR.GROUP: ${files.length}`);
}
