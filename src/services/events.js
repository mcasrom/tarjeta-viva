const { z } = require('zod');
const { nanoid } = require('nanoid');
const { tokenHash, newEditToken, tokenMatches } = require('./cards');

const EVENT_TERMS_VERSION = '2026-12-11';

const eventSchema = z.object({
  name: z.string().trim().min(2, 'Nombre demasiado corto').max(120),
  description: z.string().trim().max(800).optional().default(''),
  location: z.string().trim().max(180).optional().default(''),
  organizer: z.string().trim().max(120).optional().default(''),
  logo_url: z.string().trim().max(500).optional().default(''),
  starts_at: z.string().datetime({ offset: true }).or(z.string().datetime()),
  ends_at: z.string().datetime({ offset: true }).or(z.string().datetime()),
}).refine((data) => new Date(data.ends_at) > new Date(data.starts_at), { message: 'La fecha de fin debe ser posterior al inicio', path: ['ends_at'] });

function eventStatus(row) {
  const now = Date.now();
  if (now < new Date(row.starts_at).getTime()) return 'upcoming';
  if (now > new Date(row.ends_at).getTime()) return 'ended';
  return 'active';
}

function publicEvent(row, baseUrl) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    location: row.location,
    organizer: row.organizer,
    logo_url: row.logo_url,
    starts_at: row.starts_at,
    ends_at: row.ends_at,
    status: eventStatus(row),
    public_url: `${baseUrl}/e/${row.id}`,
    qr_url: `${baseUrl}/api/events/${row.id}/qr.png`,
    qr_svg_url: `${baseUrl}/api/events/${row.id}/qr.svg`,
    created_at: row.created_at,
  };
}

function createEventsService(db, baseUrl) {
  const insert = db.prepare(`
    INSERT INTO events (id, name, description, location, organizer, logo_url, starts_at, ends_at, edit_token_hash, terms_version, terms_accepted_at, published, created_at, updated_at)
    VALUES (@id, @name, @description, @location, @organizer, @logo_url, @starts_at, @ends_at, @edit_token_hash, @terms_version, @terms_accepted_at, 1, @created_at, @updated_at)
  `);
  const byId = db.prepare('SELECT * FROM events WHERE id = ? AND published = 1');
  const anyById = db.prepare('SELECT * FROM events WHERE id = ?');
  const incrementView = db.prepare('UPDATE events SET views = views + 1, qr_scans = qr_scans + ? WHERE id = ? AND published = 1');
  const statsById = db.prepare('SELECT views, qr_scans, created_at, name FROM events WHERE id = ? AND published = 1');
  const update = db.prepare(`
    UPDATE events SET name = @name, description = @description, location = @location,
      organizer = @organizer, logo_url = @logo_url, starts_at = @starts_at,
      ends_at = @ends_at, updated_at = @updated_at
    WHERE id = @id AND published = 1
  `);
  const remove = db.prepare('DELETE FROM events WHERE id = ? AND published = 1');

  function parse(input) {
    const parsed = eventSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message || 'Datos no válidos' };
    const data = parsed.data;
    if (data.logo_url) {
      try {
        const url = new URL(data.logo_url);
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
        data.logo_url = url.toString();
      } catch { return { ok: false, error: 'La URL del logo no es válida' }; }
    }
    return { ok: true, data };
  }

  function authorized(id, token) {
    const row = anyById.get(id);
    return tokenMatches(row, token) ? row : null;
  }

  return {
    create(input) {
      if (input?.accept_terms !== true) return { ok: false, error: 'Acepta las condiciones de eventos para continuar' };
      const normalized = parse(input);
      if (!normalized.ok) return normalized;
      const data = normalized.data;
      const now = new Date().toISOString();
      const id = nanoid(10);
      const editToken = newEditToken();
      insert.run({
        id,
        name: data.name,
        description: data.description,
        location: data.location,
        organizer: data.organizer,
        logo_url: data.logo_url,
        starts_at: new Date(data.starts_at).toISOString(),
        ends_at: new Date(data.ends_at).toISOString(),
        edit_token_hash: tokenHash(editToken),
        terms_version: EVENT_TERMS_VERSION,
        terms_accepted_at: now,
        created_at: now,
        updated_at: now,
      });
      return { ok: true, data: { ...publicEvent(byId.get(id), baseUrl), edit_url: `${baseUrl}/editar-evento/${id}#${editToken}` } };
    },
    get(id) { const row = byId.get(id); return row ? publicEvent(row, baseUrl) : null; },
    recordView(id, { qr = false } = {}) {
      setImmediate(() => { try { incrementView.run(qr ? 1 : 0, id); } catch (error) { console.error('recordEventView', error); } });
    },
    update(id, token, input) {
      if (!authorized(id, token)) return { ok: false, status: 401, error: 'Enlace de edición no válido' };
      const normalized = parse(input);
      if (!normalized.ok) return normalized;
      const data = normalized.data;
      update.run({
        id, name: data.name, description: data.description, location: data.location,
        organizer: data.organizer, logo_url: data.logo_url,
        starts_at: new Date(data.starts_at).toISOString(), ends_at: new Date(data.ends_at).toISOString(),
        updated_at: new Date().toISOString(),
      });
      return { ok: true, data: publicEvent(byId.get(id), baseUrl) };
    },
    remove(id, token) {
      if (!authorized(id, token)) return { ok: false, status: 401, error: 'Enlace de edición no válido' };
      remove.run(id);
      return { ok: true };
    },
    stats(id, token) {
      if (!authorized(id, token)) return { ok: false, status: 401, error: 'Enlace de edición no válido' };
      const base = statsById.get(id);
      return base ? { ok: true, data: base } : { ok: false, status: 404, error: 'Evento no encontrado' };
    },
  };
}

module.exports = { createEventsService, publicEvent, eventStatus, EVENT_TERMS_VERSION };
