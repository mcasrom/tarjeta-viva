const crypto = require('node:crypto');
const { z } = require('zod');
const { nanoid } = require('nanoid');
const { tokenHash, newEditToken } = require('./cards');

const itemSchema = z.object({
  label: z.string().trim().min(2, 'Nombre del objeto demasiado corto').max(120),
  kind: z.string().trim().min(2).max(80).default('objeto'),
  owner_name: z.string().trim().max(120).optional().default(''),
  owner_email: z.string().trim().email('Email no válido').max(160),
  note: z.string().trim().max(160).optional().default(''),
});

const waitlistSchema = z.object({
  email: z.string().trim().email('Email no válido').max(160),
  interest: z.enum(['plus', 'pack', 'both']).default('plus'),
  source: z.string().trim().max(80).optional().default('vuelveqr'),
});

const messageSchema = z.object({
  message: z.string().trim().min(5, 'El mensaje es demasiado corto').max(1000),
  finder_name: z.string().trim().max(120).optional().default(''),
  finder_contact: z.string().trim().max(160).optional().default(''),
  photo: z.object({
    data: z.string().max(3_000_000),
    mime: z.string().regex(/^image\/(jpeg|jpg|webp)$/),
    name: z.string().trim().max(120).optional().default('foto-vuelveqr.jpg'),
    bytes: z.number().int().nonnegative(),
  }).optional(),
});

function hashMatches(hash, token) {
  if (!hash || !token) return false;
  const actual = crypto.createHash('sha256').update(String(token)).digest();
  const expected = Buffer.from(hash, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function publicItem(row, baseUrl) {
  return {
    id: row.id,
    label: row.label,
    kind: row.kind,
    active: Boolean(row.active),
    created_at: row.created_at,
    public_url: `${baseUrl}/v/${row.id}`,
    qr_url: `${baseUrl}/api/vuelveqr/${row.id}/qr.png`,
    qr_svg_url: `${baseUrl}/api/vuelveqr/${row.id}/qr.svg`,
  };
}

function ownerItem(row, messages, baseUrl) {
  return {
    ...publicItem(row, baseUrl),
    owner_name: row.owner_name,
    owner_email: row.owner_email,
    note: row.note || '',
    activated_at: row.activated_at,
    messages: messages.map((message) => ({
      id: message.id,
      message: message.message,
      finder_name: message.finder_name,
      finder_contact: message.finder_contact,
      created_at: message.created_at,
      photo: message.photo_data ? {
        data: `data:${message.photo_mime || 'image/jpeg'};base64,${message.photo_data}`,
        mime: message.photo_mime || 'image/jpeg',
        name: message.photo_name || 'foto-vuelveqr.jpg',
        bytes: message.photo_bytes || 0,
      } : null,
    })),
  };
}

function createVuelveQRService(db, baseUrl) {
  const insert = db.prepare(`INSERT INTO vuelveqr_items
    (id, label, kind, owner_name, owner_email, note, access_token_hash, active, created_at, activated_at, updated_at)
    VALUES (@id, @label, @kind, @owner_name, @owner_email, @note, @access_token_hash, 0, @created_at, NULL, @updated_at)`);
  const byId = db.prepare('SELECT * FROM vuelveqr_items WHERE id = ?');
  const byIdActive = db.prepare('SELECT * FROM vuelveqr_items WHERE id = ? AND active = 1');
  const byToken = db.prepare('SELECT * FROM vuelveqr_items WHERE access_token_hash = ?');
  const update = db.prepare(`UPDATE vuelveqr_items SET label = @label, kind = @kind,
    owner_name = @owner_name, note = @note, active = @active, updated_at = @updated_at WHERE id = @id`);
  const activate = db.prepare('UPDATE vuelveqr_items SET active = 1, activated_at = ?, updated_at = ? WHERE id = ?');
  const remove = db.prepare('DELETE FROM vuelveqr_items WHERE id = ?');
  const insertMessage = db.prepare(`INSERT INTO vuelveqr_messages (item_id, message, finder_name, finder_contact, photo_data, photo_mime, photo_name, photo_bytes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const messagesByItem = db.prepare('SELECT * FROM vuelveqr_messages WHERE item_id = ? ORDER BY created_at DESC, id DESC');
  const itemsByEmail = db.prepare('SELECT * FROM vuelveqr_items WHERE lower(owner_email) = lower(?) ORDER BY created_at DESC');
  const updateToken = db.prepare('UPDATE vuelveqr_items SET access_token_hash = ?, updated_at = ? WHERE id = ?');
  const copyMessages = db.prepare(`INSERT INTO vuelveqr_messages (item_id, message, finder_name, finder_contact, photo_data, photo_mime, photo_name, photo_bytes, created_at)
    SELECT ?, message, finder_name, finder_contact, photo_data, photo_mime, photo_name, photo_bytes, created_at FROM vuelveqr_messages WHERE item_id = ?`);
  const insertWaitlist = db.prepare(`INSERT INTO vuelveqr_plus_waitlist (email, interest, source, consent_version, created_at)
    VALUES (@email, @interest, @source, @consent_version, @created_at)
    ON CONFLICT(email) DO UPDATE SET interest = excluded.interest, source = excluded.source, consent_version = excluded.consent_version, created_at = excluded.created_at`);

  function parseItem(input) {
    const parsed = itemSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message || 'Datos no válidos' };
    return { ok: true, data: parsed.data };
  }

  function owner(id, token) {
    const row = byId.get(id);
    if (!row || !hashMatches(row.access_token_hash, token)) return { ok: false, status: 401, error: 'Enlace de gestión no válido' };
    return { ok: true, data: ownerItem(row, messagesByItem.all(id), baseUrl) };
  }

  return {
    create(input) {
      const parsed = parseItem(input);
      if (!parsed.ok) return parsed;
      const data = parsed.data;
      const id = nanoid(10);
      const token = newEditToken();
      const now = new Date().toISOString();
      insert.run({
        id, label: data.label, kind: data.kind, owner_name: data.owner_name,
        owner_email: data.owner_email.toLowerCase(), note: data.note, access_token_hash: tokenHash(token),
        created_at: now, updated_at: now,
      });
      return {
        ok: true,
        data: publicItem(byId.get(id), baseUrl),
        token,
        owner_email: data.owner_email,
        note: data.note,
        label: data.label,
        activation_url: `${baseUrl}/vuelveqr/activar#${token}`,
        edit_url: `${baseUrl}/vuelveqr/${id}#${token}`,
      };
    },
    activate(token) {
      const row = byToken.get(tokenHash(token));
      if (!row) return { ok: false, status: 401, error: 'Enlace de activación no válido' };
      const now = new Date().toISOString();
      if (!row.active) activate.run(now, now, row.id);
      return { ok: true, data: { id: row.id, label: row.label, edit_url: `${baseUrl}/vuelveqr/${row.id}#${token}` } };
    },
    public(id) {
      const row = byIdActive.get(id);
      return row ? { ok: true, data: publicItem(row, baseUrl) } : { ok: false, status: 404, error: 'Identificador no encontrado o desactivado' };
    },
    owner,
    update(id, token, input) {
      const current = owner(id, token);
      if (!current.ok) return current;
      const data = { ...current.data, ...input };
      const parsed = parseItem(data);
      if (!parsed.ok) return parsed;
      update.run({
        id, label: parsed.data.label, kind: parsed.data.kind,
        owner_name: parsed.data.owner_name, note: parsed.data.note,
        active: input.active === false ? 0 : 1,
        updated_at: new Date().toISOString(),
      });
      const row = byId.get(id);
      return { ok: true, data: ownerItem(row, messagesByItem.all(id), baseUrl) };
    },
    remove(id, token) {
      const current = owner(id, token);
      if (!current.ok) return current;
      remove.run(id);
      return { ok: true };
    },
    rotate(id, token) {
      const current = owner(id, token);
      if (!current.ok) return current;
      const row = byId.get(id);
      const newId = nanoid(10);
      const now = new Date().toISOString();
      const transaction = db.transaction(() => {
        insert.run({
          id: newId, label: row.label, kind: row.kind, owner_name: row.owner_name,
          owner_email: row.owner_email, note: row.note || '', access_token_hash: tokenHash(token),
          created_at: now, updated_at: now,
        });
        copyMessages.run(newId, id);
        if (row.active) activate.run(now, row.activated_at || now, newId);
        remove.run(id);
      });
      transaction();
      const fresh = byId.get(newId);
      return {
        ok: true,
        old_id: id,
        data: { ...ownerItem(fresh, messagesByItem.all(newId), baseUrl), edit_url: `${baseUrl}/vuelveqr/${newId}#${token}` },
      };
    },
    requestManage(email) {
      const normalized = String(email || '').trim().toLowerCase();
      if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return { ok: false, status: 400, error: 'Email no válido' };
      const rows = itemsByEmail.all(normalized);
      const now = new Date().toISOString();
      const items = rows.map((row) => {
        const token = newEditToken();
        updateToken.run(tokenHash(token), now, row.id);
        return { id: row.id, label: row.label, active: Boolean(row.active), edit_url: `${baseUrl}/vuelveqr/${row.id}#${token}` };
      });
      return { ok: true, email: normalized, items };
    },
    addWaitlist(input) {
      const parsed = waitlistSchema.safeParse(input);
      if (!parsed.success) return { ok: false, status: 400, error: parsed.error.issues[0]?.message || 'Datos no válidos' };
      insertWaitlist.run({
        email: parsed.data.email.toLowerCase(),
        interest: parsed.data.interest,
        source: parsed.data.source,
        consent_version: '2026-12-13-v1',
        created_at: new Date().toISOString(),
      });
      return { ok: true };
    },
    addMessage(id, input) {
      const row = byIdActive.get(id);
      if (!row) return { ok: false, status: 404, error: 'Identificador no encontrado o desactivado' };
      const parsed = messageSchema.safeParse(input);
      if (!parsed.success) return { ok: false, status: 400, error: parsed.error.issues[0]?.message || 'Mensaje no válido' };
      const now = new Date().toISOString();
      insertMessage.run(id, parsed.data.message, parsed.data.finder_name, parsed.data.finder_contact, parsed.data.photo?.data || '', parsed.data.photo?.mime || '', parsed.data.photo?.name || '', Number(parsed.data.photo?.bytes || 0), now);
      return { ok: true, owner_email: row.owner_email, label: row.label, item_id: id };
    },
  };
}

module.exports = { createVuelveQRService, publicItem, ownerItem };
