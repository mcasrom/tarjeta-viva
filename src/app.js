const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const { cardsRouter } = require('./routes/cards');
const { mineRouter } = require('./routes/mine');
const { vuelveqrRouter } = require('./routes/vuelveqr');
const { specialRouter } = require('./routes/special');
const { createSpecialService } = require('./services/special');
const { createVuelveQRService } = require('./services/vuelveqr');
const { templatesRouter } = require('./routes/templates');
const { eventsRouter } = require('./routes/events');
const { createEventsService } = require('./services/events');
const { createCardsService } = require('./services/cards');
const { injectMeta } = require('./lib/seo');
const { billingConfigured, verifySignature, applyPro, applyFree } = require('./services/billing');
const { emailConfigured, sendRecoveryEmail } = require('./services/email');
const { uploadDir } = require('./services/uploads');

function createApp({ db, baseUrl = process.env.PUBLIC_BASE_URL || 'http://localhost:3040' } = {}) {
  if (!db) throw new Error('createApp requiere una base de datos');
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.locals.db = db;
  app.locals.baseUrl = baseUrl.replace(/\/$/, '');
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), (req, res) => {
    const payload = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '';
    if (!verifySignature(payload, req.get('stripe-signature'))) return res.status(400).json({ error: 'Firma no válida' });
    let event;
    try { event = JSON.parse(payload); } catch { return res.status(400).json({ error: 'Evento no válido' }); }
    try {
      if (event.type === 'checkout.session.completed' && event.data?.object?.metadata?.card_id) {
        applyPro(req.app.locals.db, event.data.object.metadata.card_id, event.data.object);
      }
      if (event.type === 'customer.subscription.deleted') {
        applyFree(req.app.locals.db, event.data?.object?.id);
      }
      return res.json({ received: true });
    } catch (error) {
      console.error('stripe webhook', error.message);
      return res.status(500).json({ error: 'No se pudo aplicar el evento' });
    }
  });
  app.get('/api/config', (req, res) => res.json({ data: { billing: billingConfigured(), emailRecovery: emailConfigured() } }));
  if (process.env.NODE_ENV !== 'production') {
    app.use((req, res, next) => {
      if (req.headers.origin) res.setHeader('Access-Control-Allow-Origin', req.headers.origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Edit-Token');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      if (req.method === 'OPTIONS') return res.sendStatus(204);
      return next();
    });
  }
  app.use(express.json({ limit: '16kb' }));
  app.use('/uploads', express.static(uploadDir, {
    maxAge: 0,
    setHeaders(res) { res.setHeader('Cache-Control', 'private, no-store'); },
  }));

  app.get('/health', (req, res) => {
    let db = 'ok';
    try { req.app.locals.db.prepare('SELECT 1').get(); } catch { db = 'error'; }
    res.json({ ok: db === 'ok', service: 'tarjeta-viva', version: '0.9.0', db, uptime_s: Math.round(process.uptime()) });
  });

  app.get('/metrics', (req, res) => {
    let db = 'ok';
    let cards = null;
    try {
      req.app.locals.db.prepare('SELECT 1').get();
      cards = req.app.locals.db.prepare('SELECT COUNT(*) AS n FROM cards WHERE published = 1').get().n;
    } catch { db = 'error'; }
    const memory = process.memoryUsage();
    res.json({
      ok: db === 'ok',
      service: 'tarjeta-viva',
      version: '0.9.0',
      db,
      cards,
      uptime_s: Math.round(process.uptime()),
      memory_mb: {
        rss: Math.round(memory.rss / 1024 / 1024),
        heap_used: Math.round(memory.heapUsed / 1024 / 1024),
      },
    });
  });
  app.get('/sitemap.xml', (req, res) => {
    const staticUrls = ['/', '/precios', '/qr', '/vuelveqr', '/en/vuelveqr', '/felicitaciones', '/felicitaciones/precios', '/eventos', '/ejemplo', '/privacidad', '/en/privacidad', '/terminos'];
    const cards = req.app.locals.db.prepare("SELECT id, updated_at FROM cards WHERE published = 1 AND indexable = 1 ORDER BY updated_at DESC LIMIT 5000").all();
    const escape = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    const urls = [
      ...staticUrls.map((route) => ({ loc: `${req.app.locals.baseUrl}${route}`, lastmod: new Date().toISOString().slice(0, 10) })),
      ...cards.map((card) => ({ loc: `${req.app.locals.baseUrl}/tarjeta/${encodeURIComponent(card.id)}`, lastmod: String(card.updated_at || '').slice(0, 10) })),
    ];
    const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((item) => `  <url><loc>${escape(item.loc)}</loc><lastmod>${escape(item.lastmod)}</lastmod></url>`).join('\n')}\n</urlset>\n`;
    res.type('application/xml').set('Cache-Control', 'no-cache').send(body);
  });

  app.use('/api/templates', templatesRouter());
  app.use('/api/events', eventsRouter());
  app.use('/api/cards', cardsRouter());
  app.use('/api/mine', mineRouter());
  app.use('/api/vuelveqr', vuelveqrRouter());
  app.use('/api/especial', specialRouter());

  // Fase 4: OG dinámico para la vista pública.
  const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
  const indexFile = path.join(frontendDist, 'index.html');
  const shellFile = path.join(frontendDist, 'shell.html');
  const appShell = () => (fs.existsSync(shellFile) ? shellFile : indexFile);
  if (fs.existsSync(indexFile)) {
    app.get('/', (req, res) => {
      const html = fs.readFileSync(appShell(), 'utf8');
      return res.type('html').send(injectMeta(html, {
        title: 'Tarjeta Viva · Tarjetas digitales con QR',
        description: 'Crea una tarjeta digital con QR en segundos. Sin apps. Sin cuenta.',
        url: `${req.app.locals.baseUrl}/`,
        image: `${req.app.locals.baseUrl}/og-image.png`,
        robots: 'index,follow',
        ogType: 'website',
      }));
    });
  }
  if (fs.existsSync(indexFile)) {
    app.get('/tarjeta/:id', (req, res, next) => {
      const service = createCardsService(req.app.locals.db, req.app.locals.baseUrl);
      const card = service.get(req.params.id);
      const html = fs.readFileSync(appShell(), 'utf8');
      if (!card) return res.status(404).send(html);
      service.recordView(card.id, { qr: req.query.src === 'qr' });
      const title = `${card.name} · Tarjeta Viva`;
      const description = [card.role, card.company].filter(Boolean).join(' · ') || 'Tarjeta digital con QR';
      const url = `${req.app.locals.baseUrl}/tarjeta/${encodeURIComponent(card.id)}`;
      const image = `${req.app.locals.baseUrl}/api/cards/${encodeURIComponent(card.id)}/og.svg`;
      return res.type('html').send(injectMeta(html, { title, description, url, image, robots: card.indexable ? 'index,follow' : 'noindex,follow' }));
    });
  }

  if (fs.existsSync(indexFile)) {
    const legalPages = {
      '/privacidad': {
        title: 'Privacidad · Tarjeta Viva',
        description: 'Cómo trata Tarjeta Viva los datos de las tarjetas y de las visitas.',
        alternates: [
          { hreflang: 'en', href: 'https://tarjetas.pruebapublica.com/en/privacidad' },
          { hreflang: 'x-default', href: 'https://tarjetas.pruebapublica.com/privacidad' },
        ],
      },
      '/en/privacidad': {
        lang: 'en',
        title: 'Privacy · Tarjeta Viva',
        description: 'How Tarjeta Viva processes card, VuelveQR and visitor data.',
        image: '/og-image.png',
        alternates: [
          { hreflang: 'es', href: 'https://tarjetas.pruebapublica.com/privacidad' },
          { hreflang: 'en', href: 'https://tarjetas.pruebapublica.com/en/privacidad' },
          { hreflang: 'x-default', href: 'https://tarjetas.pruebapublica.com/privacidad' },
        ],
      },
      '/terminos': {
        title: 'Términos de uso · Tarjeta Viva',
        description: 'Condiciones de uso y responsabilidad de Tarjeta Viva.',
      },
      '/precios': {
        title: 'Precios · Tarjeta Viva',
        description: 'Tarjeta Viva gratis para empezar. Pro previsto (9,90 €/año) sin cobro activo; licencia en tramitación.',
      },
      '/felicitaciones': {
        title: 'Tarjeta Viva Especiales · Felicitaciones digitales con QR',
        description: 'Crea una felicitación o un recuerdo de viaje para Navidad, cumpleaños, aniversarios o agradecimientos. Con foto, álbum de hasta 6 imágenes, mensaje y QR; sin registro para quien la recibe.',
      },
      '/felicitaciones/precios': {
        title: 'Precios de Tarjetas Especiales · Tarjeta Viva',
        description: 'Precios previstos de Tarjeta Viva Especiales: Básica gratis, Especial 1,49 € y Personalizada 3,90 €. Sin cobro activo; licencia en tramitación.',
      },
      '/ejemplo': {
        title: 'Ejemplo · Tarjeta Viva',
        description: 'Así se ve una tarjeta digital con QR, contacto, servicios y perfiles profesionales.',
      },
      '/eventos': {
        title: 'Eventos · Tarjeta Viva',
        description: 'Crea un QR para un seminario, conferencia o evento con fecha de caducidad.',
      },
      '/vuelveqr/recuperar': {
        title: 'Recuperar gestión de VuelveQR · Tarjeta Viva',
        description: 'Solicita por email un enlace nuevo para gestionar tus identificadores VuelveQR.',
        robots: 'noindex,follow',
      },
      '/en/vuelveqr': {
        lang: 'en',
        title: 'VuelveQR: identify luggage and belongings with a private QR',
        description: 'Identify luggage, backpacks, keys, sports or school gear with a private QR. Download a printable A4 label and get private notices without exposing your data.',
        image: '/og-vuelveqr-en.png',
        alternates: [
          { hreflang: 'es', href: 'https://tarjetas.pruebapublica.com/vuelveqr' },
          { hreflang: 'en', href: 'https://tarjetas.pruebapublica.com/en/vuelveqr' },
          { hreflang: 'x-default', href: 'https://tarjetas.pruebapublica.com/vuelveqr' },
        ],
      },
      '/vuelveqr': {
        title: 'VuelveQR: identifica maletas y objetos con un QR privado',
        description: 'Identifica maletas, mochilas, llaves, material deportivo o escolar con VuelveQR. Descarga la etiqueta A4 en PDF, imprímela y recibe avisos privados sin publicar tus datos personales.',
        image: '/og-vuelveqr.png',
        alternates: [
          { hreflang: 'en', href: 'https://tarjetas.pruebapublica.com/en/vuelveqr' },
          { hreflang: 'x-default', href: 'https://tarjetas.pruebapublica.com/vuelveqr' },
        ],
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: 'VuelveQR',
          url: 'https://tarjetas.pruebapublica.com/vuelveqr',
          description: 'Identificador QR privado para maletas, mochilas, llaves, material deportivo o escolar. Quien encuentre el objeto puede avisar al propietario sin ver sus datos.',
          applicationCategory: 'UtilitiesApplication',
          operatingSystem: 'Web',
          isPartOf: {
            '@type': 'WebApplication',
            name: 'Tarjeta Viva',
            url: 'https://tarjetas.pruebapublica.com/',
          },
        },
      },
    };
    app.get(/^\/felicitaciones\/$/, (req, res) => res.redirect(301, '/felicitaciones'));
    for (const [route, meta] of Object.entries(legalPages)) {
      app.get(route, (req, res) => {
        const legalFile = path.join(frontendDist, `${route.slice(1)}.html`);
        const html = fs.readFileSync(fs.existsSync(legalFile) ? legalFile : appShell(), 'utf8');
        const url = `${req.app.locals.baseUrl}${route}`;
        return res.type('html').send(injectMeta(html, {
          ...meta,
          url,
          image: `${req.app.locals.baseUrl}${meta.image || '/og-image.png'}`,
          robots: meta.robots || 'index,follow',
          ogType: 'website',
        }));
      });
    }
  }

  if (fs.existsSync(indexFile)) {
    app.get('/felicitacion/:id', (req, res) => {
      const result = createSpecialService(req.app.locals.db, req.app.locals.baseUrl).get(req.params.id);
      const html = fs.readFileSync(appShell(), 'utf8');
      if (!result.ok) return res.status(404).type('html').send(html);
      const url = `${req.app.locals.baseUrl}/felicitacion/${encodeURIComponent(result.data.id)}`;
      return res.type('html').send(injectMeta(html, {
        title: `${result.data.title} · Tarjeta Viva Especiales`,
        description: result.data.message.replace(/\s+/g, ' ').slice(0, 150),
        url,
        image: result.data.card_url,
        imageWidth: 1080,
        imageHeight: 1350,
        robots: 'noindex,follow',
        ogType: 'website',
      }));
    });
  }

  if (fs.existsSync(indexFile)) {
    app.get('/v/:id', (req, res) => {
      const svc = createVuelveQRService(req.app.locals.db, req.app.locals.baseUrl);
      const result = svc.public(req.params.id);
      const html = fs.readFileSync(appShell(), 'utf8');
      if (!result.ok) return res.status(404).type('html').send(html);
      const url = `${req.app.locals.baseUrl}/v/${encodeURIComponent(result.data.id)}`;
      return res.type('html').send(injectMeta(html, {
        title: `${result.data.label} · VuelveQR`,
        description: 'Objeto identificado con VuelveQR. Si lo has encontrado, puedes avisar al propietario sin ver sus datos personales.',
        url,
        image: `${req.app.locals.baseUrl}/og-image.png`,
        robots: 'noindex,nofollow',
        ogType: 'website',
      }));
    });
  }

  if (fs.existsSync(indexFile)) {
    app.get('/e/:id', (req, res) => {
      const svc = createEventsService(req.app.locals.db, req.app.locals.baseUrl);
      const event = svc.get(req.params.id);
      if (!event) return res.status(404).type('html').send(fs.readFileSync(appShell(), 'utf8'));
      svc.recordView(event.id, { qr: req.query.src === 'qr' });
      const html = fs.readFileSync(appShell(), 'utf8');
      const url = `${req.app.locals.baseUrl}/e/${encodeURIComponent(event.id)}`;
      return res.type('html').send(injectMeta(html, {
        title: `${event.name} · Tarjeta Viva`,
        description: event.description || 'Evento con Tarjeta Viva',
        url,
        image: `${req.app.locals.baseUrl}/og-image.png`,
        robots: 'noindex,follow',
        ogType: 'website',
      }));
    });
  }

  // Fase 2: frontend compilado en producción. En desarrollo se usa Vite.
  if (process.env.NODE_ENV === 'production' && fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist, {
      index: false,
      extensions: ['html'],
      setHeaders(res, filePath) {
        if (/\.html?$/.test(filePath) || /[\\/](sw\.js|manifest\.webmanifest|sitemap\.xml|robots\.txt)$/.test(filePath)) {
          res.setHeader('Cache-Control', 'no-cache');
        } else {
          res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
        }
      },
    }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path === '/health' || req.path.includes('.')) return next();
      const canonical = `${req.app.locals.baseUrl}${req.path}`.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
      const shell = fs.readFileSync(appShell(), 'utf8')
        .replace(/<meta name="robots" content="[^"]*"\s*\/?>/, '<meta name="robots" content="noindex,follow">')
        .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${canonical}">`)
        .replace(/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${canonical}">`);
      return res.type('html').send(shell);
    });
  }

  app.use((req, res) => res.status(404).json({ error: 'No encontrado' }));
  app.use((error, req, res, next) => {
    console.error(error);
    if (res.headersSent) return next(error);
    res.status(500).json({ error: 'Error interno' });
  });
  return app;
}

module.exports = { createApp };
