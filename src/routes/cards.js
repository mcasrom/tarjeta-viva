const express = require('express');
const rateLimit = require('express-rate-limit');
const { createCardsService } = require('../services/cards');
const { generateQrPng } = require('../services/qr');
const { renderOgSvg } = require('../services/og');

const createLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Demasiadas tarjetas desde esta IP; prueba más tarde.' },
});

function cardsRouter() {
  const router = express.Router();

  router.post('/', createLimiter, (req, res) => {
    const service = createCardsService(req.app.locals.db, req.app.locals.baseUrl);
    const result = service.create(req.body || {});
    if (!result.ok) return res.status(400).json({ error: result.error });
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
    const stats = service.stats(req.params.id);
    if (!stats) return res.status(404).json({ error: 'Tarjeta no encontrada' });
    return res.json({ data: stats });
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

  router.get('/:id/qr.png', async (req, res, next) => {
    try {
      const service = createCardsService(req.app.locals.db, req.app.locals.baseUrl);
      const card = service.get(req.params.id);
      if (!card) return res.status(404).json({ error: 'Tarjeta no encontrada' });
      const png = await generateQrPng(card.public_url);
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
