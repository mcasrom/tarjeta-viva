const crypto = require('node:crypto');

function day() {
  return new Date().toISOString().slice(0, 10);
}

function consume(db, key, limit, amount = 1) {
  if (!Number.isFinite(limit) || limit <= 0) return false;
  const currentDay = day();
  const run = db.transaction(() => {
    const row = db.prepare('SELECT used FROM daily_usage WHERE day = ? AND key = ?').get(currentDay, key);
    const used = Number(row?.used || 0);
    if (used + amount > limit) return false;
    db.prepare(`INSERT INTO daily_usage (day, key, used) VALUES (?, ?, ?)
      ON CONFLICT(day, key) DO UPDATE SET used = used + excluded.used`).run(currentDay, key, amount);
    return true;
  });
  return run();
}

function emailKey(prefix, email) {
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized) return '';
  const digest = crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 20);
  return `${prefix}:${digest}`;
}

module.exports = { consume, emailKey };
