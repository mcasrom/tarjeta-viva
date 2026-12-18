PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  accent TEXT NOT NULL,
  background TEXT NOT NULL,
  text_color TEXT NOT NULL,
  is_premium INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cards (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  company TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT '',
  specialty TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  hours TEXT NOT NULL DEFAULT '',
  services TEXT NOT NULL DEFAULT '',
  photo_url TEXT NOT NULL DEFAULT '',
  logo_url TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  socials TEXT NOT NULL DEFAULT '{}',
  template_id TEXT NOT NULL REFERENCES templates(id),
  public_url TEXT NOT NULL,
  is_premium INTEGER NOT NULL DEFAULT 0,
  indexable INTEGER NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',
  plan TEXT NOT NULL DEFAULT 'free',
  premium_until TEXT,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  edit_token_hash TEXT,
  recovery_hash TEXT,
  views INTEGER NOT NULL DEFAULT 0,
  qr_scans INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_cards_created_at ON cards(created_at);
CREATE INDEX IF NOT EXISTS idx_cards_template ON cards(template_id);

CREATE TABLE IF NOT EXISTS card_clicks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  card_id TEXT NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  channel TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_card_clicks_card ON card_clicks(card_id, channel);

CREATE TABLE IF NOT EXISTS recovery_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  purpose TEXT NOT NULL DEFAULT 'recover',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_recovery_requests_expiry ON recovery_requests(expires_at);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  organizer TEXT NOT NULL DEFAULT '',
  logo_url TEXT NOT NULL DEFAULT '',
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  edit_token_hash TEXT NOT NULL,
  terms_version TEXT NOT NULL DEFAULT '',
  terms_accepted_at TEXT,
  views INTEGER NOT NULL DEFAULT 0,
  qr_scans INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_events_dates ON events(starts_at, ends_at);

CREATE TABLE IF NOT EXISTS vuelveqr_items (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'objeto',
  owner_name TEXT NOT NULL DEFAULT '',
  owner_email TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  access_token_hash TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  activated_at TEXT,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_vuelveqr_items_email ON vuelveqr_items(lower(owner_email));
CREATE INDEX IF NOT EXISTS idx_vuelveqr_items_active ON vuelveqr_items(active);

CREATE TABLE IF NOT EXISTS vuelveqr_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id TEXT NOT NULL REFERENCES vuelveqr_items(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  finder_name TEXT NOT NULL DEFAULT '',
  finder_contact TEXT NOT NULL DEFAULT '',
  photo_data TEXT NOT NULL DEFAULT '',
  photo_mime TEXT NOT NULL DEFAULT '',
  photo_name TEXT NOT NULL DEFAULT '',
  photo_bytes INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_vuelveqr_messages_item ON vuelveqr_messages(item_id, created_at);


CREATE TABLE IF NOT EXISTS vuelveqr_plus_waitlist (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  interest TEXT NOT NULL DEFAULT 'plus',
  source TEXT NOT NULL DEFAULT '',
  consent_version TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_vuelveqr_waitlist_interest ON vuelveqr_plus_waitlist(interest);


CREATE TABLE IF NOT EXISTS manage_sessions (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_manage_sessions_expiry ON manage_sessions(expires_at);

CREATE TABLE IF NOT EXISTS special_cards (
  id TEXT PRIMARY KEY,
  template TEXT NOT NULL DEFAULT 'christmas',
  modality TEXT NOT NULL DEFAULT 'personal',
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  signature TEXT NOT NULL DEFAULT '',
  image_data TEXT NOT NULL DEFAULT '',
  image_mime TEXT NOT NULL DEFAULT '',
  album TEXT NOT NULL DEFAULT '[]',
  video_url TEXT NOT NULL DEFAULT '',
  links TEXT NOT NULL DEFAULT '[]',
  negocio_url TEXT NOT NULL DEFAULT '',
  published INTEGER NOT NULL DEFAULT 1,
  access_token_hash TEXT NOT NULL,
  owner_email TEXT NOT NULL DEFAULT '',
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_special_cards_created ON special_cards(created_at);

CREATE TABLE IF NOT EXISTS special_attachments (
  card_id TEXT PRIMARY KEY REFERENCES special_cards(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  mime TEXT NOT NULL DEFAULT 'application/pdf',
  size INTEGER NOT NULL,
  data BLOB NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS daily_usage (
  day TEXT NOT NULL,
  key TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, key)
);
