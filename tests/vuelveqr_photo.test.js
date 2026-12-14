const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const sharp = require('sharp');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { createVuelveQRService } = require('../src/services/vuelveqr');

test('VuelveQR: aviso con foto privada, validada y reencodeada', async () => {
  const db = openDb(':memory:');
  const app = createApp({ db, baseUrl: 'https://tarjetas.example.test' });
  const service = createVuelveQRService(db, 'https://tarjetas.example.test');
  const created = service.create({ label: 'Maleta', kind: 'Maleta', owner_email: 'owner@example.com', consent: true });
  service.activate(created.token);
  const input = await sharp({ create: { width: 800, height: 600, channels: 3, background: '#c96f4a' } }).jpeg().toBuffer();

  const response = await request(app)
    .post(`/api/vuelveqr/${created.data.id}/message`)
    .field('message', 'He encontrado la maleta en la cinta 3.')
    .field('consent', 'true')
    .attach('photo', input, 'maleta.jpg');

  assert.equal(response.status, 202, JSON.stringify(response.body));
  const owner = service.owner(created.data.id, created.token);
  const photo = owner.data.messages[0].photo;
  assert.ok(photo);
  assert.match(photo.data, /^data:image\/jpeg;base64,/);
  assert.equal(photo.mime, 'image/jpeg');
  assert.ok(photo.bytes > 0);
  db.close();
});
