const express = require('express');
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const sharp = require('sharp');
const path = require('node:path');
const { createSpecialService } = require('../services/special');
const { generateQrPng } = require('../services/qr');
const { specialCardPng } = require('../services/specialCard');
const { emailConfigured, sendSpecialListEmail, sendSpecialCreatedEmail } = require('../services/email');
const { consume, emailKey } = require('../services/usage');
const { notifyTelegram } = require('../services/telegram');

const createLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 12, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Demasiadas tarjetas; prueba más tarde.' } });
const writeLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 60, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Demasiadas operaciones; prueba más tarde.' } });
const recoveryLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Demasiadas solicitudes; prueba más tarde.' } });
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 8 } });
const uploadFields = upload.fields([{ name: 'image', maxCount: 1 }, { name: 'album', maxCount: 6 }, { name: 'attachment', maxCount: 1 }]);
const token = (req) => req.get('x-edit-token') || '';
const MAX_ATTACHMENT_BYTES = 2 * 1024 * 1024;

function uploadErrorMessage(error) {
  if (!error) return '';
  if (error.code === 'LIMIT_FILE_SIZE') return 'Cada imagen supera 5 MB o el PDF supera 2 MB';
  if (error.code === 'LIMIT_FILE_COUNT') return 'Máximo 6 fotos en el álbum, una imagen principal y un PDF';
  if (error.code === 'LIMIT_UNEXPECTED_FILE') {
    if (error.field === 'album') return 'Máximo 6 fotos en el álbum';
    if (error.field === 'attachment') return 'Solo se admite un documento PDF';
    return 'Campo de archivo no válido';
  }
  return 'Las imágenes o el documento no son válidos';
}

function processAttachment(file) {
  if (!file) return null;
  if (!file.buffer?.length) { const error = new Error('El PDF está vacío'); error.status = 400; throw error; }
  if (file.buffer.length > MAX_ATTACHMENT_BYTES) { const error = new Error('El PDF no puede superar 2 MB'); error.status = 413; throw error; }
  if (file.buffer.subarray(0, 5).toString('ascii') !== '%PDF-') { const error = new Error('El documento debe ser un PDF válido'); error.status = 400; throw error; }
  const clean = path.basename(String(file.originalname || 'documento.pdf')).replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 120) || 'documento.pdf';
  const filename = /\.pdf$/i.test(clean) ? clean : `${clean}.pdf`;
  return { filename, mime: 'application/pdf', size: file.buffer.length, data: file.buffer };
}

async function processImage(file, maxSize = 1400, quality = 82, maxBytes = 1_500_000) {
  const meta = await sharp(file.buffer, { failOn: 'error', limitInputPixels: 40_000_000 }).metadata();
  if (!meta.width || !meta.height || Math.max(meta.width, meta.height) < 200) {
    const error = new Error('La imagen es demasiado pequeña'); error.status = 400; throw error;
  }
  const output = await sharp(file.buffer, { failOn: 'error', limitInputPixels: 40_000_000 })
    .rotate().resize({ width: maxSize, height: maxSize, fit: 'inside', withoutEnlargement: true })
    .webp({ quality }).toBuffer({ resolveWithObject: true });
  if (output.data.length > maxBytes) {
    const error = new Error('La imagen procesada es demasiado grande'); error.status = 413; throw error;
  }
  return { data: output.data.toString('base64'), mime: 'image/webp', bytes: output.info.size };
}

async function serveImage(res, next, image, requestedWidth) {
  try {
    const width = Number(requestedWidth);
    if (Number.isFinite(width) && width >= 120 && width <= 1600) {
      const output = await sharp(Buffer.from(image.data, 'base64'))
        .resize({ width: Math.round(width), withoutEnlargement: true })
        .webp({ quality: 78 })
        .toBuffer();
      res.set('Content-Type', 'image/webp').set('Cache-Control', 'public, max-age=3600');
      return res.send(output);
    }
    res.set('Content-Type', image.mime).set('Cache-Control', 'public, max-age=3600');
    return res.send(Buffer.from(image.data, 'base64'));
  } catch (error) { return next(error); }
}

function payload(req, links) {
  return {
    modality: req.body?.modality, template: req.body?.template, title: req.body?.title, message: req.body?.message, signature: req.body?.signature || '',
    video_url: req.body?.video_url || '', links, negocio_url: req.body?.negocio_url || '', owner_email: req.body?.owner_email || '',
  };
}

function specialRouter() {
  const router = express.Router();
  const service = (req) => createSpecialService(req.app.locals.db, req.app.locals.baseUrl);

  router.get('/templates', (req, res) => {
    const svc = service(req);
    return res.json({ data: { templates: svc.templates, modalities: svc.modalities } });
  });

  router.post('/', createLimiter, (req, res, next) => {
    uploadFields(req, res, async (uploadError) => {
      if (uploadError) return res.status(400).json({ error: uploadErrorMessage(uploadError) });
      if (String(req.body?._hp || '').trim()) return res.status(202).json({ ok: true });
      const consent = req.body?.consent === true || req.body?.consent === 'true' || req.body?.consent === 'on';
      if (!consent) return res.status(400).json({ error: 'Falta el consentimiento para publicar la tarjeta' });
      let links = [];
      try { links = JSON.parse(String(req.body?.links || '[]')); } catch { return res.status(400).json({ error: 'Enlaces no válidos' }); }
      const svc = service(req);
      const check = svc.validateCreate(payload(req, links));
      if (!check.ok) return res.status(check.status || 400).json({ error: check.error });
      try {
        const image = req.files?.image?.[0] ? await processImage(req.files.image[0]) : null;
        const albumFiles = (req.files?.album || []).slice(0, 6);
        const album = [];
        for (const file of albumFiles) album.push(await processImage(file, 1200, 80, 1_200_000));
        const imageMb = Math.ceil(((image?.bytes || 0) + album.reduce((sum, item) => sum + (item.bytes || 0), 0)) / (1024 * 1024));
        if (imageMb && !consume(req.app.locals.db, 'special_image_mb', Number(process.env.DAILY_SPECIAL_IMAGE_MB || 500), imageMb)) return res.status(429).json({ error: 'Cupo diario de imágenes alcanzado; prueba mañana.' });
        const attachment = processAttachment(req.files?.attachment?.[0]);
        if (attachment) {
          const pdfMb = Math.max(1, Math.ceil(attachment.size / (1024 * 1024)));
          if (!consume(req.app.locals.db, 'special_pdf_mb', Number(process.env.DAILY_SPECIAL_PDF_MB || 100), pdfMb)) return res.status(429).json({ error: 'Cupo diario de documentos alcanzado; prueba mañana.' });
        }
        if (!consume(req.app.locals.db, 'special_cards', Number(process.env.DAILY_SPECIAL_LIMIT || 200))) return res.status(429).json({ error: 'Cupo diario de tarjetas alcanzado; prueba mañana.' });
        const result = svc.create(payload(req, links), image, album, attachment);
        if (!result.ok) return res.status(result.status || 400).json({ error: result.error });
        notifyTelegram(`🎉 Tarjeta Viva Especiales · nueva tarjeta\n${result.data?.id || '-'} · ${result.data?.title || '-'} · ${req.body?.template || ''}`).catch(() => {});
        const ownerEmail = String(req.body?.owner_email || '').trim().toLowerCase();
        if (ownerEmail) {
          sendSpecialCreatedEmail(ownerEmail, {
            title: result.data.title,
            public_url: result.data.public_url,
            manage_url: result.data.manage_url,
            qr_url: result.data.qr_url,
            card_url: result.data.card_url,
          }).catch((error) => console.error('special created email', error.message));
        }
        return res.status(201).json({ data: result.data });
      } catch (error) {
        if (error.status) return res.status(error.status).json({ error: error.message });
        console.error('special create', error.message);
        return res.status(400).json({ error: 'No se pudieron procesar los archivos' });
      }
    });
  });

  router.patch('/:id', writeLimiter, (req, res, next) => {
    uploadFields(req, res, async (uploadError) => {
      if (uploadError) return res.status(400).json({ error: uploadErrorMessage(uploadError) });
      const consent = req.body?.consent === true || req.body?.consent === 'true' || req.body?.consent === 'on';
      if (!consent) return res.status(400).json({ error: 'Falta el consentimiento para publicar la tarjeta' });
      let links = [];
      try { links = JSON.parse(String(req.body?.links || '[]')); } catch { return res.status(400).json({ error: 'Enlaces no válidos' }); }
      const svc = service(req);
      const check = svc.validateUpdate(req.params.id, token(req), payload(req, links));
      if (!check.ok) return res.status(check.status || 400).json({ error: check.error });
      try {
        const image = req.files?.image?.[0] ? await processImage(req.files.image[0]) : null;
        const albumFiles = (req.files?.album || []).slice(0, 6);
        const album = albumFiles.length ? [] : null;
        if (album) for (const file of albumFiles) album.push(await processImage(file, 1200, 80, 1_200_000));
        const attachment = processAttachment(req.files?.attachment?.[0]);
        if (attachment) {
          const pdfMb = Math.max(1, Math.ceil(attachment.size / (1024 * 1024)));
          if (!consume(req.app.locals.db, 'special_pdf_mb', Number(process.env.DAILY_SPECIAL_PDF_MB || 100), pdfMb)) return res.status(429).json({ error: 'Cupo diario de documentos alcanzado; prueba mañana.' });
        }
        const removeAttachment = ['true', '1', 'on'].includes(String(req.body?.remove_attachment || '').toLowerCase());
        const result = svc.update(req.params.id, token(req), payload(req, links), image, album, attachment, removeAttachment);
        if (!result.ok) return res.status(result.status || 400).json({ error: result.error });
        return res.json({ data: result.data });
      } catch (error) {
        if (error.status) return res.status(error.status).json({ error: error.message });
        console.error('special update', error.message);
        return res.status(400).json({ error: 'No se pudieron procesar los archivos' });
      }
    });
  });

  router.post('/recovery', recoveryLimiter, async (req, res) => {
    const recoveryEmail = String(req.body?.email || '').trim().toLowerCase();
    if (recoveryEmail && !consume(req.app.locals.db, emailKey('special_recovery', recoveryEmail), 5)) return res.status(202).json({ ok: true, message: 'Si existe alguna tarjeta con ese email, recibirás los enlaces.' });
    if (!emailConfigured()) return res.status(503).json({ error: 'La recuperación por email no está configurada' });
    const result = service(req).requestRecovery(req.body?.email);
    if (!result.ok) return res.status(result.status || 400).json({ error: result.error });
    if (result.items.length) {
      notifyTelegram(`🎉 Tarjeta Viva Especiales · recuperación solicitada\n${result.email || 'email'}`).catch(() => {});
      try { await sendSpecialListEmail(result.email, result.items); }
      catch (error) { console.error('special recovery email', error.message); }
    }
    return res.status(202).json({ ok: true, message: 'Si existe alguna tarjeta con ese email, recibirás los enlaces.' });
  });

  router.get('/:id', (req, res) => {
    const result = service(req).get(req.params.id);
    if (!result.ok) return res.status(result.status || 404).json({ error: result.error });
    return res.json({ data: result.data });
  });

  router.get('/:id/attachment', (req, res) => {
    const attachment = service(req).attachment(req.params.id);
    if (!attachment) return res.status(404).end();
    const ascii = attachment.filename.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '_');
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(attachment.filename)}`,
      'Content-Length': String(attachment.size),
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    });
    return res.send(attachment.data);
  });

  router.get('/:id/image', async (req, res, next) => {
    const image = service(req).image(req.params.id);
    if (!image) return res.status(404).end();
    return serveImage(res, next, image, req.query.w);
  });

  router.get('/:id/album/:index', async (req, res, next) => {
    const index = Number(req.params.index);
    if (!Number.isInteger(index) || index < 0) return res.status(404).end();
    const image = service(req).albumImage(req.params.id, index);
    if (!image) return res.status(404).end();
    return serveImage(res, next, image, req.query.w);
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
      if (!row) return res.status(404).json({ error: 'Tarjeta no encontrada' });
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
