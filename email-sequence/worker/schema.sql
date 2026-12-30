-- GetMyAgency free-sample list (separate D1 database: getmyagency-sample-list)
CREATE TABLE IF NOT EXISTS subscribers (
  id TEXT PRIMARY KEY,              -- sha256(lower(email)) first 32 hex chars
  email TEXT NOT NULL UNIQUE,
  first_name TEXT,
  status TEXT NOT NULL,            -- pending | confirmed | completed | unsubscribed | bounced
  consent_text TEXT NOT NULL,      -- exact wording shown next to the tick box
  consent_at INTEGER NOT NULL,
  consent_source TEXT,
  confirm_token_hash TEXT,
  confirm_expires_at INTEGER,
  confirm_sent_at INTEGER,
  confirmed_at INTEGER,
  next_step INTEGER,
  next_send_at INTEGER,
  unsubscribed_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_due ON subscribers (status, next_send_at);
CREATE TABLE IF NOT EXISTS sends (
  subscriber_id TEXT NOT NULL,
  kind TEXT NOT NULL,              -- confirm | email 1 ... | email 5
  campaign_id INTEGER,
  status TEXT,
  http_status INTEGER,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (subscriber_id, kind)
);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subscriber_id TEXT,
  event TEXT NOT NULL,
  detail TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events ON events (event, created_at);
