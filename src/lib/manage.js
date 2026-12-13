const crypto = require('node:crypto');

function tokenHash(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function createManageSession(db, email) {
  const token = crypto.randomBytes(32).toString('base64url');
  const now = new Date();
  const expires = new Date(now.getTime() + 30 * 60 * 1000);
  db.prepare('DELETE FROM manage_sessions WHERE expires_at < ?').run(now.toISOString());
  db.prepare('INSERT INTO manage_sessions (token_hash, email, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .run(tokenHash(token), email.toLowerCase(), expires.toISOString(), now.toISOString());
  return token;
}

function manageEmail(db, token) {
  if (!token) return null;
  const now = new Date().toISOString();
  const row = db.prepare('SELECT email FROM manage_sessions WHERE token_hash = ? AND expires_at > ?').get(tokenHash(token), now);
  return row ? row.email : null;
}

module.exports = { createManageSession, manageEmail, tokenHash };
