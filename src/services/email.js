function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.RECOVERY_FROM);
}

async function sendRecoveryEmail(email, link) {
  if (!emailConfigured()) return false;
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
      subject: 'Tus Tarjetas Vivas',
      text: `Has solicitado ver las Tarjetas Vivas asociadas a este email.\n\nAbre este enlace (caduca en 30 minutos y solo se puede usar una vez):\n${link}\n\nSi no lo has solicitado, ignora este correo. Tus tarjetas siguen funcionando.`,
      html: `<p>Has solicitado ver las <strong>Tarjetas Vivas</strong> asociadas a este email.</p><p><a href="${link}">Ver mis tarjetas</a></p><p>Caduca en 30 minutos y solo se puede usar una vez.</p><p>Si no lo has solicitado, ignora este correo. Tus tarjetas siguen funcionando.</p>`,
    }),
  });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Resend ${response.status}: ${body.slice(0, 200)}`);
  }
  console.info('card list email accepted by provider');
  return true;
}

module.exports = { emailConfigured, sendRecoveryEmail, sendCardListEmail };
