const { z } = require('zod');
const { nanoid } = require('nanoid');
const { tokenHash, newEditToken, tokenMatches } = require('./cards');

const SPECIAL_TEMPLATES = [
  { id: 'christmas', name: 'Navidad', occasion: 'christmas' },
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
  video_url: z.union([z.literal(''), httpUrl]).optional().default(''),
  links: z.array(linkSchema).max(6).optional().default([]),
  negocio_url: z.union([z.literal(''), httpUrl]).optional().default(''),
});

function publicSpecial(row, baseUrl) {
  let links = [];
  try { links = JSON.parse(row.links || '[]'); } catch { links = []; }
  return {
    id: row.id,
    template: row.template,
    modality: row.modality,
    title: row.title,
    message: row.message,
    video_url: row.video_url || '',
    links,
    negocio_url: row.negocio_url || '',
    public_url: `${baseUrl}/felicitacion/${row.id}`,
    image_url: row.image_data ? `${baseUrl}/api/especial/${row.id}/image` : '',
    qr_url: `${baseUrl}/api/especial/${row.id}/qr.png`,
    card_url: `${baseUrl}/api/especial/${row.id}/card.png`,
    created_at: row.created_at,
  };
}

function createSpecialService(db, baseUrl) {
  const insert = db.prepare(`INSERT INTO special_cards
    (id, template, modality, title, message, image_data, image_mime, video_url, links, negocio_url, published, access_token_hash, created_at, updated_at)
    VALUES (@id, @template, @modality, @title, @message, @image_data, @image_mime, @video_url, @links, @negocio_url, 1, @access_token_hash, @created_at, @updated_at)`);
  const byId = db.prepare('SELECT * FROM special_cards WHERE id = ? AND published = 1');
  const byIdAny = db.prepare('SELECT * FROM special_cards WHERE id = ?');
  const remove = db.prepare('DELETE FROM special_cards WHERE id = ?');
  return {
    templates: SPECIAL_TEMPLATES,
    modalities: MODALITIES,
    create(input, image = null) {
      const parsed = specialSchema.safeParse(input);
      if (!parsed.success) return { ok: false, status: 400, error: parsed.error.issues[0]?.message || 'Datos no válidos' };
      const data = parsed.data;
      const id = nanoid(10);
      const token = newEditToken();
      const now = new Date().toISOString();
      insert.run({
        id,
        template: data.template,
        modality: data.modality,
        title: data.title,
        message: data.message,
        image_data: image?.data || '',
        image_mime: image?.mime || '',
        video_url: data.video_url || '',
        links: JSON.stringify(data.links || []),
        negocio_url: data.negocio_url || '',
        access_token_hash: tokenHash(token),
        created_at: now,
        updated_at: now,
      });
      const row = byId.get(id);
      return { ok: true, data: { ...publicSpecial(row, baseUrl), manage_url: `${baseUrl}/felicitacion/${id}/gestion#${token}` } };
    },
    get(id) {
      const row = byId.get(id);
      return row ? { ok: true, data: publicSpecial(row, baseUrl) } : { ok: false, status: 404, error: 'Felicitación no encontrada' };
    },
    raw(id) {
      return byId.get(id) || null;
    },
    image(id) {
      const row = byId.get(id);
      if (!row || !row.image_data) return null;
      return { data: row.image_data, mime: row.image_mime || 'image/webp' };
    },
    owner(id, token) {
      const row = byIdAny.get(id);
      if (!row || !tokenMatches({ edit_token_hash: row.access_token_hash }, token)) return { ok: false, status: 401, error: 'Enlace de gestión no válido' };
      return { ok: true, data: { ...publicSpecial(row, baseUrl), manage_url: `${baseUrl}/felicitacion/${id}/gestion` } };
    },
    remove(id, token) {
      const row = byIdAny.get(id);
      if (!row || !tokenMatches({ edit_token_hash: row.access_token_hash }, token)) return { ok: false, status: 401, error: 'Enlace de gestión no válido' };
      remove.run(id);
      return { ok: true };
    },
  };
}

module.exports = { createSpecialService, SPECIAL_TEMPLATES, MODALITIES, publicSpecial };
