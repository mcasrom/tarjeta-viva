const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');
const { TEMPLATES } = require('./templates');
const { normalizePhone, normalizeSocial } = require('./lib/validate');

function openDb(dbPath = process.env.DB_PATH || path.join(process.cwd(), 'data', 'cards.db')) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(path.resolve(dbPath)), { recursive: true });
  }
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  migrate(db);
  seedTemplates(db);
  repairStoredCards(db);
  return db;
}

function migrate(db) {
  const cardColumns = new Set(db.prepare('PRAGMA table_info(cards)').all().map((column) => column.name));
  const eventColumns = new Set(db.prepare('PRAGMA table_info(events)').all().map((column) => column.name));
  if (!eventColumns.has('terms_version') && eventColumns.size) db.exec("ALTER TABLE events ADD COLUMN terms_version TEXT NOT NULL DEFAULT ''");
  if (!eventColumns.has('terms_accepted_at') && eventColumns.size) db.exec('ALTER TABLE events ADD COLUMN terms_accepted_at TEXT');
  if (!cardColumns.has('views')) db.exec('ALTER TABLE cards ADD COLUMN views INTEGER NOT NULL DEFAULT 0');
  if (!cardColumns.has('qr_scans')) db.exec('ALTER TABLE cards ADD COLUMN qr_scans INTEGER NOT NULL DEFAULT 0');
  if (!cardColumns.has('is_premium')) db.exec('ALTER TABLE cards ADD COLUMN is_premium INTEGER NOT NULL DEFAULT 0');
  if (!cardColumns.has('specialty')) db.exec("ALTER TABLE cards ADD COLUMN specialty TEXT NOT NULL DEFAULT ''");
  if (!cardColumns.has('description')) db.exec("ALTER TABLE cards ADD COLUMN description TEXT NOT NULL DEFAULT ''");
  if (!cardColumns.has('location')) db.exec("ALTER TABLE cards ADD COLUMN location TEXT NOT NULL DEFAULT ''");
  if (!cardColumns.has('hours')) db.exec("ALTER TABLE cards ADD COLUMN hours TEXT NOT NULL DEFAULT ''");
  if (!cardColumns.has('services')) db.exec("ALTER TABLE cards ADD COLUMN services TEXT NOT NULL DEFAULT ''");
  if (!cardColumns.has('photo_url')) db.exec("ALTER TABLE cards ADD COLUMN photo_url TEXT NOT NULL DEFAULT ''");
  if (!cardColumns.has('logo_url')) db.exec("ALTER TABLE cards ADD COLUMN logo_url TEXT NOT NULL DEFAULT ''");
  if (!cardColumns.has('indexable')) db.exec('ALTER TABLE cards ADD COLUMN indexable INTEGER NOT NULL DEFAULT 0');
  if (!cardColumns.has('note')) db.exec("ALTER TABLE cards ADD COLUMN note TEXT NOT NULL DEFAULT ''");
  if (!cardColumns.has('plan')) db.exec("ALTER TABLE cards ADD COLUMN plan TEXT NOT NULL DEFAULT 'free'");
  if (!cardColumns.has('premium_until')) db.exec('ALTER TABLE cards ADD COLUMN premium_until TEXT');
  if (!cardColumns.has('stripe_customer_id')) db.exec('ALTER TABLE cards ADD COLUMN stripe_customer_id TEXT');
  if (!cardColumns.has('stripe_subscription_id')) db.exec('ALTER TABLE cards ADD COLUMN stripe_subscription_id TEXT');
  if (!cardColumns.has('edit_token_hash')) db.exec('ALTER TABLE cards ADD COLUMN edit_token_hash TEXT');
  if (!cardColumns.has('recovery_hash')) db.exec('ALTER TABLE cards ADD COLUMN recovery_hash TEXT');
  const vqColumns = new Set(db.prepare('PRAGMA table_info(vuelveqr_items)').all().map((column) => column.name));
  if (!vqColumns.has('note') && vqColumns.size) db.exec("ALTER TABLE vuelveqr_items ADD COLUMN note TEXT NOT NULL DEFAULT ''");
  const messageColumns = new Set(db.prepare('PRAGMA table_info(vuelveqr_messages)').all().map((column) => column.name));
  if (messageColumns.size && !messageColumns.has('photo_data')) db.exec("ALTER TABLE vuelveqr_messages ADD COLUMN photo_data TEXT NOT NULL DEFAULT ''");
  if (messageColumns.size && !messageColumns.has('photo_mime')) db.exec("ALTER TABLE vuelveqr_messages ADD COLUMN photo_mime TEXT NOT NULL DEFAULT ''");
  if (messageColumns.size && !messageColumns.has('photo_name')) db.exec("ALTER TABLE vuelveqr_messages ADD COLUMN photo_name TEXT NOT NULL DEFAULT ''");
  if (messageColumns.size && !messageColumns.has('photo_bytes')) db.exec('ALTER TABLE vuelveqr_messages ADD COLUMN photo_bytes INTEGER NOT NULL DEFAULT 0');
  const specialColumns = new Set(db.prepare('PRAGMA table_info(special_cards)').all().map((column) => column.name));
  if (specialColumns.size && !specialColumns.has('album')) db.exec("ALTER TABLE special_cards ADD COLUMN album TEXT NOT NULL DEFAULT '[]'");
  if (specialColumns.size && !specialColumns.has('owner_email')) db.exec("ALTER TABLE special_cards ADD COLUMN owner_email TEXT NOT NULL DEFAULT ''");
  if (specialColumns.size && !specialColumns.has('signature')) db.exec("ALTER TABLE special_cards ADD COLUMN signature TEXT NOT NULL DEFAULT ''");
  if (specialColumns.size && !specialColumns.has('deleted_at')) db.exec('ALTER TABLE special_cards ADD COLUMN deleted_at TEXT');
  const recoveryColumns = new Set(db.prepare('PRAGMA table_info(recovery_requests)').all().map((column) => column.name));
  if (!recoveryColumns.has('purpose')) db.exec("ALTER TABLE recovery_requests ADD COLUMN purpose TEXT NOT NULL DEFAULT 'recover'");
  const templateColumns = new Set(db.prepare('PRAGMA table_info(templates)').all().map((column) => column.name));
  if (!templateColumns.has('is_premium')) db.exec('ALTER TABLE templates ADD COLUMN is_premium INTEGER NOT NULL DEFAULT 0');
}

function seedTemplates(db) {
  const find = db.prepare('SELECT id FROM templates WHERE id = ?');
  const insert = db.prepare(
    'INSERT INTO templates (id, name, description, accent, background, text_color, is_premium, active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)'
  );
  const update = db.prepare('UPDATE templates SET name = ?, description = ?, accent = ?, background = ?, text_color = ?, is_premium = ? WHERE id = ?');
  const now = new Date().toISOString();
  db.transaction(() => TEMPLATES.forEach((t) => {
    const premium = t.is_premium ? 1 : 0;
    if (find.get(t.id)) update.run(t.name, t.description, t.accent, t.background, t.text_color, premium, t.id);
    else insert.run(t.id, t.name, t.description, t.accent, t.background, t.text_color, premium, now);
  }))();
}

function repairStoredCards(db) {
  const rows = db.prepare('SELECT id, phone, socials FROM cards').all();
  const update = db.prepare('UPDATE cards SET phone = ?, socials = ? WHERE id = ?');
  for (const row of rows) {
    let socials;
    try { socials = JSON.parse(row.socials || '{}'); } catch { continue; }
    let changed = false;
    const phone = normalizePhone(row.phone);
    if (phone !== row.phone) changed = true;
    for (const key of Object.keys(socials)) {
      try {
        const value = normalizeSocial(key, socials[key]);
        if (value !== socials[key]) { socials[key] = value; changed = true; }
      } catch { /* dato antiguo inválido: no bloquea el arranque */ }
    }
    if (changed) update.run(phone, JSON.stringify(socials), row.id);
  }
}

module.exports = { openDb };
