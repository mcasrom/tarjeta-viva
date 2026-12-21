const express = require('express');
const rateLimit = require('express-rate-limit');
const { createEventsService } = require('../services/events');
const { generateQrPng, generateQrSvg } = require('../services/qr');
const { consume } = require('../services/usage');
const { notifyTelegram } = require('../services/telegram');

const writeLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Demasiadas operaciones; prueba más tarde.' } });

function eventsRouter() {
  const router = express.Router();
  const service = (req) => createEventsService(req.app.locals.db, req.app.locals.baseUrl);
  const token = (req) => req.get('x-edit-token') || '';

  router.post('/', writeLimiter, (req, res) => {
    if (!consume(req.app.locals.db, 'events', Number(process.env.DAILY_EVENTS_LIMIT || 200))) return res.status(429).json({ error: 'Cupo diario de eventos alcanzado; prueba mañana.' });
    const result = service(req).create(req.body || {});
    if (!result.ok) return res.status(400).json({ error: result.error });
    notifyTelegram(`📅 Tarjeta Viva Eventos · nuevo evento\n${result.data?.id || '-'} · ${result.data?.name || '-'}`).catch(() => {});
    return res.status(201).json({ data: result.data });
  });
  router.get('/:id', (req, res) => {
    const svc = service(req);
    const event = svc.get(req.params.id);
    if (!event) return res.status(404).json({ error: 'Evento no encontrado' });
    if (req.query.count !== '0') svc.recordView(event.id);
    return res.json({ data: event });
  });
  router.patch('/:id', writeLimiter, (req, res) => {
    const result = service(req).update(req.params.id, token(req), req.body || {});
    if (!result.ok) return res.status(result.status || 400).json({ error: result.error });
    return res.json({ data: result.data });
  });
  router.delete('/:id', writeLimiter, (req, res) => {
    const result = service(req).remove(req.params.id, token(req));
    if (!result.ok) return res.status(result.status || 400).json({ error: result.error });
    return res.status(204).end();
  });
  router.get('/:id/stats', (req, res) => {
    const result = service(req).stats(req.params.id, token(req));
    if (!result.ok) return res.status(result.status || 404).json({ error: result.error });
    return res.json({ data: result.data });
  });
  router.get('/:id/ics', (req, res) => {
    const event = service(req).get(req.params.id);
    if (!event) return res.status(404).json({ error: 'Evento no encontrado' });
    const stamp = (value) => new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const esc = (value) => String(value || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, (char) => `\\${char}`);
    const lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tarjeta Viva//Eventos//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT', `UID:${event.id}@tarjetas.pruebapublica.com`, `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(event.starts_at)}`, `DTEND:${stamp(event.ends_at)}`, `SUMMARY:${esc(event.name)}`,
      `DESCRIPTION:${esc(event.description || event.name)}`, `LOCATION:${esc(event.location || '')}`,
      `ORGANIZER;CN=${esc(event.organizer || 'Tarjeta Viva')}:mailto:info@pruebapublica.com`, `URL:${event.public_url}`,
      'END:VEVENT', 'END:VCALENDAR', '',
    ];
    res.set('Content-Type', 'text/calendar; charset=utf-8').set('Content-Disposition', `attachment; filename="evento-${event.id}.ics"`).set('Cache-Control', 'public, max-age=300');
    return res.send(lines.join('\r\n'));
  });

  router.get('/:id/qr.png', async (req, res, next) => {
    try {
      const event = service(req).get(req.params.id);
      if (!event) return res.status(404).json({ error: 'Evento no encontrado' });
      res.set('Content-Type', 'image/png').set('Cache-Control', 'public, max-age=3600');
      return res.send(await generateQrPng(`${event.public_url}?src=qr`));
    } catch (error) { return next(error); }
  });
  router.get('/:id/qr.svg', async (req, res, next) => {
    try {
      const event = service(req).get(req.params.id);
      if (!event) return res.status(404).json({ error: 'Evento no encontrado' });
      res.set('Content-Type', 'image/svg+xml; charset=utf-8').set('Cache-Control', 'public, max-age=3600');
      return res.send(await generateQrSvg(`${event.public_url}?src=qr`));
    } catch (error) { return next(error); }
  });
  return router;
}

module.exports = { eventsRouter };
