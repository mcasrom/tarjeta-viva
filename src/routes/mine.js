const express = require('express');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const { manageEmail } = require('../lib/manage');
const { deleteLocalUpload } = require('../services/uploads');

const writeLimiter = rateLimit({ windowMs: 10 * 60 * 1000, limit: 60, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Demasiadas operaciones; prueba más tarde.' } });
const noteSchema = z.string().trim().max(160).default('');

function mineRouter() {
  const router = express.Router();
  const session = (req) => manageEmail(req.app.locals.db, req.get('x-manage-token'));

  function list(db, email, baseUrl) {
    const cards = db.prepare('SELECT id, name, public_url, note, created_at FROM cards WHERE published = 1 AND lower(email) = lower(?) ORDER BY created_at DESC').all(email).map((card) => ({
      type: 'card',
      id: card.id,
      name: card.name,
      note: card.note || '',
      public_url: card.public_url,
      qr_url: `${baseUrl}/api/cards/${card.id}/qr.png`,
      qr_svg_url: `${baseUrl}/api/cards/${card.id}/qr.svg`,
      created_at: card.created_at,
    }));
    const vuelveqr = db.prepare(`SELECT id, label, kind, note, active, created_at,
      (SELECT COUNT(*) FROM vuelveqr_messages m WHERE m.item_id = v.id) AS messages
      FROM vuelveqr_items v WHERE lower(owner_email) = lower(?) ORDER BY created_at DESC`).all(email).map((item) => ({
      type: 'vuelveqr',
      id: item.id,
      name: item.label,
      kind: item.kind,
      note: item.note || '',
      active: Boolean(item.active),
      messages: item.messages,
      public_url: `${baseUrl}/v/${item.id}`,
      created_at: item.created_at,
    }));
    const special = db.prepare(`SELECT id, title, template, modality, created_at FROM special_cards
      WHERE published = 1 AND deleted_at IS NULL AND lower(owner_email) = lower(?) ORDER BY created_at DESC`).all(email).map((row) => ({
      type: 'special',
      id: row.id,
      name: row.title,
      template: row.template,
      modality: row.modality,
      public_url: `${baseUrl}/felicitacion/${row.id}`,
      qr_url: `${baseUrl}/api/especial/${row.id}/qr.png`,
      card_png_url: `${baseUrl}/api/especial/${row.id}/card.png`,
      created_at: row.created_at,
    }));
    const specialTrash = db.prepare(`SELECT id, title, template, modality, created_at, deleted_at FROM special_cards
      WHERE deleted_at IS NOT NULL AND lower(owner_email) = lower(?) ORDER BY deleted_at DESC`).all(email).map((row) => ({
      type: 'special', id: row.id, name: row.title, template: row.template, modality: row.modality,
      deleted: true, deleted_at: row.deleted_at,
      restore_until: new Date(Date.parse(row.deleted_at) + 14 * 86400000).toISOString(),
      public_url: `${baseUrl}/felicitacion/${row.id}`,
    }));
    return { cards, vuelveqr, special, special_trash: specialTrash };
  }

  router.use((req, res, next) => {
    if (!session(req)) return res.status(401).json({ error: 'Enlace de gestión caducado. Pide uno nuevo.' });
    return next();
  });

  router.get('/', (req, res) => {
    const email = session(req);
    return res.json({ data: { ...list(req.app.locals.db, email, req.app.locals.baseUrl), email } });
  });

  router.post('/delete', writeLimiter, (req, res) => {
    const email = session(req);
    const cards = Array.isArray(req.body?.cards) ? [...new Set(req.body.cards.map(String))].slice(0, 100) : [];
    const vuelveqr = Array.isArray(req.body?.vuelveqr) ? [...new Set(req.body.vuelveqr.map(String))].slice(0, 100) : [];
    const special = Array.isArray(req.body?.special) ? [...new Set(req.body.special.map(String))].slice(0, 100) : [];
    const db = req.app.locals.db;
    const selectedCards = cards.length
      ? db.prepare(`SELECT id, logo_url, photo_url FROM cards WHERE published = 1 AND lower(email) = lower(?) AND id IN (${cards.map(() => '?').join(',')})`).all(email, ...cards)
      : [];
    const selectedSpecial = special.length
      ? db.prepare(`SELECT id FROM special_cards WHERE published = 1 AND lower(owner_email) = lower(?) AND id IN (${special.map(() => '?').join(',')})`).all(email, ...special)
      : [];
    const delCard = db.prepare('DELETE FROM cards WHERE id = ? AND lower(email) = lower(?)');
    const delVq = db.prepare('DELETE FROM vuelveqr_items WHERE id = ? AND lower(owner_email) = lower(?)');
    const softSpecial = db.prepare('UPDATE special_cards SET published = 0, deleted_at = ?, updated_at = ? WHERE id = ? AND lower(owner_email) = lower(?) AND deleted_at IS NULL');
    const now = new Date().toISOString();
    let deletedCards = 0;
    let deletedVuelveqr = 0;
    let deletedSpecial = 0;
    db.transaction(() => {
      for (const card of selectedCards) {
        deletedCards += delCard.run(card.id, email).changes;
        deleteLocalUpload(card.logo_url, req.app.locals.baseUrl);
        deleteLocalUpload(card.photo_url, req.app.locals.baseUrl);
      }
      for (const id of vuelveqr) deletedVuelveqr += delVq.run(id, email).changes;
      for (const item of selectedSpecial) deletedSpecial += softSpecial.run(now, now, item.id, email).changes;
    })();
    return res.json({ data: { cards: deletedCards, vuelveqr: deletedVuelveqr, special: deletedSpecial } });
  });

  router.post('/restore', writeLimiter, (req, res) => {
    const email = session(req);
    const id = String(req.body?.id || '');
    const db = req.app.locals.db;
    const row = db.prepare('SELECT id, deleted_at FROM special_cards WHERE id = ? AND lower(owner_email) = lower(?) AND deleted_at IS NOT NULL').get(id, email);
    if (!row) return res.status(404).json({ error: 'Tarjeta no encontrada en la papelera' });
    const deletedMs = Date.parse(row.deleted_at);
    if (Number.isFinite(deletedMs) && Date.now() - deletedMs > 14 * 86400000) {
      db.prepare('DELETE FROM special_attachments WHERE card_id = ?').run(id);
      db.prepare('DELETE FROM special_cards WHERE id = ?').run(id);
      return res.status(410).json({ error: 'El plazo de recuperación ha caducado' });
    }
    db.prepare('UPDATE special_cards SET deleted_at = NULL, published = 1, updated_at = ? WHERE id = ?').run(new Date().toISOString(), id);
    return res.json({ data: { id, restored: true } });
  });

  router.patch('/note', writeLimiter, (req, res) => {
    const email = session(req);
    const parsed = noteSchema.safeParse(req.body?.note);
    if (!parsed.success) return res.status(400).json({ error: 'La nota no puede superar 160 caracteres' });
    const id = String(req.body?.id || '');
    const type = req.body?.type;
    const db = req.app.locals.db;
    const now = new Date().toISOString();
    const result = type === 'card'
      ? db.prepare('UPDATE cards SET note = ?, updated_at = ? WHERE id = ? AND lower(email) = lower(?)').run(parsed.data, now, id, email)
      : type === 'vuelveqr'
        ? db.prepare('UPDATE vuelveqr_items SET note = ?, updated_at = ? WHERE id = ? AND lower(owner_email) = lower(?)').run(parsed.data, now, id, email)
        : { changes: 0 };
    if (!result.changes) return res.status(404).json({ error: 'Elemento no encontrado' });
    return res.json({ data: { type, id, note: parsed.data } });
  });

  router.patch('/active', writeLimiter, (req, res) => {
    const email = session(req);
    const id = String(req.body?.id || '');
    const active = req.body?.active === true ? 1 : 0;
    const now = new Date().toISOString();
    const result = req.app.locals.db.prepare(`UPDATE vuelveqr_items SET active = ?, activated_at = CASE WHEN ? = 1 AND activated_at IS NULL THEN ? ELSE activated_at END, updated_at = ? WHERE id = ? AND lower(owner_email) = lower(?)`).run(active, active, now, now, id, email);
    if (!result.changes) return res.status(404).json({ error: 'VuelveQR no encontrado' });
    return res.json({ data: { id, active: Boolean(active) } });
  });

  return router;
}

module.exports = { mineRouter };
