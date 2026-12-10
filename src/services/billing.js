const crypto = require('node:crypto');

function billingConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_PRO);
}

async function stripeRequest(path, params) {
  const body = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') body.append(key, String(value));
  }
  const response = await fetch(`https://api.stripe.com/v1${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error?.message || 'No se pudo iniciar el pago');
  return payload;
}

async function createCheckout(card, baseUrl) {
  if (!billingConfigured()) return null;
  return stripeRequest('/checkout/sessions', {
    mode: 'subscription',
    'line_items[0][price]': process.env.STRIPE_PRICE_PRO,
    'line_items[0][quantity]': 1,
    customer_email: card.email || undefined,
    client_reference_id: card.id,
    'metadata[card_id]': card.id,
    'subscription_data[metadata][card_id]': card.id,
    success_url: `${baseUrl}/exito/${card.id}?paid=1`,
    cancel_url: `${baseUrl}/exito/${card.id}?canceled=1`,
    allow_promotion_codes: 'true',
  });
}

function verifySignature(payload, signature) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const parts = Object.fromEntries(signature.split(',').map((part) => part.split('=')));
  if (!parts.t || !parts.v1) return false;
  const expected = crypto.createHmac('sha256', secret).update(`${parts.t}.${payload}`).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(parts.v1);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function applyPro(db, cardId, session) {
  const now = new Date();
  const until = new Date(now);
  until.setFullYear(until.getFullYear() + 1);
  const result = db.prepare(`
    UPDATE cards SET is_premium = 1, plan = 'pro', template_id = 'pro',
      premium_until = @until, stripe_customer_id = @customer,
      stripe_subscription_id = @subscription, updated_at = @now
    WHERE id = @id AND published = 1
  `).run({
    id: cardId,
    until: until.toISOString(),
    customer: session.customer || null,
    subscription: session.subscription || null,
    now: now.toISOString(),
  });
  if (!result.changes) throw new Error('Tarjeta no encontrada para activar Pro');
}

function applyFree(db, subscriptionId) {
  if (!subscriptionId) return;
  db.prepare(`
    UPDATE cards SET is_premium = 0, plan = 'free', template_id = 'minimal',
      premium_until = NULL, stripe_subscription_id = NULL, updated_at = ?
    WHERE stripe_subscription_id = ?
  `).run(new Date().toISOString(), subscriptionId);
}

module.exports = { billingConfigured, createCheckout, verifySignature, applyPro, applyFree };
