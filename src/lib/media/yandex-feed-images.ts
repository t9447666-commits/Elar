import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { BLUEPRINT_SPECS, type BlueprintSpec } from "./blueprint-generator";

const OUT_DIR = path.join(process.cwd(), "public", "images", "yandex");

/**
 * Формирует светлую версию векторной карточки 1000×1000 для Яндекс.Товаров:
 * - чистый белый/светло-серый студийный фон (требование модерации Яндекса);
 * - контрастный инженерный чертеж крепежа;
 * - аккуратный полупрозрачный водяной знак ELAR.GROUP.
 */
function buildLightYandexSvg(spec: BlueprintSpec): string {
  // Переводим темную палитру контура в контрастную светлую (через токен, без взаимного перезаписывания)
  const lightDrawing = spec.drawingSvg
    .replaceAll("#1e293b", "__FILL_STEEL__")
    .replaceAll("#0f172a", "__BG_WHITE__")
    .replaceAll("#e2e8f0", "__STROKE_DARK__")
    .replaceAll("#f59e0b", "#d97706")
    .replaceAll("#60a5fa", "#1d4ed8")
    .replaceAll("#64748b", "#475569")
    .replaceAll("__FILL_STEEL__", "#e2e8f0")
    .replaceAll("__BG_WHITE__", "#ffffff")
    .replaceAll("__STROKE_DARK__", "#0f172a");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000">
  <defs>
    <pattern id="lightGrid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#f1f5f9" stroke-width="1.5"/>
    </pattern>
  </defs>
  <rect width="1000" height="1000" fill="#ffffff"/>
  <rect width="1000" height="1000" fill="url(#lightGrid)"/>

  <!-- Деликатный водяной знак ELAR.GROUP -->
  <g opacity="0.06" transform="rotate(-24 500 500)">
    <text x="500" y="340" fill="#0f172a" font-family="sans-serif" font-weight="700" font-size="72" text-anchor="middle" letter-spacing="10">ELAR.GROUP</text>
    <text x="500" y="680" fill="#0f172a" font-family="sans-serif" font-weight="700" font-size="72" text-anchor="middle" letter-spacing="10">ELAR.GROUP</text>
  </g>

  <!-- Основной чертеж по центру -->
  <g transform="translate(80, 175) scale(2.1)">
    ${lightDrawing}
  </g>

  <!-- Чистая инженерная подпись внизу (без рекламных плашек и кричащих надписей) -->
  <line x1="80" y1="815" x2="920" y2="815" stroke="#e2e8f0" stroke-width="2"/>
  <text x="80" y="868" fill="#0f172a" font-family="sans-serif" font-weight="700" font-size="30">${spec.title}</text>
  <text x="80" y="910" fill="#475569" font-family="sans-serif" font-size="22">${spec.standardHint} · ${spec.dimensionsLabel}</text>
  <text x="920" y="892" fill="#d97706" font-family="sans-serif" font-weight="700" font-size="26" text-anchor="end">ELAR.GROUP</text>
</svg>
`;
}

export async function generateAllYandexJpgs(): Promise<string[]> {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const generated: string[] = [];

  for (const spec of BLUEPRINT_SPECS) {
    const svgBuffer = Buffer.from(buildLightYandexSvg(spec), "utf-8");
    const outPath = path.join(OUT_DIR, `${spec.slug}.jpg`);

    await sharp(svgBuffer, { density: 144 })
      .resize(1000, 1000, { fit: "contain", background: "#ffffff" })
      .jpeg({ quality: 92, chromaSubsampling: "4:4:4" })
      .toFile(outPath);

    generated.push(outPath);
  }

  return generated;
}

if (require.main === module) {
  generateAllYandexJpgs()
    .then((files) => {
      console.log(
        `✅ Сгенерировано растровых JPG 1000×1000 для Яндекс.Товаров: ${files.length}`
      );
    })
    .catch((err) => {
      console.error("Ошибка генерации JPG для Яндекса:", err);
      process.exit(1);
    });
}
