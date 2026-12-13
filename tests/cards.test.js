const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createApp } = require('../src/app');
const { openDb } = require('../src/db');

function app() {
  const db = openDb(':memory:');
  return { db, app: createApp({ db, baseUrl: 'https://tarjetas.example.test' }) };
}

test('health responde', async () => {
  const { app: a } = app();
  const r = await request(a).get('/health');
  assert.equal(r.status, 200);
  assert.equal(r.body.ok, true);
});

test('plantillas básicas disponibles', async () => {
  const { app: a } = app();
  const r = await request(a).get('/api/templates');
  assert.equal(r.status, 200);
  assert.equal(r.body.data.length, 4);
});

test('crea una tarjeta, la devuelve y genera QR PNG', async () => {
  const { app: a } = app();
  const created = await request(a).post('/api/cards').send({
    name: 'Ana Prueba', email: 'ana@example.com', company: 'Estudio', template: 'minimal', website: 'example.com',
  });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const card = created.body.data;
  assert.match(card.id, /^[A-Za-z0-9_-]{10}$/);
  assert.equal(card.public_url, `https://tarjetas.example.test/tarjeta/${card.id}`);
  assert.equal(card.qr_url, `https://tarjetas.example.test/api/cards/${card.id}/qr.png`);
  assert.equal(card.website, 'https://example.com/');

  const fetched = await request(a).get(`/api/cards/${card.id}`);
  assert.equal(fetched.status, 200);
  assert.equal(fetched.body.data.name, 'Ana Prueba');

  const qr = await request(a).get(`/api/cards/${card.id}/qr.png`);
  assert.equal(qr.status, 200);
  assert.equal(qr.headers['content-type'], 'image/png');
  assert.ok(qr.body.length > 1000);

  const qrSvg = await request(a).get(`/api/cards/${card.id}/qr.svg`);
  assert.equal(qrSvg.status, 200);
  assert.match(qrSvg.headers['content-type'], /image\/svg\+xml/);
  assert.match(qrSvg.text ?? qrSvg.body.toString('utf8'), /<svg/);
});

test('rechaza plantilla desconocida y falta de contacto', async () => {
  const { app: a } = app();
  const badTemplate = await request(a).post('/api/cards').send({ name: 'Sin plantilla', email: 'a@b.c', template: 'nope' });
  assert.equal(badTemplate.status, 400);
  const noContact = await request(a).post('/api/cards').send({ name: 'Sin contacto' });
  assert.equal(noContact.status, 400);
});

test('404 para tarjeta inexistente', async () => {
  const { app: a } = app();
  const r = await request(a).get('/api/cards/xxxxxxxxxx');
  assert.equal(r.status, 404);
});

test('metrics y health exponen estado de la base y memoria', async () => {
  const { app: a } = app();
  const health = await request(a).get('/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.db, 'ok');
  const metrics = await request(a).get('/metrics');
  assert.equal(metrics.status, 200);
  assert.equal(metrics.body.ok, true);
  assert.equal(metrics.body.db, 'ok');
  assert.equal(metrics.body.cards, 0);
  assert.equal(typeof metrics.body.memory_mb.rss, 'number');
});

test('la vista pública inyecta OG y sirve la imagen OG', async () => {
  const { app: a } = app();
  const created = await request(a).post('/api/cards').send({ name: 'Ana Prueba', company: 'Estudio Norte', email: 'ana@example.com', template: 'editorial' });
  assert.equal(created.status, 201);
  const id = created.body.data.id;
  const page = await request(a).get(`/tarjeta/${id}`);
  assert.equal(page.status, 200);
  assert.equal((page.text.match(/property="og:title"/g) || []).length, 1);
  assert.match(page.text, /<meta name="robots" content="noindex,follow">/);
  assert.match(page.text, /<meta property="og:title" content="Ana Prueba · Tarjeta Viva">/);
  assert.match(page.text, /<meta property="og:description" content="Estudio Norte">/);
  assert.match(page.text, /og:image" content="https:\/\/tarjetas\.example\.test\/api\/cards\/[^/]+\/og\.svg"/);
  const og = await request(a).get(`/api/cards/${id}/og.svg`);
  assert.equal(og.status, 200);
  assert.match(og.headers['content-type'], /image\/svg\+xml/);
  const ogText = og.text ?? og.body.toString('utf8');
  assert.match(ogText, /Ana Prueba/);
  assert.match(ogText, /Estudio Norte/);
});


test('cuenta visitas sin bloquear y devuelve stats', async () => {
  const { app: a } = app();
  const created = await request(a).post('/api/cards').send({ name: 'Vistas', email: 'v@example.com' });
  const id = created.body.data.id;
  const token = new URL(created.body.data.edit_url).hash.slice(1);
  await request(a).get(`/api/cards/${id}`);
  await new Promise((resolve) => setTimeout(resolve, 20));
  const stats = await request(a).get(`/api/cards/${id}/stats`).set('X-Edit-Token', token);
  assert.equal(stats.status, 200);
  assert.equal(stats.body.data.views, 1);
  await request(a).get(`/api/cards/${id}?count=0`);
  await new Promise((resolve) => setTimeout(resolve, 20));
  const stats2 = await request(a).get(`/api/cards/${id}/stats`).set('X-Edit-Token', token);
  assert.equal(stats2.body.data.views, 1);
});

test('la plantilla Pro exige el flag premium y se guarda', async () => {
  const { app: a } = app();
  const blocked = await request(a).post('/api/cards').send({ name: 'Pro', email: 'pro@example.com', template: 'pro' });
  assert.equal(blocked.status, 400);
  const created = await request(a).post('/api/cards').send({ name: 'Pro', email: 'pro@example.com', template: 'pro', premium: true });
  assert.equal(created.status, 201);
  assert.equal(created.body.data.is_premium, true);
});

test('edición privada, vCard, clics agregados y borrado', async () => {
  const { app: a } = app();
  const created = await request(a).post('/api/cards').send({
    name: 'Editora', email: 'editora@example.com', phone: '+34 600 111 222', website: 'example.com',
  });
  assert.equal(created.status, 201);
  const card = created.body.data;
  const token = new URL(card.edit_url).hash.slice(1);
  assert.ok(token.length > 20);

  const unauthStats = await request(a).get(`/api/cards/${card.id}/stats`);
  assert.equal(unauthStats.status, 401);

  const patched = await request(a)
    .patch(`/api/cards/${card.id}`)
    .set('X-Edit-Token', token)
    .send({ name: 'Editora Actualizada', email: 'nueva@example.com', phone: '+34 600 333 444', website: 'example.org' });
  assert.equal(patched.status, 200, JSON.stringify(patched.body));
  assert.equal(patched.body.data.name, 'Editora Actualizada');

  const badPatch = await request(a).patch(`/api/cards/${card.id}`).set('X-Edit-Token', 'mal').send({ name: 'No', email: 'x@y.z' });
  assert.equal(badPatch.status, 401);

  const vcf = await request(a).get(`/api/cards/${card.id}/vcf`);
  assert.equal(vcf.status, 200);
  assert.match(vcf.headers['content-type'], /text\/vcard/);
  assert.match(vcf.text, /BEGIN:VCARD/);
  assert.match(vcf.text, /Editora Actualizada/);

  await request(a).post(`/api/cards/${card.id}/click`).send({ channel: 'whatsapp' });
  await request(a).post(`/api/cards/${card.id}/click`).send({ channel: 'whatsapp' });
  await request(a).post(`/api/cards/${card.id}/click`).send({ channel: 'inventado' });
  const stats = await request(a).get(`/api/cards/${card.id}/stats`).set('X-Edit-Token', token);
  assert.equal(stats.status, 200);
  assert.equal(stats.body.data.clicks.whatsapp, 2);
  assert.equal(stats.body.data.clicks.inventado, undefined);

  const exported = await request(a).get(`/api/cards/${card.id}/export`).set('X-Edit-Token', token);
  assert.equal(exported.status, 200);
  assert.equal(exported.body.data.name, 'Editora Actualizada');

  const removed = await request(a).delete(`/api/cards/${card.id}`).set('X-Edit-Token', token);
  assert.equal(removed.status, 204);
  const gone = await request(a).get(`/api/cards/${card.id}`);
  assert.equal(gone.status, 404);
});

test('el pago queda desactivado si no hay claves de Stripe', async () => {
  const { app: a } = app();
  const created = await request(a).post('/api/cards').send({ name: 'Pago', email: 'pago@example.com' });
  const token = new URL(created.body.data.edit_url).hash.slice(1);
  const config = await request(a).get('/api/config');
  assert.equal(config.status, 200);
  assert.equal(config.body.data.billing, false);
  const checkout = await request(a).post(`/api/cards/${created.body.data.id}/checkout`).set('X-Edit-Token', token);
  assert.equal(checkout.status, 503);
});

test('normaliza usuarios sociales y teléfono internacional', async () => {
  const { app: a } = app();
  const created = await request(a).post('/api/cards').send({
    name: 'Normaliza', email: 'norm@example.com', phone: '687397899',
    socials: { x: 'vijeintel2026', linkedin: 'ana-martin' },
  });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  assert.equal(created.body.data.phone, '+34687397899');
  assert.equal(created.body.data.socials.x, 'https://x.com/vijeintel2026');
  assert.equal(created.body.data.socials.linkedin, 'https://www.linkedin.com/in/ana-martin');
});

test('guarda y publica campos profesionales', async () => {
  const { app: a } = app();
  const created = await request(a).post('/api/cards').send({
    name: 'Profesional', email: 'pro@example.com', specialty: 'Electricidad',
    description: 'Instalaciones y mantenimiento.', location: 'Murcia', hours: 'L–V · 8–18 h',
    services: 'Cuadros eléctricos\nMantenimiento', phone: '+34 600 222 333',
    logo_url: 'https://example.com/logo.png', photo_url: 'https://example.com/foto.jpg',
  });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const card = created.body.data;
  assert.equal(card.specialty, 'Electricidad');
  assert.equal(card.location, 'Murcia');
  assert.equal(card.services, 'Cuadros eléctricos\nMantenimiento');
  assert.equal(card.logo_url, 'https://example.com/logo.png');
  assert.equal(card.photo_url, 'https://example.com/foto.jpg');
  const publicPage = await request(a).get(`/api/cards/${card.id}?count=0`);
  assert.equal(publicPage.status, 200);
  assert.equal(publicPage.body.data.specialty, 'Electricidad');
  assert.match(publicPage.body.data.qr_svg_url, /qr\.svg$/);
});

test('sube logo con token y devuelve URL persistente', async () => {
  const { app: a } = app();
  const invalid = await request(a).post('/api/cards').send({ name: 'Imagen mala', email: 'bad@example.com' });
  const invalidToken = new URL(invalid.body.data.edit_url).hash.slice(1);
  const rejected = await request(a)
    .post(`/api/cards/${invalid.body.data.id}/image`)
    .set('X-Edit-Token', invalidToken)
    .field('kind', 'logo')
    .attach('image', Buffer.from('no soy una imagen'), { filename: 'x.png', contentType: 'image/png' });
  assert.equal(rejected.status, 400);
  const created = await request(a).post('/api/cards').send({ name: 'Imagen', email: 'img@example.com' });
  const card = created.body.data;
  const token = new URL(card.edit_url).hash.slice(1);
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
  const uploaded = await request(a)
    .post(`/api/cards/${card.id}/image`)
    .set('X-Edit-Token', token)
    .field('kind', 'logo')
    .attach('image', png, { filename: 'logo.png', contentType: 'image/png' });
  assert.equal(uploaded.status, 200, JSON.stringify(uploaded.body));
  assert.match(uploaded.body.data.url, /\/uploads\/.+\.png$/);
  const fetched = await request(a).get(`/api/cards/${card.id}?count=0`);
  assert.equal(fetched.body.data.logo_url, uploaded.body.data.url);
});

test('la tarjeta solo se indexa si el propietario lo activa y entra en el sitemap', async () => {
  const { app: a } = app();
  const created = await request(a).post('/api/cards').send({ name: 'Indexable', email: 'index@example.com' });
  const card = created.body.data;
  const token = new URL(card.edit_url).hash.slice(1);
  const before = await request(a).get(`/tarjeta/${card.id}`);
  assert.match(before.text, /name="robots" content="noindex,follow"/);
  await request(a).patch(`/api/cards/${card.id}`).set('X-Edit-Token', token).send({
    name: 'Indexable', email: 'index@example.com', indexable: true,
  });
  const after = await request(a).get(`/tarjeta/${card.id}`);
  assert.match(after.text, /name="robots" content="index,follow"/);
  const sitemap = await request(a).get('/sitemap.xml');
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.text, new RegExp(card.id));
});

test('el código de recuperación rota el enlace privado', async () => {
  const { app: a } = app();
  const created = await request(a).post('/api/cards').send({ name: 'Recuperable', email: 'rec@example.com' });
  const card = created.body.data;
  const oldToken = new URL(card.edit_url).hash.slice(1);
  assert.ok(card.recovery_code);
  const recovered = await request(a).post(`/api/cards/${card.id}/recover`).send({ code: card.recovery_code });
  assert.equal(recovered.status, 200, JSON.stringify(recovered.body));
  const newToken = new URL(recovered.body.data.edit_url).hash.slice(1);
  assert.notEqual(newToken, oldToken);
  assert.ok(recovered.body.data.recovery_code);
  const oldPatch = await request(a).patch(`/api/cards/${card.id}`).set('X-Edit-Token', oldToken).send({ name: 'Viejo', email: 'old@example.com' });
  assert.equal(oldPatch.status, 401);
  const newPatch = await request(a).patch(`/api/cards/${card.id}`).set('X-Edit-Token', newToken).send({ name: 'Nuevo', email: 'new@example.com' });
  assert.equal(newPatch.status, 200);
  const bad = await request(a).post(`/api/cards/${card.id}/recover`).send({ code: 'no' });
  assert.equal(bad.status, 401);
});

test('cuenta escaneos QR separados de visitas directas', async () => {
  const { app: a } = app();
  const created = await request(a).post('/api/cards').send({ name: 'QR Stats', email: 'qr@example.com' });
  const card = created.body.data;
  const token = new URL(card.edit_url).hash.slice(1);
  await request(a).get(`/tarjeta/${card.id}?src=qr`);
  await new Promise((resolve) => setTimeout(resolve, 20));
  const stats = await request(a).get(`/api/cards/${card.id}/stats`).set('X-Edit-Token', token);
  assert.equal(stats.status, 200);
  assert.equal(stats.body.data.views, 1);
  assert.equal(stats.body.data.qr_scans, 1);
});

test('la recuperación por email rota todas las tarjetas de la cuenta', async () => {
  const { db, app: a } = app();
  const created = await request(a).post('/api/cards').send({ name: 'Email Recovery', email: 'owner@example.com' });
  const card = created.body.data;
  const oldToken = new URL(card.edit_url).hash.slice(1);
  const service = require('../src/services/cards').createCardsService(db, 'https://tarjetas.example.test');
  const requestRecovery = service.requestRecovery('owner@example.com');
  assert.equal(requestRecovery.ok, true);
  const confirmed = service.confirmRecovery(requestRecovery.token);
  assert.equal(confirmed.ok, true);
  assert.equal(confirmed.cards.length, 1);
  const newToken = new URL(confirmed.cards[0].edit_url).hash.slice(1);
  assert.notEqual(newToken, oldToken);
  const oldPatch = await request(a).patch(`/api/cards/${card.id}`).set('X-Edit-Token', oldToken).send({ name: 'Old', email: 'owner@example.com' });
  assert.equal(oldPatch.status, 401);
  const newPatch = await request(a).patch(`/api/cards/${card.id}`).set('X-Edit-Token', newToken).send({ name: 'New', email: 'owner@example.com' });
  assert.equal(newPatch.status, 200);
});

test('la nota privada no se publica y aparece en la lista', async () => {
  const { db, app: a } = app();
  const created = await request(a).post('/api/cards').send({ name: 'Nota Privada', email: 'nota@example.com', note: 'QR para mi esposa' });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const card = created.body.data;
  const token = new URL(card.edit_url).hash.slice(1);
  const publicGet = await request(a).get(`/api/cards/${card.id}`);
  assert.equal(publicGet.status, 200);
  assert.equal(publicGet.body.data.note, undefined);
  const exported = await request(a).get(`/api/cards/${card.id}/export`).set('X-Edit-Token', token);
  assert.equal(exported.status, 200);
  assert.equal(exported.body.data.note, 'QR para mi esposa');
  const service = require('../src/services/cards').createCardsService(db, 'https://tarjetas.example.test');
  const listRequest = service.requestList('nota@example.com');
  const confirmed = service.confirmList(listRequest.token);
  assert.equal(confirmed.cards[0].note, 'QR para mi esposa');
});

test('lista las tarjetas por email sin rotar el acceso', async () => {
  const { db, app: a } = app();
  const one = await request(a).post('/api/cards').send({ name: 'Lista Uno', email: 'lista@example.com' });
  const two = await request(a).post('/api/cards').send({ name: 'Lista Dos', email: 'lista@example.com' });
  const token = new URL(one.body.data.edit_url).hash.slice(1);
  const service = require('../src/services/cards').createCardsService(db, 'https://tarjetas.example.test');
  const listRequest = service.requestList('lista@example.com');
  assert.equal(listRequest.ok, true);
  assert.ok(listRequest.token);
  const confirmed = service.confirmList(listRequest.token);
  assert.equal(confirmed.ok, true);
  assert.equal(confirmed.cards.length, 2);
  assert.equal(confirmed.cards[0].name, 'Lista Dos');
  assert.ok(confirmed.cards[0].qr_url.includes(two.body.data.id));
  const stillWorks = await request(a).patch(`/api/cards/${one.body.data.id}`).set('X-Edit-Token', token).send({ name: 'Lista Uno editada', email: 'lista@example.com' });
  assert.equal(stillWorks.status, 200);
});

test('no genera recuperación para un email sin tarjetas', () => {
  const { db } = app();
  const service = require('../src/services/cards').createCardsService(db, 'https://tarjetas.example.test');
  const result = service.requestRecovery('nadie@example.com');
  assert.equal(result.ok, true);
  assert.equal(result.token, null);
});

test('crea evento, genera QR y respeta edición privada y caducidad', async () => {
  const { app: a } = app();
  const created = await request(a).post('/api/events').send({
    name: 'Seminario de prueba',
    description: 'Una prueba',
    location: 'Murcia',
    organizer: 'Tarjeta Viva',
    starts_at: '2027-01-10T09:00:00.000Z',
    ends_at: '2027-01-10T12:00:00.000Z',
    accept_terms: true,
  });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const event = created.body.data;
  assert.equal(event.status, 'upcoming');
  const token = new URL(event.edit_url).hash.slice(1);
  const noTerms = await request(a).post('/api/events').send({ name: 'Sin términos', starts_at: '2027-01-10T09:00:00.000Z', ends_at: '2027-01-10T10:00:00.000Z' });
  assert.equal(noTerms.status, 400);
  const fetched = await request(a).get(`/api/events/${event.id}?count=0`);
  assert.equal(fetched.status, 200);
  assert.equal(fetched.body.data.name, 'Seminario de prueba');
  const qr = await request(a).get(`/api/events/${event.id}/qr.svg`);
  assert.equal(qr.status, 200);
  assert.match(qr.headers['content-type'], /image\/svg\+xml/);
  const stats = await request(a).get(`/api/events/${event.id}/stats`).set('X-Edit-Token', token);
  assert.equal(stats.status, 200);
  const updated = await request(a).patch(`/api/events/${event.id}`).set('X-Edit-Token', token).send({
    name: 'Seminario editado', starts_at: '2027-01-10T09:00:00.000Z', ends_at: '2027-01-10T13:00:00.000Z',
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.name, 'Seminario editado');
  const bad = await request(a).patch(`/api/events/${event.id}`).set('X-Edit-Token', 'mal').send({ name: 'No', starts_at: '2027-01-10T09:00:00.000Z', ends_at: '2027-01-10T10:00:00.000Z' });
  assert.equal(bad.status, 401);
});

test('panel Mis tarjetas: nota, estado y borrado con sesión', async () => {
  const { db, app: a } = app();
  const base = 'https://tarjetas.example.test';
  const cardsService = require('../src/services/cards').createCardsService(db, base);
  const card = cardsService.create({ name: 'Panel Tarjeta', email: 'panel@example.com', note: 'nota inicial' });
  assert.equal(card.ok, true);
  const { createVuelveQRService } = require('../src/services/vuelveqr');
  const vqService = createVuelveQRService(db, base);
  const vq = vqService.create({ label: 'Panel Maleta', kind: 'Maleta', owner_email: 'panel@example.com', note: 'nota VQ' });
  vqService.activate(vq.token);
  const listRequest = cardsService.requestList('panel@example.com');
  const confirmed = cardsService.confirmList(listRequest.token);
  assert.ok(confirmed.manage_token);
  const token = confirmed.manage_token;

  const mine = await request(a).get('/api/mine').set('X-Manage-Token', token);
  assert.equal(mine.status, 200);
  assert.equal(mine.body.data.cards.length, 1);
  assert.equal(mine.body.data.vuelveqr.length, 1);
  assert.equal(mine.body.data.vuelveqr[0].active, true);

  const note = await request(a).patch('/api/mine/note').set('X-Manage-Token', token).send({ type: 'card', id: card.data.id, note: 'nota cambiada' });
  assert.equal(note.status, 200);
  assert.equal((await request(a).get(`/api/cards/${card.data.id}`)).body.data.note, undefined);

  const inactive = await request(a).patch('/api/mine/active').set('X-Manage-Token', token).send({ id: vq.data.id, active: false });
  assert.equal(inactive.status, 200);
  assert.equal(vqService.public(vq.data.id).ok, false);

  const removed = await request(a).post('/api/mine/delete').set('X-Manage-Token', token).send({ cards: [card.data.id], vuelveqr: [vq.data.id] });
  assert.equal(removed.status, 200);
  assert.equal(removed.body.data.cards, 1);
  assert.equal(removed.body.data.vuelveqr, 1);
  assert.equal((await request(a).get(`/api/cards/${card.data.id}`)).status, 404);
  assert.equal(vqService.public(vq.data.id).ok, false);
});
