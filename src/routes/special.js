const express = require('express');
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const sharp = require('sharp');
const { createSpecialService } = require('../services/special');
const { generateQrPng } = require('../services/qr');
const { specialCardPng } = require('../services/specialCard');

const createLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 12, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Demasiadas felicitaciones; prueba más tarde.' } });
const writeLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 60, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Demasiadas operaciones; prueba más tarde.' } });
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });
const token = (req) => req.get('x-edit-token') || '';

function specialRouter() {
  const router = express.Router();
  const service = (req) => createSpecialService(req.app.locals.db, req.app.locals.baseUrl);

  router.get('/templates', (req, res) => {
    const svc = service(req);
    return res.json({ data: { templates: svc.templates, modalities: svc.modalities } });
  });

  router.post('/', createLimiter, (req, res, next) => {
    upload.single('image')(req, res, async (uploadError) => {
      if (uploadError) return res.status(400).json({ error: 'La imagen supera 5 MB o no es válida' });
      if (String(req.body?._hp || '').trim()) return res.status(202).json({ ok: true });
      const consent = req.body?.consent === true || req.body?.consent === 'true' || req.body?.consent === 'on';
      if (!consent) return res.status(400).json({ error: 'Falta el consentimiento para publicar la felicitación' });
      let links = [];
      try { links = JSON.parse(String(req.body?.links || '[]')); } catch { return res.status(400).json({ error: 'Enlaces no válidos' }); }
      let image = null;
      try {
        if (req.file) {
          const meta = await sharp(req.file.buffer, { failOn: 'error', limitInputPixels: 40_000_000 }).metadata();
          if (!meta.width || !meta.height || Math.max(meta.width, meta.height) < 200) return res.status(400).json({ error: 'La imagen es demasiado pequeña' });
          const output = await sharp(req.file.buffer, { failOn: 'error', limitInputPixels: 40_000_000 })
            .rotate()
            .resize({ width: 1400, height: 1400, fit: 'inside', withoutEnlargement: true })
            .webp({ quality: 82 })
            .toBuffer({ resolveWithObject: true });
          if (output.data.length > 1_500_000) return res.status(413).json({ error: 'La imagen procesada es demasiado grande' });
          image = { data: output.data.toString('base64'), mime: 'image/webp', bytes: output.info.size };
        }
      } catch (error) {
        console.error('special image', error.message);
        return res.status(400).json({ error: 'La imagen no es válida' });
      }
      try {
        const result = service(req).create({
          modality: req.body?.modality,
          template: req.body?.template,
          title: req.body?.title,
          message: req.body?.message,
          video_url: req.body?.video_url || '',
          links,
          negocio_url: req.body?.negocio_url || '',
        }, image);
        if (!result.ok) return res.status(result.status || 400).json({ error: result.error });
        return res.status(201).json({ data: result.data });
      } catch (error) {
        console.error('special create', error.message);
        return next(error);
      }
    });
  });

  router.patch('/:id', writeLimiter, (req, res, next) => {
    upload.single('image')(req, res, async (uploadError) => {
      if (uploadError) return res.status(400).json({ error: 'La imagen supera 5 MB o no es válida' });
      const consent = req.body?.consent === true || req.body?.consent === 'true' || req.body?.consent === 'on';
      if (!consent) return res.status(400).json({ error: 'Falta el consentimiento para publicar la felicitación' });
      let links = [];
      try { links = JSON.parse(String(req.body?.links || '[]')); } catch { return res.status(400).json({ error: 'Enlaces no válidos' }); }
      let image = null;
      try {
        if (req.file) {
          const meta = await sharp(req.file.buffer, { failOn: 'error', limitInputPixels: 40_000_000 }).metadata();
          if (!meta.width || !meta.height || Math.max(meta.width, meta.height) < 200) return res.status(400).json({ error: 'La imagen es demasiado pequeña' });
          const output = await sharp(req.file.buffer, { failOn: 'error', limitInputPixels: 40_000_000 })
            .rotate().resize({ width: 1400, height: 1400, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
          if (output.data.length > 1_500_000) return res.status(413).json({ error: 'La imagen procesada es demasiado grande' });
          image = { data: output.data.toString('base64'), mime: 'image/webp', bytes: output.info.size };
        }
      } catch (error) {
        console.error('special image update', error.message);
        return res.status(400).json({ error: 'La imagen no es válida' });
      }
      try {
        const result = service(req).update(req.params.id, token(req), {
          modality: req.body?.modality, template: req.body?.template, title: req.body?.title, message: req.body?.message,
          video_url: req.body?.video_url || '', links, negocio_url: req.body?.negocio_url || '',
        }, image);
        if (!result.ok) return res.status(result.status || 400).json({ error: result.error });
        return res.json({ data: result.data });
      } catch (error) { return next(error); }
    });
  });

  router.get('/:id', (req, res) => {
    const result = service(req).get(req.params.id);
    if (!result.ok) return res.status(result.status || 404).json({ error: result.error });
    return res.json({ data: result.data });
  });

  router.get('/:id/image', (req, res) => {
    const image = service(req).image(req.params.id);
    if (!image) return res.status(404).end();
    res.set('Content-Type', image.mime).set('Cache-Control', 'public, max-age=3600');
    return res.send(Buffer.from(image.data, 'base64'));
  });

  router.get('/:id/qr.png', async (req, res, next) => {
    try {
      const result = service(req).get(req.params.id);
      if (!result.ok) return res.status(result.status || 404).json({ error: result.error });
      res.set('Content-Type', 'image/png').set('Cache-Control', 'public, max-age=3600');
      return res.send(await generateQrPng(`${req.app.locals.baseUrl}/felicitacion/${result.data.id}`));
    } catch (error) { return next(error); }
  });

  router.get('/:id/card.png', async (req, res, next) => {
    try {
      const row = service(req).raw(req.params.id);
      if (!row) return res.status(404).json({ error: 'Felicitación no encontrada' });
      const png = await specialCardPng(row, req.app.locals.baseUrl);
      res.set('Content-Type', 'image/png').set('Content-Disposition', `attachment; filename="felicitacion-${row.id}.png"`).set('Cache-Control', 'public, max-age=3600');
      return res.send(png);
    } catch (error) { return next(error); }
  });

  router.get('/:id/manage', writeLimiter, (req, res) => {
    const result = service(req).owner(req.params.id, token(req));
    if (!result.ok) return res.status(result.status || 401).json({ error: result.error });
    return res.json({ data: result.data });
  });

  router.delete('/:id', writeLimiter, (req, res) => {
    const result = service(req).remove(req.params.id, token(req));
    if (!result.ok) return res.status(result.status || 401).json({ error: result.error });
    return res.status(204).end();
  });

  return router;
}

module.exports = { specialRouter };
