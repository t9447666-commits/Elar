import type Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { ensureProductsFts } from "./fts";

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  parent_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS standards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  standard_type TEXT NOT NULL CHECK (standard_type IN ('DIN', 'GOST', 'ISO', 'OTHER')),
  title TEXT NOT NULL,
  analog_codes TEXT NOT NULL DEFAULT '[]',
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  svg_schema_path TEXT,
  description TEXT
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sku TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  standard_id INTEGER REFERENCES standards(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  search_text TEXT NOT NULL DEFAULT '',
  diameter TEXT,
  diameter_mm REAL,
  length_mm REAL,
  thread_pitch TEXT,
  strength_class TEXT,
  hardness TEXT,
  is_high_strength INTEGER NOT NULL DEFAULT 0,
  coating TEXT,
  material TEXT,
  unit TEXT NOT NULL DEFAULT 'шт' CHECK (unit IN ('шт', 'кг', 'уп', 'упак')),
  sell_by_pack INTEGER NOT NULL DEFAULT 1,
  pack_qty INTEGER NOT NULL DEFAULT 1,
  pack_pieces INTEGER NOT NULL DEFAULT 1,
  pack_weight_kg REAL NOT NULL DEFAULT 0,
  weight_per_1000_kg REAL NOT NULL DEFAULT 0,
  benchmark_price_rub REAL NOT NULL DEFAULT 0,
  benchmark_in_stock INTEGER NOT NULL DEFAULT 1,
  discount_percent REAL NOT NULL DEFAULT 2.0,
  storefront_price_rub REAL NOT NULL DEFAULT 0,
  price_per_pack_rub REAL NOT NULL DEFAULT 0,
  price_per_piece_rub REAL NOT NULL DEFAULT 0,
  price_per_kg_rub REAL NOT NULL DEFAULT 0,
  manager_discount_percent REAL NOT NULL DEFAULT 0,
  is_frozen INTEGER NOT NULL DEFAULT 0,
  freeze_reason TEXT,
  benchmark_url TEXT,
  remote_stock_label TEXT,
  image_path TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_standard ON products(standard_id);
CREATE INDEX IF NOT EXISTS idx_products_matrix ON products(standard_id, diameter, length_mm);
CREATE INDEX IF NOT EXISTS idx_products_search ON products(search_text);

CREATE TABLE IF NOT EXISTS warehouse_stock (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  legacy_bitrix_id INTEGER UNIQUE,
  legacy_article TEXT,
  legacy_name TEXT NOT NULL,
  qty_available REAL NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'шт',
  cost_price_rub REAL NOT NULL DEFAULT 0,
  liquidation_priority INTEGER NOT NULL DEFAULT 5,
  allow_negative_margin INTEGER NOT NULL DEFAULT 1,
  location TEXT NOT NULL DEFAULT 'Склад ЭЛАР (Владимировка)',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_warehouse_product ON warehouse_stock(product_id);
CREATE INDEX IF NOT EXISTS idx_warehouse_qty ON warehouse_stock(qty_available);

CREATE TABLE IF NOT EXISTS competitors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  domain TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL CHECK (role IN ('PRIMARY_BENCHMARK', 'PRIORITY_SUPPLIER', 'MARKET_MONITOR')),
  priority INTEGER NOT NULL DEFAULT 2,
  category_scope TEXT NOT NULL DEFAULT 'ALL',
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS competitor_offers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  competitor_id INTEGER NOT NULL REFERENCES competitors(id) ON DELETE CASCADE,
  price_rub REAL NOT NULL,
  in_stock INTEGER NOT NULL DEFAULT 1,
  stock_qty_text TEXT,
  source_url TEXT,
  fetched_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(product_id, competitor_id)
);

CREATE INDEX IF NOT EXISTS idx_competitor_offers_product ON competitor_offers(product_id);

CREATE TABLE IF NOT EXISTS manager_discounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  scope TEXT NOT NULL CHECK (scope IN ('SKU', 'CATEGORY', 'CLIENT_INN')),
  target_key TEXT NOT NULL,
  discount_percent REAL NOT NULL DEFAULT 0,
  comment TEXT,
  updated_by TEXT NOT NULL DEFAULT 'manager',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(scope, target_key)
);

CREATE TABLE IF NOT EXISTS inn_scoring_cache (
  inn TEXT PRIMARY KEY,
  ogrn TEXT,
  kpp TEXT,
  company_name TEXT NOT NULL,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('UL', 'IP')),
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  reg_date TEXT,
  authorized_capital_rub REAL,
  traffic_light TEXT NOT NULL CHECK (traffic_light IN ('GREEN', 'YELLOW', 'RED')),
  risk_factors_json TEXT NOT NULL DEFAULT '[]',
  raw_json TEXT,
  checked_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_number TEXT NOT NULL UNIQUE,
  channel TEXT NOT NULL CHECK (channel IN ('SITE', 'TELEGRAM', 'WHATSAPP', 'MAX')),
  customer_inn TEXT NOT NULL,
  customer_kpp TEXT,
  customer_name TEXT NOT NULL,
  contact_name TEXT,
  contact_phone TEXT NOT NULL,
  contact_email TEXT,
  delivery_comment TEXT,
  utm_summary TEXT,
  total_rub REAL NOT NULL,
  total_weight_kg REAL NOT NULL DEFAULT 0,
  customer_id INTEGER,
  status TEXT NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'IN_REVIEW', 'INVOICED', 'PAID', 'SHIPPED', 'CANCELLED')),
  manager_note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_orders_inn ON orders(customer_inn);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  sku TEXT NOT NULL,
  name TEXT NOT NULL,
  qty REAL NOT NULL,
  unit TEXT NOT NULL DEFAULT 'уп',
  unit_price_rub REAL NOT NULL,
  manual_discount_percent REAL NOT NULL DEFAULT 0,
  line_total_rub REAL NOT NULL,
  source_decision TEXT DEFAULT 'OWN_WAREHOUSE' CHECK (source_decision IN ('OWN_WAREHOUSE', 'COMPETITOR_BUYOUT', 'MIXED')),
  buyout_competitor_id INTEGER REFERENCES competitors(id) ON DELETE SET NULL,
  buyout_cost_rub REAL
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items(product_id);

CREATE TABLE IF NOT EXISTS system_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS price_engine_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_type TEXT NOT NULL CHECK (event_type IN ('SYNC', 'ALARM_10', 'KILLSWITCH_20', 'QUARANTINE_40', 'EMERGENCY_STOP')),
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  message TEXT NOT NULL,
  details_json TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_price_logs_product ON price_engine_logs(product_id);

CREATE TABLE IF NOT EXISTS parser_checkpoints (
  source TEXT PRIMARY KEY,
  last_page INTEGER NOT NULL DEFAULT 0,
  total_pages INTEGER NOT NULL DEFAULT 0,
  processed_items INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'IDLE' CHECK (status IN ('IDLE', 'RUNNING', 'PAUSED_BLOCKED', 'COMPLETED', 'FAILED')),
  blocked_until TEXT,
  last_error TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS supplier_sku_map (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  supplier_code TEXT NOT NULL,
  supplier_sku TEXT NOT NULL,
  supplier_raw_name TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(supplier_code, supplier_sku)
);

CREATE INDEX IF NOT EXISTS idx_supplier_sku_product ON supplier_sku_map(product_id);

CREATE TABLE IF NOT EXISTS manager_feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  author_role TEXT NOT NULL DEFAULT 'MANAGER',
  area TEXT NOT NULL DEFAULT 'Общее',
  comment TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'IN_PROGRESS', 'DONE')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS pallet_shares (
  token TEXT PRIMARY KEY,
  items_json TEXT NOT NULL,
  total_rub REAL NOT NULL DEFAULT 0,
  total_weight_kg REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS inn_company_cache (
  inn TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  full_name TEXT NOT NULL DEFAULT '',
  kpp TEXT,
  ogrn TEXT,
  address TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  from_dadata INTEGER NOT NULL DEFAULT 1,
  checked_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS admin_otp_challenges (
  challenge_id TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('OWNER', 'MANAGER')),
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS b2b_customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  inn TEXT NOT NULL,
  kpp TEXT,
  company_name TEXT NOT NULL,
  entity_type TEXT NOT NULL DEFAULT 'UL' CHECK (entity_type IN ('UL', 'IP')),
  contact_name TEXT,
  contact_phone TEXT NOT NULL DEFAULT '',
  default_delivery_address TEXT,
  is_verified_inn INTEGER NOT NULL DEFAULT 0,
  newsletter_subscribed INTEGER NOT NULL DEFAULT 0,
  newsletter_categories_json TEXT NOT NULL DEFAULT '[]',
  newsletter_consent_at TEXT,
  newsletter_consent_ip TEXT,
  unsubscribe_token TEXT NOT NULL UNIQUE,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_login_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_b2b_customers_inn ON b2b_customers(inn);
CREATE INDEX IF NOT EXISTS idx_b2b_customers_sub ON b2b_customers(newsletter_subscribed, is_active);

CREATE TABLE IF NOT EXISTS customer_otp_challenges (
  challenge_id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  payload_json TEXT,
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS newsletter_campaigns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subject TEXT NOT NULL,
  intro_text TEXT NOT NULL DEFAULT '',
  items_json TEXT NOT NULL DEFAULT '[]',
  recipients_count INTEGER NOT NULL DEFAULT 0,
  sent_count INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'SENDING', 'COMPLETED', 'FAILED')),
  created_by TEXT NOT NULL DEFAULT 'MANAGER',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS newsletter_deliveries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES newsletter_campaigns(id) ON DELETE CASCADE,
  customer_id INTEGER NOT NULL REFERENCES b2b_customers(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('SENT', 'FAILED')),
  error_text TEXT,
  sent_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(campaign_id, customer_id)
);
`;

interface CompetitorSeed {
  id: string;
  name: string;
  url: string;
  region?: string;
  role: string;
  priority: number;
  categoryScope?: string;
}

function ensureCompetitorColumns(db: Database.Database): void {
  const cols = db
    .prepare("PRAGMA table_info(competitors)")
    .all() as Array<{ name: string }>;
  const existing = new Set(cols.map((c) => c.name));
  if (!existing.has("category_scope")) {
    db.exec(
      "ALTER TABLE competitors ADD COLUMN category_scope TEXT NOT NULL DEFAULT 'ALL'"
    );
  }
}

export function refreshAnonymizedRemoteStockTiers(db: Database.Database): void {
  const offerRows = db
    .prepare(
      `SELECT co.product_id AS productId, GROUP_CONCAT(co.stock_qty_text, ' || ') AS texts
       FROM competitor_offers co
       JOIN competitors comp ON comp.id = co.competitor_id
       WHERE co.in_stock = 1 AND comp.is_active = 1
       GROUP BY co.product_id`
    )
    .all() as Array<{ productId: number; texts: string | null }>;

  const tierMap = new Map<number, string>();
  for (const r of offerRows) {
    let totalParsed = 0;
    if (r.texts) {
      for (const seg of r.texts.split("||")) {
        const cleaned = seg.replace(/фас\.?\s*[\d\s]+\s*шт/gi, " ");
        const matches = cleaned.matchAll(
          /(\d{1,3}(?:[\s\u00A0]\d{3})+|\d{2,7})\s*шт/gi
        );
        for (const m of matches) {
          const n = Number.parseInt(m[1].replace(/[\s\u00A0]/g, ""), 10);
          if (Number.isFinite(n) && n > 0) totalParsed += n;
        }
      }
    }
    const label =
      totalParsed >= 50000
        ? "более 50 000 шт."
        : totalParsed >= 10000
          ? "более 10 000 шт."
          : totalParsed >= 2000
            ? "более 2 000 шт."
            : totalParsed >= 500
              ? "более 500 шт."
              : "в наличии";
    tierMap.set(r.productId, label);
  }

  const prods = db
    .prepare(
      "SELECT id, benchmark_in_stock AS bIn, remote_stock_label AS cur FROM products WHERE is_active = 1"
    )
    .all() as Array<{ id: number; bIn: number; cur: string | null }>;

  const upd = db.prepare(
    "UPDATE products SET remote_stock_label = ? WHERE id = ?"
  );
  const tx = db.transaction(() => {
    for (const p of prods) {
      const next =
        tierMap.get(p.id) ?? (p.bIn === 1 ? "в наличии" : null);
      if (next !== p.cur) {
        upd.run(next, p.id);
      }
    }
  });
  tx();
}

function backfillDiameterMm(db: Database.Database): void {
  const rows = db
    .prepare(
      "SELECT id, diameter FROM products WHERE diameter IS NOT NULL AND TRIM(diameter) != '' AND diameter_mm IS NULL"
    )
    .all() as Array<{ id: number; diameter: string }>;
  if (rows.length === 0) return;

  const upd = db.prepare("UPDATE products SET diameter_mm = ? WHERE id = ?");
  const tx = db.transaction(() => {
    for (const r of rows) {
      const cleaned = r.diameter.replace(/[^0-9.,]/g, "").replace(",", ".");
      const num = Number.parseFloat(cleaned);
      if (Number.isFinite(num) && num > 0) {
        upd.run(num, r.id);
      }
    }
  });
  tx();
}

/**
 * Безопасно добавляет недостающие колонки при эволюции схемы (идемпотентно).
 */
function ensureProductColumns(db: Database.Database): void {
  const cols = db
    .prepare("PRAGMA table_info(products)")
    .all() as Array<{ name: string }>;
  const existing = new Set(cols.map((c) => c.name));

  const additions: Array<[string, string]> = [
    ["hardness", "TEXT"],
    ["is_high_strength", "INTEGER NOT NULL DEFAULT 0"],
    ["sell_by_pack", "INTEGER NOT NULL DEFAULT 1"],
    ["pack_pieces", "INTEGER NOT NULL DEFAULT 1"],
    ["pack_weight_kg", "REAL NOT NULL DEFAULT 0"],
    ["benchmark_in_stock", "INTEGER NOT NULL DEFAULT 1"],
    ["price_per_pack_rub", "REAL NOT NULL DEFAULT 0"],
    ["price_per_piece_rub", "REAL NOT NULL DEFAULT 0"],
    ["price_per_kg_rub", "REAL NOT NULL DEFAULT 0"],
    ["pack_variants_json", "TEXT NOT NULL DEFAULT '[]'"],
    ["diameter_mm", "REAL"],
    ["remote_stock_label", "TEXT"],
  ];

  for (const [col, def] of additions) {
    if (!existing.has(col)) {
      db.exec(`ALTER TABLE products ADD COLUMN ${col} ${def}`);
    }
  }
}

/**
 * Применяет схему БД и загружает базовые настройки и список 18 конкурентов.
 */
export function initializeSchema(db: Database.Database): {
  tablesCount: number;
  competitorsCount: number;
} {
  db.exec(SCHEMA_SQL);
  ensureProductColumns(db);
  ensureCompetitorColumns(db);
  db.exec(
    "CREATE INDEX IF NOT EXISTS idx_products_diameter_len ON products(diameter, length_mm, is_high_strength);"
  );
  db.exec(
    "CREATE INDEX IF NOT EXISTS idx_products_dia_mm_len ON products(diameter_mm, length_mm, is_high_strength);"
  );
  backfillDiameterMm(db);
  const missingRemote = db
    .prepare(
      "SELECT 1 AS ok FROM products WHERE is_active = 1 AND benchmark_in_stock = 1 AND remote_stock_label IS NULL LIMIT 1"
    )
    .get() as { ok: number } | undefined;
  if (missingRemote) {
    refreshAnonymizedRemoteStockTiers(db);
  }
  ensureProductsFts(db);

  const upsertSetting = db.prepare(`
    INSERT INTO system_settings (key, value)
    VALUES (?, ?)
    ON CONFLICT(key) DO NOTHING
  `);

  const defaults: Array<[string, string]> = [
    ["MIN_ORDER_RUB", "30000"],
    ["BENCHMARK_DISCOUNT_MIN_PERCENT", "1.0"],
    ["BENCHMARK_DISCOUNT_MAX_PERCENT", "3.0"],
    ["LOSS_ALARM_PERCENT", "10"],
    ["LOSS_KILLSWITCH_PERCENT", "20"],
    ["ANOMALY_DROP_PERCENT", "40"],
    ["EMERGENCY_STOP_ENABLED", "false"],
  ];

  const txSettings = db.transaction(() => {
    for (const [k, v] of defaults) {
      upsertSetting.run(k, v);
    }
  });
  txSettings();

  const competitorsPath = path.join(process.cwd(), "content", "competitors.json");
  if (fs.existsSync(competitorsPath)) {
    const raw = fs.readFileSync(competitorsPath, "utf-8");
    const parsed = JSON.parse(raw) as
      | CompetitorSeed[]
      | { competitors?: CompetitorSeed[] };
    const list = Array.isArray(parsed) ? parsed : (parsed.competitors ?? []);

    const upsertComp = db.prepare(`
      INSERT INTO competitors (code, name, domain, city, role, priority, category_scope, is_active)
      VALUES (@code, @name, @domain, @city, @role, @priority, @categoryScope, 1)
      ON CONFLICT(code) DO UPDATE SET
        name = excluded.name,
        domain = excluded.domain,
        city = excluded.city,
        role = excluded.role,
        priority = excluded.priority,
        category_scope = excluded.category_scope,
        is_active = 1
    `);

    const txComp = db.transaction(() => {
      const activeCodes: string[] = [];
      for (const c of list) {
        activeCodes.push(c.id);
        const mappedRole =
          c.role === "PRIMARY_BENCHMARK"
            ? "PRIMARY_BENCHMARK"
            : c.priority === 1
              ? "PRIORITY_SUPPLIER"
              : "MARKET_MONITOR";
        const domain = c.url.replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
        upsertComp.run({
          code: c.id,
          name: c.name,
          domain,
          city: c.region ?? "",
          role: mappedRole,
          priority: c.priority ?? 1,
          categoryScope: c.categoryScope ?? "ALL",
        });
      }

      if (activeCodes.length > 0) {
        const placeholders = activeCodes.map(() => "?").join(",");
        db.prepare(
          `DELETE FROM competitors WHERE code NOT IN (${placeholders})`
        ).run(...activeCodes);
      }

      // У Проминвеста оставляем офферы строго только по шпилькам
      db.exec(`
        DELETE FROM competitor_offers
        WHERE competitor_id IN (
          SELECT id FROM competitors WHERE category_scope = 'SHPILKI_ONLY'
        )
        AND product_id NOT IN (
          SELECT p.id FROM products p
          LEFT JOIN categories cat ON cat.id = p.category_id
          WHERE cat.slug = 'shpilki' OR p.name LIKE 'Шпилька%'
        )
      `);
    });
    txComp();
  }

  // Безопасные миграции существующих таблиц
  const orderCols = db
    .prepare("PRAGMA table_info(orders)")
    .all() as Array<{ name: string }>;
  if (!orderCols.some((c) => c.name === "customer_kpp")) {
    db.exec("ALTER TABLE orders ADD COLUMN customer_kpp TEXT");
  }
  if (!orderCols.some((c) => c.name === "utm_summary")) {
    db.exec("ALTER TABLE orders ADD COLUMN utm_summary TEXT");
  }
  if (!orderCols.some((c) => c.name === "customer_id")) {
    db.exec("ALTER TABLE orders ADD COLUMN customer_id INTEGER");
  }

  const tablesRow = db
    .prepare(
      "SELECT COUNT(*) as cnt FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
    )
    .get() as { cnt: number };

  const compRow = db
    .prepare("SELECT COUNT(*) as cnt FROM competitors")
    .get() as { cnt: number };

  return {
    tablesCount: tablesRow.cnt,
    competitorsCount: compRow.cnt,
  };
}
