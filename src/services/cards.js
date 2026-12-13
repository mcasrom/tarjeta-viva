const crypto = require('node:crypto');
const { nanoid } = require('nanoid');
const { normalizeCard } = require('../lib/validate');
const { createManageSession } = require('../lib/manage');

const CLICK_CHANNELS = new Set([
  'email', 'phone', 'whatsapp', 'website',
  'linkedin', 'x', 'instagram', 'github', 'facebook', 'tiktok',
  'share', 'vcf',
]);

function publicCard(row, baseUrl) {
  return {
    id: row.id,
    name: row.name,
    company: row.company,
    role: row.role,
    specialty: row.specialty,
    description: row.description,
    location: row.location,
    hours: row.hours,
    services: row.services,
    photo_url: row.photo_url,
    logo_url: row.logo_url,
    phone: row.phone,
    email: row.email,
    website: row.website,
    socials: JSON.parse(row.socials || '{}'),
    template: row.template_id,
    is_premium: Boolean(row.is_premium),
    indexable: Boolean(row.indexable),
    public_url: `${baseUrl}/tarjeta/${row.id}`,
    qr_url: `${baseUrl}/api/cards/${row.id}/qr.png`,
    qr_svg_url: `${baseUrl}/api/cards/${row.id}/qr.svg`,
    vcf_url: `${baseUrl}/api/cards/${row.id}/vcf`,
    published: Boolean(row.published),
    created_at: row.created_at,
  };
}

function ownerCard(row, baseUrl) {
  return { ...publicCard(row, baseUrl), note: row.note || '' };
}

function newEditToken() {
  return crypto.randomBytes(32).toString('base64url');
}

function tokenHash(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function newRecoveryCode() {
  return crypto.randomBytes(16).toString('base64url');
}

function tokenMatches(row, token) {
  if (!row?.edit_token_hash || !token) return false;
  const actual = crypto.createHash('sha256').update(String(token)).digest();
  const expected = Buffer.from(row.edit_token_hash, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function createCardsService(db, baseUrl) {
  const insert = db.prepare(`
    INSERT INTO cards (id, name, company, role, specialty, description, location, hours, services, photo_url, logo_url, phone, email, website, socials, template_id, public_url, is_premium, indexable, note, edit_token_hash, recovery_hash, published, created_at, updated_at)
    VALUES (@id, @name, @company, @role, @specialty, @description, @location, @hours, @services, @photo_url, @logo_url, @phone, @email, @website, @socials, @template_id, @public_url, @is_premium, @indexable, @note, @edit_token_hash, @recovery_hash, 1, @created_at, @updated_at)
  `);
  const byId = db.prepare('SELECT * FROM cards WHERE id = ? AND published = 1');
  const byIdAny = db.prepare('SELECT * FROM cards WHERE id = ?');
  const templateById = db.prepare('SELECT id, is_premium FROM templates WHERE id = ? AND active = 1');
  const incrementView = db.prepare('UPDATE cards SET views = views + 1, qr_scans = qr_scans + ? WHERE id = ? AND published = 1');
  const statsById = db.prepare('SELECT views, qr_scans, created_at, template_id, is_premium, name FROM cards WHERE id = ? AND published = 1');
  const clicksById = db.prepare('SELECT channel, COUNT(*) AS n FROM card_clicks WHERE card_id = ? GROUP BY channel');
  const insertClick = db.prepare('INSERT INTO card_clicks (card_id, channel, created_at) VALUES (?, ?, ?)');
  const update = db.prepare(`
    UPDATE cards SET name = @name, company = @company, role = @role,
      specialty = @specialty, description = @description, location = @location,
      hours = @hours, services = @services, photo_url = @photo_url,
      logo_url = @logo_url, indexable = @indexable, note = @note, phone = @phone, email = @email,
      website = @website, socials = @socials, template_id = @template_id,
      updated_at = @updated_at
    WHERE id = @id AND published = 1
  `);
  const remove = db.prepare('DELETE FROM cards WHERE id = ? AND published = 1');
  const insertRecoveryRequest = db.prepare('INSERT INTO recovery_requests (email, token_hash, expires_at, purpose, created_at) VALUES (?, ?, ?, ?, ?)');
  const findRecoveryRequest = db.prepare("SELECT * FROM recovery_requests WHERE token_hash = ? AND used_at IS NULL AND expires_at > ? AND purpose = 'recover'");
  const findListRequest = db.prepare("SELECT * FROM recovery_requests WHERE token_hash = ? AND used_at IS NULL AND expires_at > ? AND purpose = 'list'");
  const useRecoveryRequest = db.prepare('UPDATE recovery_requests SET used_at = ? WHERE id = ? AND used_at IS NULL');
  const cardsByEmail = db.prepare('SELECT id, name, public_url, note, created_at FROM cards WHERE published = 1 AND lower(email) = lower(?) ORDER BY created_at DESC');
  const vuelveqrByEmail = db.prepare('SELECT id, label, kind, note, active, created_at FROM vuelveqr_items WHERE lower(owner_email) = lower(?) ORDER BY created_at DESC');
  const setPhoto = db.prepare("UPDATE cards SET photo_url = ?, updated_at = ? WHERE id = ? AND published = 1");
  const setLogo = db.prepare("UPDATE cards SET logo_url = ?, updated_at = ? WHERE id = ? AND published = 1");

  function authorized(id, token) {
    const row = byIdAny.get(id);
    return tokenMatches(row, token) ? row : null;
  }

  return {
    create(input) {
      const normalized = normalizeCard(input);
      if (!normalized.ok) return normalized;
      const data = normalized.data;
      const template = templateById.get(data.template);
      if (!template) return { ok: false, error: 'Plantilla no disponible' };
      if (template.is_premium && !data.premium) return { ok: false, error: 'Activa la plantilla Pro para continuar' };
      const now = new Date().toISOString();
      const id = nanoid(10);
      const editToken = newEditToken();
      const recoveryCode = newRecoveryCode();
      insert.run({
        id,
        name: data.name,
        company: data.company,
        role: data.role,
        specialty: data.specialty,
        description: data.description,
        location: data.location,
        hours: data.hours,
        services: data.services,
        photo_url: data.photo_url,
        logo_url: data.logo_url,
        phone: data.phone,
        email: data.email,
        website: data.website,
        socials: JSON.stringify(data.socials),
        template_id: data.template,
        public_url: `${baseUrl}/tarjeta/${id}`,
        is_premium: template.is_premium ? 1 : 0,
        indexable: data.indexable ? 1 : 0,
        note: data.note || '',
        edit_token_hash: tokenHash(editToken),
        recovery_hash: tokenHash(recoveryCode),
        created_at: now,
        updated_at: now,
      });
      return {
        ok: true,
        data: { ...publicCard(byId.get(id), baseUrl), edit_url: `${baseUrl}/editar/${id}#${editToken}`, recovery_code: recoveryCode },
      };
    },
    get(id) {
      const row = byId.get(id);
      return row ? publicCard(row, baseUrl) : null;
    },
    recover(id, code) {
      const row = byIdAny.get(id);
      if (!row?.recovery_hash || !code) return { ok: false, status: 401, error: 'Código de recuperación no válido' };
      const actual = Buffer.from(tokenHash(code), 'hex');
      const expected = Buffer.from(row.recovery_hash, 'hex');
      if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) {
        return { ok: false, status: 401, error: 'Código de recuperación no válido' };
      }
      const editToken = newEditToken();
      const recoveryCode = newRecoveryCode();
      db.prepare('UPDATE cards SET edit_token_hash = ?, recovery_hash = ?, updated_at = ? WHERE id = ?')
        .run(tokenHash(editToken), tokenHash(recoveryCode), new Date().toISOString(), id);
      return { ok: true, data: { edit_url: `${baseUrl}/editar/${id}#${editToken}`, recovery_code: recoveryCode } };
    },
    requestRecovery(email) {
      const normalized = String(email || '').trim().toLowerCase();
      if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return { ok: false, status: 400, error: 'Email no válido' };
      if (!cardsByEmail.all(normalized).length) return { ok: true, token: null, email: normalized };
      const token = crypto.randomBytes(32).toString('base64url');
      const now = new Date();
      const expires = new Date(now.getTime() + 30 * 60 * 1000);
      db.prepare('DELETE FROM recovery_requests WHERE expires_at < ?').run(now.toISOString());
      insertRecoveryRequest.run(normalized, tokenHash(token), expires.toISOString(), 'recover', now.toISOString());
      return { ok: true, token, email: normalized };
    },
    requestList(email) {
      const normalized = String(email || '').trim().toLowerCase();
      if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return { ok: false, status: 400, error: 'Email no válido' };
      if (!cardsByEmail.all(normalized).length) return { ok: true, token: null, email: normalized };
      const token = crypto.randomBytes(32).toString('base64url');
      const now = new Date();
      const expires = new Date(now.getTime() + 30 * 60 * 1000);
      db.prepare('DELETE FROM recovery_requests WHERE expires_at < ?').run(now.toISOString());
      insertRecoveryRequest.run(normalized, tokenHash(token), expires.toISOString(), 'list', now.toISOString());
      return { ok: true, token, email: normalized };
    },
    confirmList(token) {
      const now = new Date().toISOString();
      const request = findListRequest.get(tokenHash(token), now);
      if (!request) return { ok: false, status: 401, error: 'Enlace de tarjetas no válido o caducado' };
      useRecoveryRequest.run(now, request.id);
      const cards = cardsByEmail.all(request.email).map((card) => ({
        id: card.id,
        name: card.name,
        public_url: card.public_url,
        note: card.note || '',
        qr_url: `${baseUrl}/api/cards/${card.id}/qr.png`,
        qr_svg_url: `${baseUrl}/api/cards/${card.id}/qr.svg`,
        created_at: card.created_at,
      }));
      const vuelveqr = vuelveqrByEmail.all(request.email).map((item) => ({
        id: item.id,
        label: item.label,
        kind: item.kind,
        note: item.note || '',
        active: Boolean(item.active),
        public_url: `${baseUrl}/v/${item.id}`,
        created_at: item.created_at,
      }));
      const manage_token = createManageSession(db, request.email);
      return { ok: true, cards, vuelveqr, manage_token };
    },
    confirmRecovery(token) {
      const now = new Date().toISOString();
      const request = findRecoveryRequest.get(tokenHash(token), now);
      if (!request) return { ok: false, status: 401, error: 'Enlace de recuperación no válido o caducado' };
      useRecoveryRequest.run(now, request.id);
      const cards = cardsByEmail.all(request.email).map((card) => {
        const editToken = newEditToken();
        const recoveryCode = newRecoveryCode();
        db.prepare('UPDATE cards SET edit_token_hash = ?, recovery_hash = ?, updated_at = ? WHERE id = ?')
          .run(tokenHash(editToken), tokenHash(recoveryCode), now, card.id);
        return { id: card.id, name: card.name, edit_url: `${baseUrl}/editar/${card.id}#${editToken}`, recovery_code: recoveryCode };
      });
      return { ok: true, cards };
    },
    update(id, token, input) {
      const row = authorized(id, token);
      if (!row) return { ok: false, status: 401, error: 'Enlace de edición no válido' };
      const normalized = normalizeCard(input);
      if (!normalized.ok) return normalized;
      const data = normalized.data;
      const template = templateById.get(data.template);
      if (!template) return { ok: false, error: 'Plantilla no disponible' };
      if (template.is_premium && !row.is_premium) return { ok: false, error: 'La plantilla Pro requiere pago' };
      update.run({
        id,
        name: data.name,
        company: data.company,
        role: data.role,
        specialty: data.specialty,
        description: data.description,
        location: data.location,
        hours: data.hours,
        services: data.services,
        photo_url: data.photo_url,
        logo_url: data.logo_url,
        indexable: data.indexable ? 1 : 0,
        note: data.note || '',
        phone: data.phone,
        email: data.email,
        website: data.website,
        socials: JSON.stringify(data.socials),
        template_id: data.template,
        updated_at: new Date().toISOString(),
      });
      return { ok: true, data: publicCard(byId.get(id), baseUrl) };
    },
    setImage(id, token, field, url) {
      if (!authorized(id, token)) return { ok: false, status: 401, error: 'Enlace de edición no válido' };
      if (!['logo_url', 'photo_url'].includes(field)) return { ok: false, status: 400, error: 'Campo de imagen no válido' };
      (field === 'logo_url' ? setLogo : setPhoto).run(url, new Date().toISOString(), id);
      return { ok: true, data: publicCard(byId.get(id), baseUrl) };
    },
    remove(id, token) {
      if (!authorized(id, token)) return { ok: false, status: 401, error: 'Enlace de edición no válido' };
      remove.run(id);
      return { ok: true };
    },
    export(id, token) {
      const row = authorized(id, token);
      if (!row) return { ok: false, status: 401, error: 'Enlace de edición no válido' };
      return { ok: true, data: ownerCard(row, baseUrl) };
    },
    recordView(id, { qr = false } = {}) {
      setImmediate(() => {
        try { incrementView.run(qr ? 1 : 0, id); } catch (error) { console.error('recordView', error); }
      });
    },
    recordClick(id, channel) {
      if (!CLICK_CHANNELS.has(channel)) return false;
      if (!byId.get(id)) return false;
      try { insertClick.run(id, channel, new Date().toISOString()); } catch (error) { console.error('recordClick', error); return false; }
      return true;
    },
    stats(id, token) {
      const row = authorized(id, token);
      if (!row || !row.published) return { ok: false, status: 401, error: 'Enlace de estadísticas no válido' };
      const base = statsById.get(id);
      const clicks = Object.fromEntries(clicksById.all(id).map((item) => [item.channel, item.n]));
      return { ok: true, data: { views: base.views, qr_scans: base.qr_scans, created_at: base.created_at, template: base.template_id, is_premium: Boolean(base.is_premium), name: base.name, clicks } };
    },
  };
}

module.exports = { createCardsService, publicCard, tokenHash, newEditToken, tokenMatches, CLICK_CHANNELS };
