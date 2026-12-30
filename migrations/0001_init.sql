-- FogLabs Deal Radar schema. The Pages Function creates these tables automatically.
-- This file is included only for inspection/backup; do not run it if the app has already initialized D1.
CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS app_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS ai_providers (id TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL, base_url TEXT NOT NULL DEFAULT '', model TEXT NOT NULL DEFAULT '', enabled INTEGER NOT NULL DEFAULT 1, priority INTEGER NOT NULL DEFAULT 10, encrypted_api_key TEXT, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS products (id TEXT PRIMARY KEY, title TEXT NOT NULL, store TEXT NOT NULL, url TEXT NOT NULL UNIQUE, source TEXT NOT NULL DEFAULT '', current_price REAL NOT NULL, old_price REAL, discount_pct REAL, last_seen_at TEXT NOT NULL, last_analyzed_price REAL, last_notified_price REAL, last_notified_at TEXT, verdict TEXT NOT NULL DEFAULT '', rating_value REAL, review_count INTEGER, rating_source TEXT NOT NULL DEFAULT '', last_price_check_at TEXT);
CREATE TABLE IF NOT EXISTS price_history (id INTEGER PRIMARY KEY AUTOINCREMENT, product_id TEXT NOT NULL, price REAL NOT NULL, recorded_at TEXT NOT NULL, FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE);
CREATE INDEX IF NOT EXISTS idx_price_history_product_time ON price_history(product_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_seen ON products(last_seen_at DESC);
CREATE TABLE IF NOT EXISTS ai_jobs (id TEXT PRIMARY KEY, product_id TEXT NOT NULL, provider_id TEXT NOT NULL, provider_priority INTEGER NOT NULL, job_id TEXT NOT NULL, status TEXT NOT NULL, payload_json TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE);
CREATE UNIQUE INDEX IF NOT EXISTS idx_ai_jobs_open_product ON ai_jobs(product_id) WHERE status IN ('waiting','queued');
CREATE TABLE IF NOT EXISTS login_throttle (ip_hash TEXT PRIMARY KEY, failures INTEGER NOT NULL, window_start INTEGER NOT NULL, blocked_until INTEGER NOT NULL DEFAULT 0);

CREATE TABLE IF NOT EXISTS web_search_sessions (
  id TEXT PRIMARY KEY, query TEXT NOT NULL, search_provider TEXT NOT NULL, results_json TEXT NOT NULL,
  ai_status TEXT NOT NULL DEFAULT 'pending', ai_provider_id TEXT NOT NULL DEFAULT '', ai_job_id TEXT NOT NULL DEFAULT '',
  ai_verdict TEXT NOT NULL DEFAULT '', usage_credits INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL, chat_notified_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_web_search_sessions_created ON web_search_sessions(created_at DESC);

-- Rating fields: la soglia è configurabile nelle impostazioni da 0 a 5 stelle.

-- Schema v8: deduplicazione notifiche per prodotto. La tabella price_history è legacy e non viene usata.
CREATE TABLE IF NOT EXISTS notification_log (id TEXT PRIMARY KEY, product_id TEXT NOT NULL, price REAL NOT NULL, notification_type TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', created_at TEXT NOT NULL, sent_at TEXT, last_error TEXT);
CREATE INDEX IF NOT EXISTS idx_notification_log_product ON notification_log(product_id, created_at DESC);
