import { closeDb, getDb } from "./index";
import { initializeSchema } from "./schema";

function main() {
  const db = getDb();
  const result = initializeSchema(db);
  console.log(
    `✅ База данных ELAR 2.0 инициализирована: таблиц=${result.tablesCount}, конкурентов=${result.competitorsCount}`
  );
  closeDb();
}

main();
