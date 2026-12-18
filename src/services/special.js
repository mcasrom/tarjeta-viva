const { z } = require('zod');
const { nanoid } = require('nanoid');
const { tokenHash, newEditToken, tokenMatches } = require('./cards');

const SPECIAL_TEMPLATES = [
  { id: 'christmas', name: 'Navidad', occasion: 'christmas', eyebrow: 'Feliz Navidad', background: '#0b2f2a', secondary: '#17463b', accent: '#d2ad68', text: '#fff8ef', soft: '#f4e8d3' },
  { id: 'birthday', name: 'Cumpleaños', occasion: 'birthday', eyebrow: 'Feliz Cumpleaños', background: '#3a1e2b', secondary: '#512a3a', accent: '#f0c27a', text: '#fff8ef', soft: '#f7e9df' },
  { id: 'anniversary', name: 'Aniversario', occasion: 'anniversary', eyebrow: 'Feliz Aniversario', background: '#13253d', secondary: '#1d3554', accent: '#e0b56b', text: '#fff8ef', soft: '#f2e6d4' },
  { id: 'memory', name: 'Recuerdo / Viaje', occasion: 'memory', eyebrow: 'Recuerdo', background: '#233a4a', secondary: '#315267', accent: '#e6c48a', text: '#fff8ef', soft: '#f3eadc' },
  { id: 'thanks', name: 'Agradecimiento', occasion: 'thanks', eyebrow: 'Gracias', background: '#1f3b32', secondary: '#2b5143', accent: '#d7b27a', text: '#fff8ef', soft: '#efe5d4' },
  { id: 'retirement', name: 'Jubilación', occasion: 'retirement', eyebrow: 'Feliz Jubilación', background: '#3b2d34', secondary: '#57434a', accent: '#d8b58a', text: '#fff8ef', soft: '#f2e5dc' },
  { id: 'newyear', name: 'Año Nuevo', occasion: 'newyear', eyebrow: 'Feliz Año Nuevo', background: '#0e2238', secondary: '#1b3557', accent: '#e8c67a', text: '#fff8ef', soft: '#f1e5cf' },
  { id: 'wedding', name: 'Boda', occasion: 'wedding', eyebrow: '¡Enhorabuena!', background: '#4a2a2f', secondary: '#63383e', accent: '#e6c3a0', text: '#fff8ef', soft: '#f7e8dd' },
  { id: 'newborn', name: 'Nacimiento', occasion: 'newborn', eyebrow: '¡Bienvenido/a!', background: '#203a46', secondary: '#2b4f5f', accent: '#e8d4a8', text: '#fff8ef', soft: '#eaf1ef' },
  { id: 'father', name: 'Día del Padre', occasion: 'father', eyebrow: 'Feliz Día del Padre', background: '#2f3b2f', secondary: '#405040', accent: '#d5b17a', text: '#fff8ef', soft: '#eee5d4' },
  { id: 'mother', name: 'Día de la Madre', occasion: 'mother', eyebrow: 'Feliz Día de la Madre', background: '#4a2833', secondary: '#663746', accent: '#efc4b1', text: '#fff8ef', soft: '#f7e7df' },
  { id: 'condolence', name: 'Condolencias', occasion: 'condolence', eyebrow: 'En memoria', background: '#2f3438', secondary: '#3f464b', accent: '#c9c0b0', text: '#f7f4ef', soft: '#d9d4ca' },
];
const MODALITIES = ['personal', 'institutional', 'commercial'];
const httpUrl = z.string().trim().max(500).refine((value) => {
  try { const parsed = new URL(value); return parsed.protocol === 'http:' || parsed.protocol === 'https:'; } catch { return false; }
}, 'Enlace no válido');
const linkSchema = z.object({ label: z.string().trim().min(1).max(40), url: httpUrl });
const specialSchema = z.object({
  modality: z.enum(MODALITIES),
  template: z.enum(SPECIAL_TEMPLATES.map((item) => item.id)),
  title: z.string().trim().min(2, 'Título demasiado corto').max(90),
  message: z.string().trim().min(10, 'Mensaje demasiado corto').max(1200),
  signature: z.string().trim().max(120).optional().default(''),
  video_url: z.union([z.literal(''), httpUrl]).optional().default(''),
  links: z.array(linkSchema).max(6).optional().default([]),
  negocio_url: z.union([z.literal(''), httpUrl]).optional().default(''),
  owner_email: z.union([z.literal(''), z.string().trim().email('Email no válido').max(160)]).optional().default(''),
});

function parseSpecialInput(input, fallbackModality) {
  const parsed = specialSchema.safeParse({ ...(input || {}), modality: input?.modality || fallbackModality });
  if (!parsed.success) return { ok: false, status: 400, error: parsed.error.issues[0]?.message || 'Datos no válidos' };
  const data = parsed.data;
  if (data.negocio_url) {
    try {
      const url = new URL(data.negocio_url);
      if (url.protocol !== 'https:' || url.hostname !== 'negocio.pruebapublica.com') return { ok: false, status: 400, error: 'El enlace de Negocio Visible debe ser de negocio.pruebapublica.com' };
    } catch {
      return { ok: false, status: 400, error: 'Enlace de Negocio Visible no válido' };
    }
  }
  return { ok: true, data };
}

function publicSpecial(row, baseUrl, attachment = null) {
  let links = [];
  try { links = JSON.parse(row.links || '[]'); } catch { links = []; }
  let album = [];
  try { album = JSON.parse(row.album || '[]'); } catch { album = []; }
  const template = SPECIAL_TEMPLATES.find((item) => item.id === row.template) || SPECIAL_TEMPLATES[0];
  return {
    id: row.id,
    template: row.template,
    template_name: template.name,
    template_eyebrow: template.eyebrow,
    template_colors: { background: template.background, secondary: template.secondary, accent: template.accent, text: template.text, soft: template.soft },
    modality: row.modality,
    title: row.title,
    message: row.message,
    signature: row.signature || '',
    video_url: row.video_url || '',
    links,
    negocio_url: row.negocio_url || '',
    public_url: `${baseUrl}/felicitacion/${row.id}`,
    image_url: row.image_data ? `${baseUrl}/api/especial/${row.id}/image` : '',
    album: album.map((_, index) => `${baseUrl}/api/especial/${row.id}/album/${index}`),
    attachment: attachment ? { url: `${baseUrl}/api/especial/${row.id}/attachment`, filename: attachment.filename, mime: attachment.mime || 'application/pdf', size: attachment.size } : null,
    qr_url: `${baseUrl}/api/especial/${row.id}/qr.png`,
    card_url: `${baseUrl}/api/especial/${row.id}/card.png`,
    created_at: row.created_at,
  };
}

function createSpecialService(db, baseUrl) {
  const insert = db.prepare(`INSERT INTO special_cards
    (id, template, modality, title, message, signature, image_data, image_mime, album, video_url, links, negocio_url, published, access_token_hash, owner_email, created_at, updated_at)
    VALUES (@id, @template, @modality, @title, @message, @signature, @image_data, @image_mime, @album, @video_url, @links, @negocio_url, 1, @access_token_hash, @owner_email, @created_at, @updated_at)`);
  const byId = db.prepare('SELECT * FROM special_cards WHERE id = ? AND published = 1 AND deleted_at IS NULL');
  const byIdAny = db.prepare('SELECT * FROM special_cards WHERE id = ?');
  const remove = db.prepare('DELETE FROM special_cards WHERE id = ?');
  const softRemove = db.prepare('UPDATE special_cards SET published = 0, deleted_at = ?, updated_at = ? WHERE id = ?');
  const attachmentMeta = db.prepare('SELECT card_id, filename, mime, size FROM special_attachments WHERE card_id = ?');
  const attachmentData = db.prepare(`SELECT a.filename, a.mime, a.size, a.data
    FROM special_attachments a JOIN special_cards c ON c.id = a.card_id
    WHERE a.card_id = ? AND c.published = 1 AND c.deleted_at IS NULL`);
  const upsertAttachment = db.prepare(`INSERT INTO special_attachments (card_id, filename, mime, size, data, created_at)
    VALUES (@card_id, @filename, @mime, @size, @data, @created_at)
    ON CONFLICT(card_id) DO UPDATE SET filename=excluded.filename, mime=excluded.mime, size=excluded.size, data=excluded.data, created_at=excluded.created_at`);
  const deleteAttachment = db.prepare('DELETE FROM special_attachments WHERE card_id = ?');
  const meta = (id) => attachmentMeta.get(id) || null;
  const byEmail = db.prepare('SELECT * FROM special_cards WHERE lower(owner_email) = lower(?) AND deleted_at IS NULL ORDER BY created_at DESC');
  const rotateToken = db.prepare('UPDATE special_cards SET access_token_hash = ?, updated_at = ? WHERE id = ?');
  const update = db.prepare(`UPDATE special_cards SET template=@template, modality=@modality, title=@title, message=@message, signature=@signature, video_url=@video_url, links=@links, negocio_url=@negocio_url, owner_email=@owner_email, image_data=COALESCE(@image_data, image_data), image_mime=COALESCE(@image_mime, image_mime), album=COALESCE(@album, album), updated_at=@updated_at WHERE id=@id`);
  return {
    templates: SPECIAL_TEMPLATES,
    modalities: MODALITIES,
    validateCreate(input) {
      const check = parseSpecialInput(input);
      return check.ok ? { ok: true } : check;
    },
    validateUpdate(id, token, input) {
      const row = byIdAny.get(id);
      if (!row || !tokenMatches({ edit_token_hash: row.access_token_hash }, token)) return { ok: false, status: 401, error: 'Enlace de gestión no válido' };
      const check = parseSpecialInput(input, row.modality);
      return check.ok ? { ok: true } : check;
    },
    create(input, image = null, album = [], attachment = null) {
      const check = parseSpecialInput(input);
      if (!check.ok) return check;
      const data = check.data;
      const id = nanoid(10);
      const token = newEditToken();
      const now = new Date().toISOString();
      insert.run({
        id,
        template: data.template,
        modality: data.modality,
        title: data.title,
        message: data.message,
        signature: data.signature || '',
        image_data: image?.data || '',
        image_mime: image?.mime || '',
        album: JSON.stringify(album || []),
        video_url: data.video_url || '',
        links: JSON.stringify(data.links || []),
        negocio_url: data.negocio_url || '',
        access_token_hash: tokenHash(token),
        owner_email: String(data.owner_email || '').trim().toLowerCase(),
        created_at: now,
        updated_at: now,
      });
      if (attachment) upsertAttachment.run({ card_id: id, filename: attachment.filename, mime: 'application/pdf', size: attachment.size, data: attachment.data, created_at: now });
      const row = byId.get(id);
      return { ok: true, data: { ...publicSpecial(row, baseUrl, meta(id)), manage_url: `${baseUrl}/felicitacion/${id}/gestion#${token}` } };
    },
    get(id) {
      const row = byId.get(id);
      return row ? { ok: true, data: publicSpecial(row, baseUrl, meta(id)) } : { ok: false, status: 404, error: 'Tarjeta no encontrada' };
    },
    raw(id) {
      return byId.get(id) || null;
    },
    image(id) {
      const row = byId.get(id);
      if (!row || !row.image_data) return null;
      return { data: row.image_data, mime: row.image_mime || 'image/webp' };
    },
    albumImage(id, index) {
      const row = byId.get(id);
      if (!row) return null;
      let album = [];
      try { album = JSON.parse(row.album || '[]'); } catch { album = []; }
      const item = album[index];
      return item?.data ? { data: item.data, mime: item.mime || 'image/webp' } : null;
    },
    attachment(id) {
      return attachmentData.get(id) || null;
    },
    owner(id, token) {
      const row = byIdAny.get(id);
      if (!row || !tokenMatches({ edit_token_hash: row.access_token_hash }, token)) return { ok: false, status: 401, error: 'Enlace de gestión no válido' };
      if (row.deleted_at || !row.published) return { ok: false, status: 404, error: 'Tarjeta retirada' };
      return { ok: true, data: { ...publicSpecial(row, baseUrl, meta(id)), owner_email: row.owner_email || '', manage_url: `${baseUrl}/felicitacion/${id}/gestion` } };
    },
    update(id, token, input, image = null, album = null, attachment = null, removeAttachment = false) {
      const row = byIdAny.get(id);
      if (!row || !tokenMatches({ edit_token_hash: row.access_token_hash }, token)) return { ok: false, status: 401, error: 'Enlace de gestión no válido' };
      if (row.deleted_at || !row.published) return { ok: false, status: 404, error: 'Tarjeta retirada' };
      const check = parseSpecialInput(input, row.modality);
      if (!check.ok) return check;
      const data = check.data;
      update.run({
        id,
        template: data.template,
        modality: data.modality,
        title: data.title,
        message: data.message,
        signature: data.signature || '',
        video_url: data.video_url || '',
        links: JSON.stringify(data.links || []),
        negocio_url: data.negocio_url || '',
        owner_email: String(data.owner_email || '').trim().toLowerCase(),
        image_data: image?.data || null,
        image_mime: image?.mime || null,
        album: album ? JSON.stringify(album) : null,
        updated_at: new Date().toISOString(),
      });
      if (attachment) upsertAttachment.run({ card_id: id, filename: attachment.filename, mime: 'application/pdf', size: attachment.size, data: attachment.data, created_at: new Date().toISOString() });
      else if (removeAttachment) deleteAttachment.run(id);
      return { ok: true, data: { ...publicSpecial(byIdAny.get(id), baseUrl, meta(id)), manage_url: `${baseUrl}/felicitacion/${id}/gestion` } };
    },
    requestRecovery(email) {
      const normalized = String(email || '').trim().toLowerCase();
      if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return { ok: false, status: 400, error: 'Email no válido' };
      const rows = byEmail.all(normalized);
      const now = new Date().toISOString();
      const items = rows.map((row) => {
        const fresh = newEditToken();
        rotateToken.run(tokenHash(fresh), now, row.id);
        return { ...publicSpecial(row, baseUrl, meta(row.id)), manage_url: `${baseUrl}/felicitacion/${row.id}/gestion#${fresh}` };
      });
      return { ok: true, email: normalized, items };
    },
    remove(id, token) {
      const row = byIdAny.get(id);
      if (!row || !tokenMatches({ edit_token_hash: row.access_token_hash }, token)) return { ok: false, status: 401, error: 'Enlace de gestión no válido' };
      if (row.deleted_at) return { ok: true };
      const now = new Date().toISOString();
      softRemove.run(now, now, id);
      return { ok: true };
    },
    restore(id, email) {
      const normalized = String(email || '').trim().toLowerCase();
      const row = byIdAny.get(id);
      if (!row || !normalized || String(row.owner_email || '').toLowerCase() !== normalized) return { ok: false, status: 404, error: 'Tarjeta no encontrada' };
      if (!row.deleted_at) return { ok: true, data: { id, restored: true } };
      const deletedMs = Date.parse(row.deleted_at);
      if (Number.isFinite(deletedMs) && Date.now() - deletedMs > SPECIAL_TRASH_DAYS * 86400000) {
        db.transaction(() => { deleteAttachment.run(id); remove.run(id); })();
        return { ok: false, status: 410, error: 'El plazo de recuperación ha caducado' };
      }
      db.prepare('UPDATE special_cards SET deleted_at = NULL, published = 1, updated_at = ? WHERE id = ?').run(new Date().toISOString(), id);
      return { ok: true, data: { id, restored: true } };
    },
  };
}

const SPECIAL_TRASH_DAYS = 14;

function purgeDeletedSpecialCards(db, days = SPECIAL_TRASH_DAYS) {
  const cutoff = new Date(Date.now() - days * 86400000).toISOString();
  const rows = db.prepare('SELECT id FROM special_cards WHERE deleted_at IS NOT NULL AND deleted_at < ?').all(cutoff);
  if (!rows.length) return 0;
  const delAttachment = db.prepare('DELETE FROM special_attachments WHERE card_id = ?');
  const delCard = db.prepare('DELETE FROM special_cards WHERE id = ?');
  db.transaction(() => { for (const row of rows) { delAttachment.run(row.id); delCard.run(row.id); } })();
  return rows.length;
}

module.exports = { createSpecialService, SPECIAL_TEMPLATES, MODALITIES, publicSpecial, purgeDeletedSpecialCards, SPECIAL_TRASH_DAYS };
