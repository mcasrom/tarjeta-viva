const express = require('express');
const rateLimit = require('express-rate-limit');
const { createCardsService } = require('../services/cards');
const { buildVcard } = require('../services/vcard');
const { upload, saveImage, deleteLocalUpload } = require('../services/uploads');
const { createCheckout } = require('../services/billing');
const { emailConfigured, sendRecoveryEmail, sendCardListEmail } = require('../services/email');
const { generateQrPng, generateQrSvg } = require('../services/qr');
const { renderOgSvg } = require('../services/og');
const { consume, emailKey } = require('../services/usage');
const { notifyTelegram } = require('../services/telegram');

const createLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Demasiadas tarjetas desde esta IP; prueba más tarde.' },
});

const writeLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Demasiadas operaciones; prueba más tarde.' },
});

const recoveryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Demasiadas solicitudes de recuperación; prueba más tarde.' },
});

function editToken(req) {
  return req.get('x-edit-token') || '';
}

function cardsRouter() {
  const router = express.Router();

  router.post('/', createLimiter, (req, res) => {
    if (!consume(req.app.locals.db, 'cards', Number(process.env.DAILY_CARDS_LIMIT || 1000))) return res.status(429).json({ error: 'Cupo diario de tarjetas alcanzado; prueba mañana.' });
    const service = createCardsService(req.app.locals.db, req.app.locals.baseUrl);
    const result = service.create(req.body || {});
    if (!result.ok) return res.status(400).json({ error: result.error });
    notifyTelegram(`🪪 Tarjeta Viva · nueva tarjeta\n${result.data?.id || '-'} · ${result.data?.name || '-'}`).catch(() => {});
    return res.status(201).json({ data: result.data });
  });

  router.get('/:id', (req, res) => {
    const service = createCardsService(req.app.locals.db, req.app.locals.baseUrl);
    const card = service.get(req.params.id);
    if (!card) return res.status(404).json({ error: 'Tarjeta no encontrada' });
    if (req.query.count !== '0') service.recordView(card.id);
    return res.json({ data: card });
  });

  router.get('/:id/stats', (req, res) => {
    const service = createCardsService(req.app.locals.db, req.app.locals.baseUrl);
    const result = service.stats(req.params.id, editToken(req));
    if (!result.ok) return res.status(result.status || 404).json({ error: result.error });
    return res.json({ data: result.data });
  });

  router.patch('/:id', writeLimiter, (req, res) => {
    const service = createCardsService(req.app.locals.db, req.app.locals.baseUrl);
    const result = service.update(req.params.id, editToken(req), req.body || {});
    if (!result.ok) return res.status(result.status || 400).json({ error: result.error });
    return res.json({ data: result.data });
  });

  router.delete('/:id', writeLimiter, (req, res) => {
    const service = createCardsService(req.app.locals.db, req.app.locals.baseUrl);
    const card = service.get(req.params.id);
    const result = service.remove(req.params.id, editToken(req));
    if (!result.ok) return res.status(result.status || 400).json({ error: result.error });
    if (card) {
      deleteLocalUpload(card.logo_url, req.app.locals.baseUrl);
      deleteLocalUpload(card.photo_url, req.app.locals.baseUrl);
    }
    return res.status(204).end();
  });

  router.get('/:id/export', (req, res) => {
    const service = createCardsService(req.app.locals.db, req.app.locals.baseUrl);
    const result = service.export(req.params.id, editToken(req));
    if (!result.ok) return res.status(result.status || 404).json({ error: result.error });
    res.set('Content-Disposition', `attachment; filename="tarjeta-viva-${req.params.id}.json"`);
    return res.json({ data: result.data });
  });

  router.post('/:id/image', writeLimiter, (req, res, next) => upload.single('image')(req, res, (uploadError) => {
    if (uploadError) return res.status(400).json({ error: uploadError.message || 'No se pudo subir la imagen' });
    try {
      const service = createCardsService(req.app.locals.db, req.app.locals.baseUrl);
      const owner = service.export(req.params.id, editToken(req));
      if (!owner.ok) return res.status(owner.status || 401).json({ error: owner.error });
      if (!req.file) return res.status(400).json({ error: 'Adjunta una imagen PNG, JPG o WebP' });
      const kind = req.body?.kind === 'logo' ? 'logo_url' : 'photo_url';
      const previous = owner.data[kind];
      const name = saveImage(req.file.buffer, req.params.id, kind === 'logo_url' ? 'logo' : 'photo');
      const url = `${req.app.locals.baseUrl}/uploads/${name}`;
      const result = service.setImage(req.params.id, editToken(req), kind, url);
      if (!result.ok) return res.status(result.status || 400).json({ error: result.error });
      deleteLocalUpload(previous, req.app.locals.baseUrl);
      return res.json({ data: { url, kind } });
    } catch (error) {
      if (error.message && /imagen|archivo|formato/i.test(error.message)) return res.status(400).json({ error: error.message });
      return next(error);
    }
  }));

  router.post('/mine/request', recoveryLimiter, async (req, res) => {
    const listEmail = String(req.body?.email || '').trim().toLowerCase();
    if (listEmail && !consume(req.app.locals.db, emailKey('card_list', listEmail), 5)) return res.status(202).json({ ok: true, message: 'Si el email existe, recibirás un enlace con tus tarjetas.' });
    if (!emailConfigured()) return res.status(503).json({ error: 'La recuperación por email no está configurada' });
    const service = createCardsService(req.app.locals.db, req.app.locals.baseUrl);
    const result = service.requestList(req.body?.email);
    if (!result.ok) return res.status(result.status || 400).json({ error: result.error });
    if (result.token) {
      notifyTelegram(`🪪 Tarjeta Viva · solicitud de listado por email\n${result.email || 'email'}`).catch(() => {});
      try {
        await sendCardListEmail(result.email, `${req.app.locals.baseUrl}/mis-tarjetas/confirmar#${result.token}`);
      } catch (error) {
        console.error('card list email', error.message);
      }
    }
    return res.status(202).json({ ok: true, message: 'Si el email existe, recibirás un enlace con tus tarjetas.' });
  });

  router.post('/mine/confirm', recoveryLimiter, (req, res) => {
    const service = createCardsService(req.app.locals.db, req.app.locals.baseUrl);
    const result = service.confirmList(String(req.body?.token || ''));
    if (!result.ok) return res.status(result.status || 401).json({ error: result.error });
    return res.json({ data: { cards: result.cards, vuelveqr: result.vuelveqr || [], manage_token: result.manage_token || '' } });
  });

  router.post('/recover/request', recoveryLimiter, async (req, res) => {
    const recoveryEmail = String(req.body?.email || '').trim().toLowerCase();
    if (recoveryEmail && !consume(req.app.locals.db, emailKey('card_recovery', recoveryEmail), 5)) return res.status(202).json({ ok: true, message: 'Si existe una tarjeta con ese email, recibirás un enlace de recuperación.' });
    if (!emailConfigured()) return res.status(503).json({ error: 'La recuperación por email no está configurada' });
    const service = createCardsService(req.app.locals.db, req.app.locals.baseUrl);
    const result = service.requestRecovery(req.body?.email);
    if (!result.ok) return res.status(result.status || 400).json({ error: result.error });
    if (result.token) {
      notifyTelegram(`🪪 Tarjeta Viva · solicitud de recuperación\n${result.email || 'email'}`).catch(() => {});
      try {
        await sendRecoveryEmail(result.email, `${req.app.locals.baseUrl}/recuperar/confirmar#${result.token}`);
      } catch (error) {
        console.error('recovery email', error.message);
      }
    }
    return res.status(202).json({ ok: true, message: 'Si el email existe, recibirás un enlace de recuperación.' });
  });

  router.post('/recover/confirm', recoveryLimiter, (req, res) => {
    const service = createCardsService(req.app.locals.db, req.app.locals.baseUrl);
    const result = service.confirmRecovery(String(req.body?.token || ''));
    if (!result.ok) return res.status(result.status || 401).json({ error: result.error });
    return res.json({ data: { cards: result.cards } });
  });

  router.post('/:id/recover', writeLimiter, (req, res) => {
    const service = createCardsService(req.app.locals.db, req.app.locals.baseUrl);
    const result = service.recover(req.params.id, String(req.body?.code || ''));
    if (!result.ok) return res.status(result.status || 401).json({ error: result.error });
    return res.json({ data: result.data });
  });

  router.get('/:id/vcf', (req, res) => {
    const service = createCardsService(req.app.locals.db, req.app.locals.baseUrl);
    const card = service.get(req.params.id);
    if (!card) return res.status(404).json({ error: 'Tarjeta no encontrada' });
    res.set('Content-Type', 'text/vcard; charset=utf-8');
    res.set('Content-Disposition', `attachment; filename="tarjeta-viva-${req.params.id}.vcf"`);
    res.set('Cache-Control', 'public, max-age=300');
    return res.send(buildVcard(card));
  });

  router.post('/:id/click', writeLimiter, (req, res) => {
    const service = createCardsService(req.app.locals.db, req.app.locals.baseUrl);
    const channel = String(req.body?.channel || '');
    if (!service.recordClick(req.params.id, channel)) return res.status(204).end();
    return res.status(204).end();
  });

  router.post('/:id/checkout', writeLimiter, async (req, res, next) => {
    try {
      const service = createCardsService(req.app.locals.db, req.app.locals.baseUrl);
      const card = service.get(req.params.id);
      if (!card) return res.status(404).json({ error: 'Tarjeta no encontrada' });
      const owner = service.export(req.params.id, editToken(req));
      if (!owner.ok) return res.status(owner.status || 401).json({ error: owner.error });
      if (card.is_premium) return res.status(409).json({ error: 'La tarjeta ya es Pro' });
      const session = await createCheckout(card, req.app.locals.baseUrl);
      if (!session) return res.status(503).json({ error: 'El pago todavía no está configurado' });
      return res.json({ data: { url: session.url } });
    } catch (error) { return next(error); }
  });

  router.get('/:id/og.svg', (req, res) => {
    const service = createCardsService(req.app.locals.db, req.app.locals.baseUrl);
    const card = service.get(req.params.id);
    if (!card) return res.status(404).json({ error: 'Tarjeta no encontrada' });
    const template = req.app.locals.db.prepare('SELECT background, text_color, accent FROM templates WHERE id = ?').get(card.template);
    res.set('Content-Type', 'image/svg+xml; charset=utf-8');
    res.set('Cache-Control', 'public, max-age=3600');
    return res.send(renderOgSvg(card, template));
  });

  router.get('/:id/qr.svg', async (req, res, next) => {
    try {
      const service = createCardsService(req.app.locals.db, req.app.locals.baseUrl);
      const card = service.get(req.params.id);
      if (!card) return res.status(404).json({ error: 'Tarjeta no encontrada' });
      const svg = await generateQrSvg(`${card.public_url}?src=qr`);
      res.set('Content-Type', 'image/svg+xml; charset=utf-8');
      res.set('Cache-Control', 'public, max-age=3600');
      return res.send(svg);
    } catch (error) {
      return next(error);
    }
  });

  router.get('/:id/qr.png', async (req, res, next) => {
    try {
      const service = createCardsService(req.app.locals.db, req.app.locals.baseUrl);
      const card = service.get(req.params.id);
      if (!card) return res.status(404).json({ error: 'Tarjeta no encontrada' });
      const png = await generateQrPng(`${card.public_url}?src=qr`);
      res.set('Content-Type', 'image/png');
      res.set('Cache-Control', 'public, max-age=3600');
      return res.send(png);
    } catch (error) {
      return next(error);
    }
  });

  return router;
}

module.exports = { cardsRouter };
