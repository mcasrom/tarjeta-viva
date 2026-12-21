const express = require('express');
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const sharp = require('sharp');
const { createVuelveQRService } = require('../services/vuelveqr');
const { generateQrPng, generateQrSvg } = require('../services/qr');
const { emailConfigured, sendVuelveQRActivation, sendVuelveQRMessage, sendVuelveQRManageEmail } = require('../services/email');
const { consume, emailKey } = require('../services/usage');
const { notifyTelegram } = require('../services/telegram');

const createLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Demasiados identificadores; prueba más tarde.' } });
const writeLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 40, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Demasiadas operaciones; prueba más tarde.' } });
const messageLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Demasiados avisos; prueba más tarde.' } });
const waitlistLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Demasiadas solicitudes; prueba más tarde.' } });
const manageLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 3, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Demasiadas solicitudes; prueba más tarde.' } });
const messageUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 12, fieldSize: 1024 * 1024 } });

function vuelveqrRouter() {
  const router = express.Router();
  const service = (req) => createVuelveQRService(req.app.locals.db, req.app.locals.baseUrl);
  const token = (req) => req.get('x-edit-token') || '';

  router.post('/', createLimiter, async (req, res) => {
    if (!consume(req.app.locals.db, 'vuelveqr', Number(process.env.DAILY_VUELVEQR_LIMIT || 500))) return res.status(429).json({ error: 'Cupo diario de identificadores alcanzado; prueba mañana.' });
    const ownerEmail = String(req.body?.owner_email || '').trim().toLowerCase();
    if (ownerEmail.includes('@') && !consume(req.app.locals.db, emailKey('vuelveqr_activation', ownerEmail), 5)) return res.status(429).json({ error: 'Demasiadas solicitudes para este email; prueba más tarde.' });
    if (!emailConfigured()) return res.status(503).json({ error: 'La activación por email no está configurada' });
    const result = service(req).create(req.body || {});
    if (!result.ok) return res.status(400).json({ error: result.error });
    notifyTelegram(`🏷️ VuelveQR · nuevo identificador pendiente de activar\n${result.data?.id || '-'} · ${result.data?.label || '-'}`).catch(() => {});
    try {
      await sendVuelveQRActivation(result.owner_email, result.activation_url, result.label);
    } catch (error) {
      console.error('vuelveqr activation email', error.message);
      service(req).remove(result.data.id, result.token);
      return res.status(502).json({ error: 'No se pudo enviar el correo de activación' });
    }
    return res.status(201).json({
      data: { id: result.data.id, label: result.data.label, public_url: result.data.public_url },
      message: 'Revisa tu correo para activar el identificador.',
    });
  });

  router.post('/plus-waitlist', waitlistLimiter, (req, res) => {
    if (req.body?.consent !== true) return res.status(400).json({ error: 'Falta el consentimiento para avisarte' });
    const result = service(req).addWaitlist({ email: req.body?.email, interest: req.body?.interest, source: req.body?.source || 'vuelveqr' });
    if (!result.ok) return res.status(result.status || 400).json({ error: result.error });
    notifyTelegram(`🏷️ VuelveQR · lista de espera Plus\n${req.body?.email || 'email'} · ${req.body?.interest || 'plus'}`).catch(() => {});
    return res.status(202).json({ ok: true, message: 'Te avisaré cuando abra Plus.' });
  });

  router.post('/manage/request', manageLimiter, async (req, res) => {
    const manageEmail = String(req.body?.email || '').trim().toLowerCase();
    if (manageEmail && !consume(req.app.locals.db, emailKey('vuelveqr_manage', manageEmail), 5)) return res.status(202).json({ ok: true, message: 'Si existe alguna cuenta con ese email, recibirás los enlaces.' });
    if (!emailConfigured()) return res.status(503).json({ error: 'El acceso por email no está configurado' });
    const result = service(req).requestManage(req.body?.email);
    if (!result.ok) return res.status(result.status || 400).json({ error: result.error });
    if (result.items.length) {
      try { await sendVuelveQRManageEmail(result.email, result.items); }
      catch (error) { console.error('vuelveqr manage email', error.message); }
    }
    return res.status(202).json({ ok: true, message: 'Si existe alguna cuenta con ese email, recibirás los enlaces.' });
  });

  router.post('/:id/rotate', writeLimiter, (req, res) => {
    const result = service(req).rotate(req.params.id, token(req));
    if (!result.ok) return res.status(result.status || 401).json({ error: result.error });
    return res.json({ data: result.data, old_id: result.old_id });
  });

  router.post('/activate', writeLimiter, (req, res) => {
    const result = service(req).activate(String(req.body?.token || ''));
    if (!result.ok) return res.status(result.status || 401).json({ error: result.error });
    return res.json({ data: result.data });
  });

  router.get('/:id/public', (req, res) => {
    const result = service(req).public(req.params.id);
    if (!result.ok) return res.status(result.status || 404).json({ error: result.error });
    return res.json({ data: result.data });
  });

  router.get('/:id', (req, res) => {
    const result = service(req).owner(req.params.id, token(req));
    if (!result.ok) return res.status(result.status || 401).json({ error: result.error });
    return res.json({ data: result.data });
  });

  router.patch('/:id', writeLimiter, (req, res) => {
    const result = service(req).update(req.params.id, token(req), req.body || {});
    if (!result.ok) return res.status(result.status || 400).json({ error: result.error });
    return res.json({ data: result.data });
  });

  router.delete('/:id', writeLimiter, (req, res) => {
    const result = service(req).remove(req.params.id, token(req));
    if (!result.ok) return res.status(result.status || 401).json({ error: result.error });
    return res.status(204).end();
  });

  router.post('/:id/message', messageLimiter, (req, res, next) => {
    messageUpload.single('photo')(req, res, (error) => {
      if (error) return res.status(413).json({ error: 'La foto supera 5 MB o no es válida' });
      return next();
    });
  }, async (req, res) => {
    if (String(req.body?.website || '').trim()) return res.status(202).json({ ok: true });
    const consent = req.body?.consent === true || req.body?.consent === 'true' || req.body?.consent === 'on';
    if (!consent) return res.status(400).json({ error: 'Falta el consentimiento para enviar el aviso' });
    let photo = null;
    if (req.file) {
      try {
        const meta = await sharp(req.file.buffer, { failOn: 'error', limitInputPixels: 40_000_000 }).metadata();
        if (!meta.width || !meta.height || Math.max(meta.width, meta.height) < 320 || Math.min(meta.width, meta.height) < 160) {
          return res.status(400).json({ error: 'La foto es demasiado pequeña (mínimo 320 px de lado mayor)' });
        }
        const output = await sharp(req.file.buffer, { failOn: 'error', limitInputPixels: 40_000_000 })
          .rotate()
          .resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true })
          .jpeg({ quality: 80, mozjpeg: true })
          .toBuffer({ resolveWithObject: true });
        if (output.data.length > 1_500_000) return res.status(413).json({ error: 'La foto procesada es demasiado grande' });
        const originalName = String(req.file.originalname || 'foto-vuelveqr.jpg').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 80) || 'foto-vuelveqr.jpg';
        photo = {
          data: output.data.toString('base64'),
          mime: 'image/jpeg',
          name: originalName,
          bytes: output.info.size,
        };
      } catch (error) {
        console.error('vuelveqr photo', error.message);
        return res.status(400).json({ error: 'La foto no es válida' });
      }
    }
    const payload = {
      message: req.body?.message,
      finder_name: req.body?.finder_name || '',
      finder_contact: req.body?.finder_contact || '',
      ...(photo ? { photo } : {}),
    };
    const result = service(req).addMessage(req.params.id, payload);
    if (!result.ok) return res.status(result.status || 400).json({ error: result.error });
    notifyTelegram(`🏷️ VuelveQR · aviso recibido\n${req.params.id} · ${result.label || '-'}\n${String(payload.message || '').slice(0, 400)}`).catch(() => {});
    try {
      await sendVuelveQRMessage(result.owner_email, result.label, payload.message, payload.finder_name, payload.finder_contact, photo);
    } catch (error) {
      console.error('vuelveqr message email', error.message);
    }
    return res.status(202).json({ ok: true, message: 'Aviso enviado. Gracias por ayudar.' });
  });

  router.get('/:id/qr.png', async (req, res, next) => {
    try {
      const item = service(req).public(req.params.id);
      if (!item.ok) return res.status(item.status || 404).json({ error: item.error });
      res.set('Content-Type', 'image/png').set('Cache-Control', 'public, max-age=3600');
      return res.send(await generateQrPng(`${item.data.public_url}?src=qr`));
    } catch (error) { return next(error); }
  });

  router.get('/:id/qr.svg', async (req, res, next) => {
    try {
      const item = service(req).public(req.params.id);
      if (!item.ok) return res.status(item.status || 404).json({ error: item.error });
      res.set('Content-Type', 'image/svg+xml; charset=utf-8').set('Cache-Control', 'public, max-age=3600');
      return res.send(await generateQrSvg(`${item.data.public_url}?src=qr`));
    } catch (error) { return next(error); }
  });

  return router;
}

module.exports = { vuelveqrRouter };
