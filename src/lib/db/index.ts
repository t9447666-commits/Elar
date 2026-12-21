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

  cachedDb = db;
  return db;
}

export function closeDb(): void {
  if (cachedDb) {
    cachedDb.close();
    cachedDb = null;
  }
}
