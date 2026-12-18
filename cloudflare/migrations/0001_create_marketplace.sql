CREATE TABLE IF NOT EXISTS packs (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  creator TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved')),
  accent TEXT NOT NULL DEFAULT '#f13b4b',
  accent2 TEXT NOT NULL DEFAULT '#741c29'
);
CREATE INDEX IF NOT EXISTS idx_packs_status_created ON packs(status, created_at DESC);

CREATE TABLE IF NOT EXISTS upload_limits (
  ip_hash TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  uploads INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (ip_hash, window_start)
);
