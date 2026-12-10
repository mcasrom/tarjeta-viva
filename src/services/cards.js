const { nanoid } = require('nanoid');
const { normalizeCard } = require('../lib/validate');

function publicCard(row, baseUrl) {
  return {
    id: row.id,
    name: row.name,
    company: row.company,
    role: row.role,
    phone: row.phone,
    email: row.email,
    website: row.website,
    socials: JSON.parse(row.socials || '{}'),
    template: row.template_id,
    is_premium: Boolean(row.is_premium),
    public_url: `${baseUrl}/tarjeta/${row.id}`,
    qr_url: `${baseUrl}/api/cards/${row.id}/qr.png`,
    published: Boolean(row.published),
    created_at: row.created_at,
  };
}

function createCardsService(db, baseUrl) {
  const insert = db.prepare(`
    INSERT INTO cards (id, name, company, role, phone, email, website, socials, template_id, public_url, is_premium, published, created_at, updated_at)
    VALUES (@id, @name, @company, @role, @phone, @email, @website, @socials, @template_id, @public_url, @is_premium, 1, @created_at, @updated_at)
  `);
  const byId = db.prepare('SELECT * FROM cards WHERE id = ? AND published = 1');
  const templateById = db.prepare('SELECT id, is_premium FROM templates WHERE id = ? AND active = 1');
  const incrementView = db.prepare('UPDATE cards SET views = views + 1 WHERE id = ? AND published = 1');
  const statsById = db.prepare('SELECT views, created_at, template_id, is_premium, name FROM cards WHERE id = ? AND published = 1');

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
      insert.run({
        id,
        name: data.name,
        company: data.company,
        role: data.role,
        phone: data.phone,
        email: data.email,
        website: data.website,
        socials: JSON.stringify(data.socials),
        template_id: data.template,
        public_url: `${baseUrl}/tarjeta/${id}`,
        is_premium: template.is_premium ? 1 : 0,
        created_at: now,
        updated_at: now,
      });
      return { ok: true, data: publicCard(byId.get(id), baseUrl) };
    },
    get(id) {
      const row = byId.get(id);
      return row ? publicCard(row, baseUrl) : null;
    },
    recordView(id) {
      setImmediate(() => {
        try { incrementView.run(id); } catch (error) { console.error('recordView', error); }
      });
    },
    stats(id) {
      const row = statsById.get(id);
      return row ? { views: row.views, created_at: row.created_at, template: row.template_id, is_premium: Boolean(row.is_premium), name: row.name } : null;
    },
  };
}

module.exports = { createCardsService, publicCard };
