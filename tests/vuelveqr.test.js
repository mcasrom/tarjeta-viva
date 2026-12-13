const test = require('node:test');
const assert = require('node:assert/strict');
const { openDb } = require('../src/db');
const { createVuelveQRService } = require('../src/services/vuelveqr');

function service() {
  const db = openDb(':memory:');
  return { db, svc: createVuelveQRService(db, 'https://tarjetas.example.test') };
}

test('VuelveQR: crear, activar, avisar y desactivar', () => {
  const { svc } = service();
  const created = svc.create({ label: 'Maleta negra', kind: 'Maleta', owner_email: 'owner@example.com', note: 'Maleta Australia' });
  assert.equal(created.ok, true);
  assert.ok(created.token);
  assert.equal(created.data.active, false);
  assert.equal(svc.public(created.data.id).ok, false);
  const activated = svc.activate(created.token);
  assert.equal(activated.ok, true);
  const publicItem = svc.public(created.data.id);
  assert.equal(publicItem.ok, true);
  assert.equal(publicItem.data.owner_email, undefined);
  assert.equal(publicItem.data.label, 'Maleta negra');
  assert.equal(publicItem.data.note, undefined);
  assert.equal(svc.owner(created.data.id, created.token).data.note, 'Maleta Australia');
  const message = svc.addMessage(created.data.id, { message: 'La he encontrado en la estación.', finder_name: 'Ana', finder_contact: 'ana@example.com' });
  assert.equal(message.ok, true);
  assert.equal(message.owner_email, 'owner@example.com');
  const owner = svc.owner(created.data.id, created.token);
  assert.equal(owner.ok, true);
  assert.equal(owner.data.messages.length, 1);
  assert.equal(owner.data.messages[0].finder_name, 'Ana');
  assert.equal(svc.update(created.data.id, created.token, { label: 'Maleta negra', kind: 'Maleta', owner_name: '', active: false }).ok, true);
  assert.equal(svc.public(created.data.id).ok, false);
  assert.equal(svc.remove(created.data.id, created.token).ok, true);
  assert.equal(svc.public(created.data.id).ok, false);
});

test('VuelveQR: token incorrecto no da acceso', () => {
  const { svc } = service();
  const created = svc.create({ label: 'Llaves', kind: 'Llaves', owner_email: 'owner@example.com' });
  assert.equal(svc.owner(created.data.id, 'mal').ok, false);
  assert.equal(svc.activate('mal').ok, false);
});


test('VuelveQR: lista de espera Plus sin cobro', () => {
  const { svc } = service();
  const result = svc.addWaitlist({ email: 'plus@example.com', interest: 'both', source: 'test' });
  assert.equal(result.ok, true);
  const duplicate = svc.addWaitlist({ email: 'PLUS@example.com', interest: 'plus', source: 'test' });
  assert.equal(duplicate.ok, true);
  const bad = svc.addWaitlist({ email: 'no-email', interest: 'plus' });
  assert.equal(bad.ok, false);
});

test('VuelveQR: renovar QR invalida etiquetas antiguas y conserva avisos', () => {
  const { svc } = service();
  const created = svc.create({ label: 'Maleta vieja', kind: 'Maleta', owner_email: 'owner@example.com' });
  svc.activate(created.token);
  svc.addMessage(created.data.id, { message: 'La he encontrado en la estación.' });
  const oldId = created.data.id;
  const rotated = svc.rotate(oldId, created.token);
  assert.equal(rotated.ok, true);
  assert.notEqual(rotated.data.id, oldId);
  assert.equal(svc.public(oldId).ok, false);
  assert.equal(svc.public(rotated.data.id).ok, true);
  assert.equal(svc.owner(rotated.data.id, created.token).data.messages.length, 1);
  assert.equal(svc.owner(oldId, created.token).ok, false);
});

test('VuelveQR: recuperar enlaces rota los tokens de gestión', () => {
  const { svc } = service();
  const created = svc.create({ label: 'Mochila', kind: 'Mochila', owner_email: 'owner@example.com' });
  svc.activate(created.token);
  const result = svc.requestManage('OWNER@example.com');
  assert.equal(result.ok, true);
  assert.equal(result.items.length, 1);
  const newToken = result.items[0].edit_url.split('#')[1];
  assert.notEqual(newToken, created.token);
  assert.equal(svc.owner(created.data.id, created.token).ok, false);
  assert.equal(svc.owner(created.data.id, newToken).ok, true);
});
