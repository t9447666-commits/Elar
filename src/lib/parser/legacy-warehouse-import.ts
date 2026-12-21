import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import zlib from "node:zlib";
import { closeDb, getDb } from "../db";
import { initializeSchema } from "../db/schema";

const DEFAULT_DUMP_PATH = path.join(
  process.cwd(),
  "backups",
  "2026-12-21_rsystemru_bitrix_clean.sql.gz"
);

/**
 * Разбирает VALUES (...) из MySQL INSERT-строки без загрузки всего файла в память.
 */
function parseSqlTuples(valuesBody: string): string[][] {
  const rows: string[][] = [];
  let i = 0;
  const len = valuesBody.length;

  while (i < len) {
    while (i < len && valuesBody[i] !== "(") i += 1;
    if (i >= len) break;
    i += 1; // пропуск '('

    const fields: string[] = [];
    while (i < len) {
      while (i < len && (valuesBody[i] === " " || valuesBody[i] === ",")) i += 1;
      if (i >= len) break;
      if (valuesBody[i] === ")") {
        i += 1;
        break;
      }

      if (valuesBody[i] === "'") {
        i += 1;
        let val = "";
        while (i < len) {
          const ch = valuesBody[i];
          if (ch === "\\" && i + 1 < len) {
            const next = valuesBody[i + 1];
            val += next === "n" ? "\n" : next === "r" ? "\r" : next;
            i += 2;
          } else if (ch === "'" && valuesBody[i + 1] === "'") {
            val += "'";
            i += 2;
          } else if (ch === "'") {
            i += 1;
            break;
          } else {
            val += ch;
            i += 1;
          }
        }
        fields.push(val);
      } else {
        const start = i;
        while (i < len && valuesBody[i] !== "," && valuesBody[i] !== ")") i += 1;
        fields.push(valuesBody.slice(start, i).trim());
      }

      if (valuesBody[i] === ",") i += 1;
    }
    rows.push(fields);
  }
  return rows;
}

/**
 * Фоновый импорт собственных складских остатков ЭЛАР из архивного SQL-дампа
 * в закрытую таблицу warehouse_stock (только для подсказок менеджеру в /admin).
 */
export async function importLegacyWarehouseStock(dumpPath = DEFAULT_DUMP_PATH) {
  if (!fs.existsSync(dumpPath)) {
    console.log(`⚠️ Архивный дамп не найден: ${dumpPath}`);
    return;
  }

  const db = getDb();
  initializeSchema(db);

  const names = new Map<number, string>();
  const qtyMap = new Map<number, number>();
  const priceMap = new Map<number, number>();

  const stream = fs.createReadStream(dumpPath).pipe(zlib.createGunzip());
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

  console.log("📦 Чтение остатков собственного склада ЭЛАР из дампа...");

  for await (const line of rl) {
    if (line.startsWith("INSERT INTO `b_iblock_element` VALUES ")) {
      const tuples = parseSqlTuples(line.slice("INSERT INTO `b_iblock_element` VALUES ".length));
      for (const t of tuples) {
        // В b_iblock_element: [0]=ID, [5]=IBLOCK_ID, [7]=ACTIVE, [11]=NAME
        const id = Number.parseInt(t[0], 10);
        const iblockId = Number.parseInt(t[5], 10);
        if (iblockId === 128 && Number.isFinite(id) && t[11]) {
          names.set(id, t[11]);
        }
      }
    } else if (line.startsWith("INSERT INTO `b_catalog_product` VALUES ")) {
      const tuples = parseSqlTuples(line.slice("INSERT INTO `b_catalog_product` VALUES ".length));
      for (const t of tuples) {
        // [0]=ID, [1]=QUANTITY
        const id = Number.parseInt(t[0], 10);
        const qty = Number.parseFloat(t[1]);
        if (Number.isFinite(id) && Number.isFinite(qty) && qty > 0) {
          qtyMap.set(id, qty);
        }
      }
    } else if (line.startsWith("INSERT INTO `b_catalog_price` VALUES ")) {
      const tuples = parseSqlTuples(line.slice("INSERT INTO `b_catalog_price` VALUES ".length));
      for (const t of tuples) {
        // [1]=PRODUCT_ID, [3]=CATALOG_GROUP_ID, [4]=PRICE
        const pid = Number.parseInt(t[1], 10);
        const grp = Number.parseInt(t[3], 10);
        const price = Number.parseFloat(t[4]);
        if (grp === 7 && Number.isFinite(pid) && Number.isFinite(price) && price > 0) {
          priceMap.set(pid, price);
        }
      }
    }
  }

  const upsertStock = db.prepare(`
    INSERT INTO warehouse_stock (
      legacy_bitrix_id, legacy_name, qty_available, unit, cost_price_rub,
      liquidation_priority, allow_negative_margin, updated_at
    ) VALUES (
      @id, @name, @qty, 'шт', @cost, 10, 1, datetime('now')
    )
    ON CONFLICT(legacy_bitrix_id) DO UPDATE SET
      legacy_name = excluded.legacy_name,
      qty_available = excluded.qty_available,
      cost_price_rub = excluded.cost_price_rub,
      updated_at = datetime('now')
  `);

  let imported = 0;
  const tx = db.transaction(() => {
    for (const [id, name] of names.entries()) {
      const qty = qtyMap.get(id) ?? 0;
      if (qty <= 0) continue;
      const cost = priceMap.get(id) ?? 0;
      upsertStock.run({ id, name, qty, cost });
      imported += 1;
    }
  });
  tx();

  console.log(`✅ Импортировано позиций своего склада в warehouse_stock: ${imported}`);
  closeDb();
}

if (require.main === module) {
  importLegacyWarehouseStock().catch((e) => {
    console.error("Ошибка импорта склада:", e);
    process.exit(1);
  });
}
