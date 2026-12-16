const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const sharp = require('sharp');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');

test('Tarjetas Especiales: crear con consentimiento, QR, tarjeta PNG y retirar', async () => {
  const db = openDb(':memory:');
  const app = createApp({ db, baseUrl: 'https://tarjetas.example.test' });
  const image = await sharp({ create: { width: 600, height: 400, channels: 3, background: '#8a2f2f' } }).png().toBuffer();
  const created = await request(app).post('/api/especial')
    .field('modality', 'institutional')
    .field('template', 'christmas')
    .field('title', 'Feliz Navidad')
    .field('message', 'Gracias por acompañarnos este año. Os deseamos una Navidad tranquila.')
    .field('consent', 'true')
    .field('links', JSON.stringify([{ label: 'Web', url: 'https://example.org' }]))
    .attach('image', image, 'felicitacion.png');
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const data = created.body.data;
  assert.match(data.public_url, /\/felicitacion\//);
  assert.match(data.manage_url, /#/);
  const publicData = await request(app).get(`/api/especial/${data.id}`);
  assert.equal(publicData.status, 200);
  assert.equal(publicData.body.data.title, 'Feliz Navidad');
  const page = await request(app).get(`/felicitacion/${data.id}`);
  assert.equal(page.status, 200);
  assert.match(page.text, /Tarjeta Viva Especiales/);
  assert.match(page.text, /og:image:width" content="1080"/);
  const resized = await request(app).get(`/api/especial/${data.id}/image?w=320`);
  assert.equal(resized.status, 200);
  assert.equal(resized.headers['content-type'], 'image/webp');
  const qr = await request(app).get(`/api/especial/${data.id}/qr.png`);
  assert.equal(qr.status, 200);
  assert.equal(qr.headers['content-type'], 'image/png');
  const card = await request(app).get(`/api/especial/${data.id}/card.png`);
  assert.equal(card.status, 200);
  assert.equal(card.headers['content-type'], 'image/png');
  const token = data.manage_url.split('#')[1];
  const removed = await request(app).delete(`/api/especial/${data.id}`).set('X-Edit-Token', token);
  assert.equal(removed.status, 204);
  const gone = await request(app).get(`/api/especial/${data.id}`);
  assert.equal(gone.status, 404);
  db.close();
});

test('Tarjetas Especiales: no publica sin consentimiento', async () => {
  const db = openDb(':memory:');
  const app = createApp({ db, baseUrl: 'https://tarjetas.example.test' });
  const response = await request(app).post('/api/especial')
    .field('modality', 'personal').field('template', 'christmas')
    .field('title', 'Feliz Navidad').field('message', 'Un mensaje de prueba sin consentimiento.')
    .field('consent', 'false');
  assert.equal(response.status, 400);
  db.close();
});

test('Tarjetas Especiales: plantilla Recuerdo / Viaje', async () => {
  const db = openDb(':memory:');
  const app = createApp({ db, baseUrl: 'https://tarjetas.example.test' });
  const created = await request(app).post('/api/especial')
    .field('modality', 'personal').field('template', 'memory')
    .field('title', 'Nuestro viaje').field('message', 'Un recuerdo de los días que compartimos.')
    .field('links', JSON.stringify([{ label: 'Mapa', url: 'https://www.openstreetmap.org/?mlat=40.4&mlon=-3.7#map=15/40.4/-3.7' }]))
    .field('consent', 'true');
  assert.equal(created.status, 201, JSON.stringify(created.body));
  assert.equal(created.body.data.template_name, 'Recuerdo / Viaje');
  assert.equal(created.body.data.links[0].label, 'Mapa');
  const token = created.body.data.manage_url.split('#')[1];
  const removed = await request(app).delete(`/api/especial/${created.body.data.id}`).set('X-Edit-Token', token);
  assert.equal(removed.status, 204);
  db.close();
});

test('Tarjetas Especiales: máximo 6 fotos en el álbum', async () => {
  const db = openDb(':memory:');
  const app = createApp({ db, baseUrl: 'https://tarjetas.example.test' });
  const image = await sharp({ create: { width: 240, height: 240, channels: 3, background: '#8a2f2f' } }).png().toBuffer();
  const req = request(app).post('/api/especial')
    .field('modality', 'personal').field('template', 'memory')
    .field('title', 'Nuestro viaje').field('message', 'Un recuerdo de prueba para el álbum.')
    .field('consent', 'true');
  for (let i = 0; i < 7; i += 1) req.attach('album', image, `foto-${i}.png`);
  const response = await req;
  assert.equal(response.status, 400);
  assert.match(response.body.error, /Máximo 6 fotos/);
  db.close();
});

test('Tarjetas Especiales: editar sin modality conserva la modalidad', async () => {
  const db = openDb(':memory:');
  const app = createApp({ db, baseUrl: 'https://tarjetas.example.test' });
  const created = await request(app).post('/api/especial')
    .field('modality', 'personal').field('template', 'memory')
    .field('title', 'Nuestro viaje').field('message', 'Un recuerdo de prueba para editar.')
    .field('consent', 'true');
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const data = created.body.data;
  const token = data.manage_url.split('#')[1];
  const updated = await request(app).patch(`/api/especial/${data.id}`)
    .set('X-Edit-Token', token)
    .field('template', 'memory').field('title', 'Nuestro viaje editado')
    .field('message', 'Mensaje actualizado de prueba para la tarjeta.')
    .field('consent', 'true');
  assert.equal(updated.status, 200, JSON.stringify(updated.body));
  assert.equal(updated.body.data.modality, 'personal');
  assert.equal(updated.body.data.title, 'Nuestro viaje editado');
  const removed = await request(app).delete(`/api/especial/${data.id}`).set('X-Edit-Token', token);
  assert.equal(removed.status, 204);
  db.close();
});

test('Tarjetas Especiales: PDF opcional, descarga y borrado con la tarjeta', async () => {
  const db = openDb(':memory:');
  const app = createApp({ db, baseUrl: 'https://tarjetas.example.test' });
  const pdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n');
  const created = await request(app).post('/api/especial')
    .field('modality', 'institutional').field('template', 'thanks')
    .field('title', 'Gracias').field('message', 'Gracias por vuestro apoyo durante este año.')
    .field('consent', 'true')
    .attach('attachment', pdf, 'memoria-fundacion.pdf');
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const data = created.body.data;
  assert.equal(data.attachment.filename, 'memoria-fundacion.pdf');
  assert.equal(data.attachment.mime, 'application/pdf');
  assert.equal(data.attachment.size, pdf.length);
  assert.match(data.attachment.url, /\/attachment$/);
  const download = await request(app).get(`/api/especial/${data.id}/attachment`);
  assert.equal(download.status, 200);
  assert.equal(download.headers['content-type'], 'application/pdf');
  assert.match(download.headers['content-disposition'], /^attachment;/);
  assert.equal(download.headers['cache-control'], 'no-store');
  assert.equal(Number(download.headers['content-length']), pdf.length);
  assert.equal(Buffer.compare(download.body, pdf), 0);
  const token = data.manage_url.split('#')[1];
  const removed = await request(app).delete(`/api/especial/${data.id}`).set('X-Edit-Token', token);
  assert.equal(removed.status, 204);
  const gone = await request(app).get(`/api/especial/${data.id}/attachment`);
  assert.equal(gone.status, 404);
  db.close();
});

test('Tarjetas Especiales: rechaza documentos que no son PDF o superan 2 MB', async () => {
  const db = openDb(':memory:');
  const app = createApp({ db, baseUrl: 'https://tarjetas.example.test' });
  const make = () => request(app).post('/api/especial')
    .field('modality', 'personal').field('template', 'thanks')
    .field('title', 'Gracias').field('message', 'Un mensaje de prueba para validar el documento.')
    .field('consent', 'true');
  const fake = await make().attach('attachment', Buffer.from('no es un pdf'), 'falso.pdf');
  assert.equal(fake.status, 400);
  assert.match(fake.body.error, /PDF/);
  const big = Buffer.alloc(2 * 1024 * 1024 + 1, 0x20); big.write('%PDF-', 0, 'ascii');
  const oversized = await make().attach('attachment', big, 'grande.pdf');
  assert.equal(oversized.status, 413);
  assert.match(oversized.body.error, /2 MB/);
  db.close();
});

test('Tarjetas Especiales: el PDF no se sirve si la tarjeta deja de estar publicada', async () => {
  const db = openDb(':memory:');
  const app = createApp({ db, baseUrl: 'https://tarjetas.example.test' });
  const pdf = Buffer.from('%PDF-1.4\n%%EOF\n');
  const created = await request(app).post('/api/especial')
    .field('modality', 'institutional').field('template', 'thanks')
    .field('title', 'Gracias').field('message', 'Un mensaje de prueba para ocultar la tarjeta.')
    .field('consent', 'true').attach('attachment', pdf, 'memoria.pdf');
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const id = created.body.data.id;
  db.prepare('UPDATE special_cards SET published = 0 WHERE id = ?').run(id);
  const hidden = await request(app).get(`/api/especial/${id}/attachment`);
  assert.equal(hidden.status, 404);
  const card = await request(app).get(`/api/especial/${id}`);
  assert.equal(card.status, 404);
  db.close();
});

test('Tarjetas Especiales: un token inválido no consume la cuota de PDF', async () => {
  const db = openDb(':memory:');
  const app = createApp({ db, baseUrl: 'https://tarjetas.example.test' });
  const created = await request(app).post('/api/especial')
    .field('modality', 'personal').field('template', 'thanks')
    .field('title', 'Gracias').field('message', 'Un mensaje de prueba para la cuota del documento.')
    .field('consent', 'true');
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const id = created.body.data.id;
  const pdf = Buffer.from('%PDF-1.4\n%%EOF\n');
  const response = await request(app).patch(`/api/especial/${id}`)
    .set('X-Edit-Token', 'token-invalido')
    .field('template', 'thanks').field('title', 'Gracias').field('message', 'Un mensaje de prueba para la cuota del documento.')
    .field('consent', 'true').attach('attachment', pdf, 'logros.pdf');
  assert.equal(response.status, 401);
  const used = db.prepare("SELECT used FROM daily_usage WHERE key = 'special_pdf_mb'").get();
  assert.equal(used, undefined);
  db.close();
});

test('Tarjetas Especiales: añadir, sustituir y quitar el PDF al editar', async () => {
  const db = openDb(':memory:');
  const app = createApp({ db, baseUrl: 'https://tarjetas.example.test' });
  const created = await request(app).post('/api/especial')
    .field('modality', 'personal').field('template', 'thanks')
    .field('title', 'Gracias').field('message', 'Un mensaje de prueba para editar el documento.')
    .field('consent', 'true');
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const data = created.body.data;
  const token = data.manage_url.split('#')[1];
  const pdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n');
  const added = await request(app).patch(`/api/especial/${data.id}`)
    .set('X-Edit-Token', token)
    .field('template', 'thanks').field('title', 'Gracias').field('message', 'Un mensaje de prueba para editar el documento.')
    .field('consent', 'true')
    .attach('attachment', pdf, 'logros.pdf');
  assert.equal(added.status, 200, JSON.stringify(added.body));
  assert.equal(added.body.data.attachment.filename, 'logros.pdf');
  const removed = await request(app).patch(`/api/especial/${data.id}`)
    .set('X-Edit-Token', token)
    .field('template', 'thanks').field('title', 'Gracias').field('message', 'Un mensaje de prueba para editar el documento.')
    .field('consent', 'true').field('remove_attachment', 'true');
  assert.equal(removed.status, 200, JSON.stringify(removed.body));
  assert.equal(removed.body.data.attachment, null);
  const gone = await request(app).get(`/api/especial/${data.id}/attachment`);
  assert.equal(gone.status, 404);
  db.close();
});
