import { closeDb, getDb } from "../src/lib/db";
import { rebuildProductsFts } from "../src/lib/db/fts";

function main() {
  const db = getDb();
  const res = rebuildProductsFts(db);
  console.log(
    `✅ Индекс products_fts пересобран: ${res.indexedCount.toLocaleString("ru-RU")} SKU за ${res.elapsedMs} мс`
  );
  closeDb();
}

main();
