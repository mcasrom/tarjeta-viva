const DAILY_EMAIL_LIMIT = Number(process.env.DAILY_EMAIL_LIMIT || 200);
let emailBudgetDay = '';
let emailBudgetCount = 0;

function emailBudget() {
  const day = new Date().toISOString().slice(0, 10);
  if (emailBudgetDay !== day) { emailBudgetDay = day; emailBudgetCount = 0; }
  if (emailBudgetCount >= DAILY_EMAIL_LIMIT) return false;
  emailBudgetCount += 1;
  return true;
}

function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.RECOVERY_FROM);
}

async function sendRecoveryEmail(email, link) {
  if (!emailConfigured()) return false;
  if (!emailBudget()) throw new Error('Límite diario de correos alcanzado');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      'User-Agent': 'tarjeta-viva/0.1',
    },
    body: JSON.stringify({
      from: process.env.RECOVERY_FROM,
      to: [email],
      subject: 'Recupera el acceso a tu Tarjeta Viva',
      text: `Has solicitado recuperar el acceso a Tarjeta Viva.\n\nAbre este enlace (caduca en 30 minutos y solo se puede usar una vez):\n${link}\n\nSi no lo has solicitado, ignora este correo. Tu tarjeta sigue funcionando.`,
      html: `<p>Has solicitado recuperar el acceso a <strong>Tarjeta Viva</strong>.</p><p><a href="${link}">Abrir enlace de recuperación</a></p><p>Caduca en 30 minutos y solo se puede usar una vez.</p><p>Si no lo has solicitado, ignora este correo. Tu tarjeta sigue funcionando.</p>`,
    }),
  });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Resend ${response.status}: ${body.slice(0, 200)}`);
  }
  console.info('recovery email accepted by provider');
  return true;
}

async function sendCardListEmail(email, link) {
  if (!emailConfigured()) return false;
  if (!emailBudget()) throw new Error('Límite diario de correos alcanzado');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      'User-Agent': 'tarjeta-viva/0.1',
    },
    body: JSON.stringify({
      from: process.env.RECOVERY_FROM,
      to: [email],
      subject: 'Tus tarjetas y VuelveQR',
      text: `Has solicitado ver las Tarjetas Vivas y los VuelveQR asociados a este email.\n\nAbre este enlace (caduca en 30 minutos y solo se puede usar una vez):\n${link}\n\nSi no lo has solicitado, ignora este correo. Tus tarjetas y VuelveQR siguen funcionando.`,
      html: `<p>Has solicitado ver las <strong>Tarjetas Vivas y los VuelveQR</strong> asociados a este email.</p><p><a href="${link}">Ver mis tarjetas y QR</a></p><p>Caduca en 30 minutos y solo se puede usar una vez.</p><p>Si no lo has solicitado, ignora este correo. Tus tarjetas y VuelveQR siguen funcionando.</p>`,
    }),
  });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Resend ${response.status}: ${body.slice(0, 200)}`);
  }
  console.info('card list email accepted by provider');
  return true;
}

async function sendSpecialListEmail(email, items) {
  if (!emailConfigured()) return false;
  if (!emailBudget()) throw new Error('Límite diario de correos alcanzado');
  const list = items.map((item) => `· ${item.title}\n  ${item.manage_url}\n  ${item.public_url}`).join('\n\n');
  const html = items.map((item) => `<p><strong>${escapeHtml(item.title)}</strong><br><a href="${item.manage_url}">Gestionar felicitación</a><br><a href="${item.public_url}">Ver felicitación</a></p>`).join('');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'User-Agent': 'tarjeta-viva/0.6' },
    body: JSON.stringify({
      from: process.env.VUELVEQR_FROM || process.env.RECOVERY_FROM,
      to: [email],
      subject: 'Tus felicitaciones de Tarjeta Viva',
      text: `Has solicitado recuperar la gestión de tus felicitaciones.\n\n${list}\n\nNo compartas estos enlaces: permiten editar o retirar una felicitación. Si no lo has solicitado, ignora este correo.`,
      html: `<p>Has solicitado recuperar la gestión de tus <strong>felicitaciones</strong>.</p>${html}<p>No compartas estos enlaces: permiten editar o retirar una felicitación. Si no lo has solicitado, ignora este correo.</p>`,
    }),
  });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Resend ${response.status}: ${body.slice(0, 200)}`);
  }
  console.info('special list email accepted by provider');
  return true;
}

async function sendSpecialCreatedEmail(email, item) {
  if (!emailConfigured()) return false;
  if (!emailBudget()) throw new Error('Límite diario de correos alcanzado');
  const title = escapeHtml(item.title || 'Tarjeta Especial');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'User-Agent': 'tarjeta-viva/0.11' },
    body: JSON.stringify({
      from: process.env.VUELVEQR_FROM || process.env.RECOVERY_FROM,
      to: [email],
      subject: 'Tu Tarjeta Viva Especial ya está publicada',
      text: `Tu Tarjeta Viva Especial "${item.title}" ya está publicada.\n\nPágina pública: ${item.public_url}\nGestionar o retirar: ${item.manage_url}\nQR: ${item.qr_url}\nTarjeta gráfica: ${item.card_url}\n\nGuarda este correo: el enlace de gestión permite editar o retirar la tarjeta. No lo compartas.`,
      html: `<p>Tu <strong>Tarjeta Viva Especial</strong> «${title}» ya está publicada.</p><p><a href="${item.manage_url}">Gestionar o retirar</a> · <a href="${item.public_url}">Ver tarjeta</a> · <a href="${item.qr_url}">Descargar QR</a> · <a href="${item.card_url}">Descargar tarjeta</a></p><p>Guarda este correo: el enlace de gestión permite editar o retirar la tarjeta. No lo compartas.</p>`,
    }),
  });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Resend ${response.status}: ${body.slice(0, 200)}`);
  }
  console.info('special created email accepted by provider');
  return true;
}

function escapeHtml(value) {
  return String(value || '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

async function sendVuelveQRActivation(email, link, label) {
  if (!emailConfigured()) return false;
  if (!emailBudget()) throw new Error('Límite diario de correos alcanzado');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      'User-Agent': 'tarjeta-viva/0.1',
    },
    body: JSON.stringify({
      from: process.env.VUELVEQR_FROM || process.env.RECOVERY_FROM,
      to: [email],
      subject: 'Activa tu identificador VuelveQR',
      text: `Has creado un identificador VuelveQR para "${label}".\n\nActívalo con este enlace (caduca cuando lo uses):\n${link}\n\nSi no lo has solicitado, ignora este correo.`,
      html: `<p>Has creado un identificador <strong>VuelveQR</strong> para «${escapeHtml(label)}».</p><p><a href="${link}">Activar mi VuelveQR</a></p><p>Si no lo has solicitado, ignora este correo.</p>`,
    }),
  });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Resend ${response.status}: ${body.slice(0, 200)}`);
  }
  console.info('vuelveqr activation email accepted by provider');
  return true;
}

function subjectSafe(value) {
  return String(value || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
}

async function sendVuelveQRMessage(email, label, message, finderName, finderContact, photo = null) {
  if (!emailConfigured()) return false;
  if (!emailBudget()) throw new Error('Límite diario de correos alcanzado');
  const contactLine = finderContact
    ? 'Si quieres contactar con quien avisa, usa el nombre o contacto indicado arriba. No respondas a este correo.'
    : 'No respondas a este correo. No se ha compartido ningún contacto con quien encontró el objeto.';
  const text = `Alguien ha encontrado un objeto con tu identificador VuelveQR: "${label}".\n\nMensaje:\n${message}\n\nNombre de quien avisa: ${finderName || 'No indicado'}\nContacto: ${finderContact || 'No indicado'}${photo ? '\nFoto: adjunta a este correo' : ''}\n\n${contactLine}\nNo se ha compartido tu dirección con quien encontró el objeto.`;
  const html = `<p>Alguien ha encontrado un objeto con tu identificador <strong>VuelveQR</strong>: «${escapeHtml(label)}».</p><p><strong>Mensaje:</strong><br>${escapeHtml(message).replaceAll('\n', '<br>')}</p><p><strong>Nombre de quien avisa:</strong> ${escapeHtml(finderName || 'No indicado')}<br><strong>Contacto:</strong> ${escapeHtml(finderContact || 'No indicado')}</p>${photo ? '<p><strong>Foto del hallazgo:</strong> adjunta a este correo.</p>' : ''}<p>${contactLine}</p><p>No se ha compartido tu dirección con quien encontró el objeto.</p>`;
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      'User-Agent': 'tarjeta-viva/0.1',
    },
    body: JSON.stringify({
      from: process.env.VUELVEQR_FROM || process.env.RECOVERY_FROM,
      to: [email],
      subject: `Aviso VuelveQR: ${subjectSafe(label)}`,
      text,
      html,
      ...(photo ? { attachments: [{ filename: photo.name || 'foto-vuelveqr.jpg', content: photo.data }] } : {}),
    }),
  });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Resend ${response.status}: ${body.slice(0, 200)}`);
  }
  console.info('vuelveqr message email accepted by provider');
  return true;
}


async function sendVuelveQRManageEmail(email, items) {
  if (!emailConfigured()) return false;
  if (!emailBudget()) throw new Error('Límite diario de correos alcanzado');
  const list = items.map((item) => `· ${item.label}${item.active ? '' : ' (desactivado)'}\n  ${item.edit_url}`).join('\n\n');
  const html = items.map((item) => `<p><strong>${escapeHtml(item.label)}</strong>${item.active ? '' : ' (desactivado)'}<br><a href="${item.edit_url}">Gestionar VuelveQR</a></p>`).join('');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      'User-Agent': 'tarjeta-viva/0.1',
    },
    body: JSON.stringify({
      from: process.env.VUELVEQR_FROM || process.env.RECOVERY_FROM,
      to: [email],
      subject: 'Tus enlaces de gestión de VuelveQR',
      text: `Has solicitado los enlaces para gestionar tus VuelveQR.\n\n${list}\n\nNo compartas estos enlaces: permiten editar o desactivar el identificador.`,
      html: `<p>Has solicitado los enlaces para gestionar tus <strong>VuelveQR</strong>.</p>${html}<p>No compartas estos enlaces: permiten editar o desactivar el identificador.</p>`,
    }),
  });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Resend ${response.status}: ${body.slice(0, 200)}`);
  }
  console.info('vuelveqr manage email accepted by provider');
  return true;
}

module.exports = { emailConfigured, sendRecoveryEmail, sendCardListEmail, sendSpecialListEmail, sendSpecialCreatedEmail, sendVuelveQRActivation, sendVuelveQRMessage, sendVuelveQRManageEmail };
