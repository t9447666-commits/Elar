import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const DEFAULT_DB_PATH = path.join(process.cwd(), "data", "elar.db");

let cachedDb: Database.Database | null = null;

/**
 * Возвращает единый экземпляр подключения к SQLite (WAL-режим, FK включены).
 * Путь можно переопределить через DATABASE_PATH в .env.
 */
export function getDb(): Database.Database {
  if (cachedDb) {
    return cachedDb;
  }

  const dbPath = process.env.DATABASE_PATH
    ? path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.DATABASE_PATH)
    : DEFAULT_DB_PATH;

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");

  // Автоматическая страховка новых колонок products при сборке Next.js и Zero-Downtime деплое
  try {
    const hasProducts = db
      .prepare(
        "SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = 'products' LIMIT 1"
      )
      .get() as { ok: number } | undefined;
    if (hasProducts) {
      const cols = new Set(
        (
          db.prepare("PRAGMA table_info(products)").all() as Array<{ name: string }>
        ).map((c) => c.name)
      );
      if (!cols.has("diameter_mm")) {
        try {
          db.exec("ALTER TABLE products ADD COLUMN diameter_mm REAL");
        } catch {
          // колонка уже добавлена параллельным воркером сборки
        }
      }
      if (!cols.has("remote_stock_label")) {
        try {
          db.exec("ALTER TABLE products ADD COLUMN remote_stock_label TEXT");
        } catch {
          // колонка уже добавлена параллельным воркером сборки
        }
      }
    }
  } catch {
    // ignore read-only or empty bootstrap state
  }

  cachedDb = db;
  return db;
}

export function closeDb(): void {
  if (cachedDb) {
    cachedDb.close();
    cachedDb = null;
  }
}
