# Tarjeta Viva

Tarjetas digitales públicas con QR, enlace propio y estadísticas agregadas. API Node/Express + SQLite, frontend React/Vite/Tailwind, Docker y despliegue en `https://tarjetas.pruebapublica.com`.

## Nombre y dominio

- **Marca:** Tarjeta Viva.
- **Subdominio:** `tarjetas.pruebapublica.com`.
- **URL pública de cada tarjeta:** `https://tarjetas.pruebapublica.com/tarjeta/<id>`.
- **API:** `https://tarjetas.pruebapublica.com/api/cards`.
- **Puerto interno previsto:** `3040`, solo en `127.0.0.1`.

## Arranque local

Terminal 1, backend:

```bash
npm install
cp .env.example .env
npm start
```

Terminal 2, frontend:

```bash
cd frontend
npm install
npm run dev
```

La base se crea en `data/cards.db` y se siembran cuatro plantillas: `minimal`, `editorial`, `nocturna` y `pro`. La plantilla Pro se activa tras el pago.

En desarrollo:
- Frontend: `http://127.0.0.1:5173`
- API: `http://127.0.0.1:3040`
- `PUBLIC_BASE_URL` debe ser la URL pública (`http://localhost:5173` en desarrollo) para que el QR apunte a la vista correcta.
- Lighthouse móvil: **100 rendimiento · 100 accesibilidad · 100 buenas prácticas · 100 SEO**.

Tests: `npm test` (19 pruebas, incluye edición, vCard, clics, borrado, normalización, campos profesionales, imagen, indexación, recuperación por código/email, QR y Stripe desactivado).

## Frontend

Rutas:
- `/` · formulario de creación, vista previa en vivo y selector visual de plantillas.
- `/exito/:id` · QR, descarga PNG, enlace público y acceso a estadísticas.
- `/tarjeta/:id` · tarjeta pública responsive con la plantilla elegida.
- `/mis-estadisticas/:id` · visitas y clics agregados; requiere el token privado.
- `/editar/:id` · edición privada; el token viaja en el fragmento `#…`, no en la petición.
- `/privacidad` y `/terminos` · información legal.

El cliente está en `frontend/src/lib/api.js`. Normaliza tanto la respuesta plana actual como una respuesta con `data` anidada.

## API

- `GET /health`
- `GET /api/config` · indica si Stripe está configurado.
- `GET /api/templates`
- `POST /api/cards` · devuelve `data` y `edit_url` (con token en `#…`).
- `GET /api/cards/:id` · suma una visita salvo `?count=0`; incluye `vcf_url`.
- `PATCH /api/cards/:id` · actualizar datos; requiere `X-Edit-Token`.
- `DELETE /api/cards/:id` · borrar; requiere `X-Edit-Token`.
- `GET /api/cards/:id/export` · JSON; requiere `X-Edit-Token`.
- `GET /api/cards/:id/stats` · visitas, escaneos QR y clics; requiere `X-Edit-Token`.
- `POST /api/cards/:id/click` · registra un clic agregado (`email`, `phone`, `whatsapp`, `website`, `vcf`, redes o `share`).
- `POST /api/cards/:id/checkout` · crea Checkout de Stripe; requiere `X-Edit-Token`.
- `GET /api/cards/:id/vcf` · descarga la tarjeta como contacto.
- `GET /api/cards/:id/qr.png`
- `GET /api/cards/:id/og.svg`
- `POST /api/cards/:id/image` · sube logo/foto (PNG/JPG/WebP, 2 MB); requiere `X-Edit-Token`.
- `POST /api/events` · crear evento con fechas; devuelve `edit_url`.
- `GET /api/events/:id` · evento público y estado (`upcoming`/`active`/`ended`).
- `PATCH/DELETE /api/events/:id` · edición privada; `GET /api/events/:id/stats`.
- `GET /api/events/:id/qr.png|qr.svg` · QR del evento.
- `POST /api/stripe/webhook` · webhook firmado de Stripe.

Ejemplo:

```bash
curl -X POST http://127.0.0.1:3040/api/cards \
  -H 'Content-Type: application/json' \
  -d '{"name":"Ana Prueba","email":"ana@example.com","template":"minimal","website":"example.com"}'
```

## Modelo de datos

`templates`: catálogo de plantillas visuales (colores, descripción y `is_premium`).
`cards`: datos públicos, plantilla, URL, estado, fechas, `views`, `is_premium`, `plan`, `premium_until`, IDs de Stripe y `edit_token_hash` (nunca el token en claro). Los enlaces sociales se guardan como JSON.
`card_clicks`: eventos agregados por tarjeta y canal; no guarda IP, cookies ni identificadores personales.

## Seguridad y límites

- Validación de entrada con Zod; solo `http`/`https`.
- Límite de 20 creaciones por IP y hora; escrituras y clics limitados aparte.
- IDs aleatorios de 10 caracteres; no se usa email ni nombre como identificador.
- SQLite con WAL y consultas parametrizadas.
- El `edit_token` se genera con 32 bytes aleatorios, se guarda solo como SHA-256 y viaja en el fragmento de la URL; no se escribe en logs del servidor.
- Estadísticas, exportación, borrado y checkout exigen `X-Edit-Token`.
- Las tarjetas públicas llevan `noindex,follow` y no entran en el sitemap.
- El pago Pro usa Stripe Checkout; no se activa sin `STRIPE_SECRET_KEY` y `STRIPE_PRICE_PRO`.
- No hay cuentas de usuario ni panel de administración todavía.

## Integración estática en producción

`src/app.js` sirve `frontend/dist` solo con `NODE_ENV=production` y mantiene una ruta catch-all para React Router, dejando `/api` y `/health` como JSON. En desarrollo se usa Vite y CORS solo para el servidor local.

## DNS de tarjetas.pruebapublica.com

```bash
export CF_API_TOKEN='<token>'
# opcional: export CF_ZONE_ID='...'
bash deploy/setup-dns.sh
```

El script busca la zona si no se indica, crea/actualiza el A `<server-ip>` y verifica la propagación durante 60 s. Por defecto usa `proxied:false` para emitir el primer certificado; después del SSL se puede pasar a naranja con `PROXIED=true`. Requiere `curl`, `jq` y `dig` o `nslookup`.

Estado actual: **naranja (proxied)** con TLS Client Auth de Cloudflare y certificado de origen válido. El acceso directo a la IP queda bloqueado por mTLS; el tráfico entra por Cloudflare.

## Estado actual

- Producción: `https://tarjetas.pruebapublica.com`.
- Docker + SQLite persistente en `/srv/tarjeta-viva/data/cards.db`.
- Backup diario a las 03:00, 7 copias.
- Cloudflare proxied, TLS strict, mTLS de origen y Bot Fight Mode desactivado.
- Stripe preparado, pendiente de claves y precio reales.

## Configuración de producción

Variables relevantes:

```bash
PUBLIC_BASE_URL=https://tarjetas.pruebapublica.com
DB_PATH=/app/data/cards.db
UPLOAD_DIR=/app/uploads
PORT=3040

# Opcionales: activan el pago Pro
STRIPE_SECRET_KEY=sk_live_...
STRIPE_PRICE_PRO=price_...
STRIPE_WEBHOOK_SECRET=<webhook-secret>
```

El webhook debe apuntar a `https://tarjetas.pruebapublica.com/api/stripe/webhook`. Sin las tres variables, `/api/config` devuelve `billing:false` y la interfaz oculta el botón Pro.

## Sprint B · edición, contacto y PWA

- Cada tarjeta nueva devuelve un `edit_url` con token en el fragmento (`#…`); no se envía al servidor ni aparece en logs.
- `PATCH /api/cards/:id`, `DELETE`, `/export`, `/stats` y `/checkout` requieren `X-Edit-Token`.
- `GET /api/cards/:id/vcf` descarga la tarjeta como contacto.
- La vista pública y la pantalla de éxito ofrecen WhatsApp, guardar contacto (vCard), compartir y enlaces a email/teléfono/web.
- `/precios` muestra Free y Pro con estado real del pago; aclara que `pruebapublica.com` es propio pero no hay dominio dedicado. El enlace privado se puede copiar o descargar como kit de recuperación.
- La portada incluye un micro-funnel de 3 pasos y un enlace a `/ejemplo`, sin popups.
- Cada tarjeta nueva devuelve un `recovery_code`; `/recuperar` permite generar un enlace de edición nuevo e invalida el anterior.
- Recuperación por email con enlace de un solo uso (30 min): `POST /api/cards/recover/request` y `POST /api/cards/recover/confirm`; requiere `RESEND_API_KEY` y `RECOVERY_FROM`, con límite de 5 solicitudes cada 15 minutos.
- Campos profesionales opcionales: especialidad, descripción, localización, horario, servicios, logo y foto. Las imágenes se pueden indicar por URL o subir en edición (PNG/JPG/WebP, máximo 2 MB).
- Las imágenes se guardan en `uploads/`, se sirven desde `/uploads/` y entran en el backup diario; al borrar una tarjeta se eliminan sus imágenes locales.
- QR descargable en PNG y SVG; página imprimible para guardar PDF desde el navegador; URL y QR estables al editar.
- `GET /api/cards/:id` incluye `vcf_url`; los clics de contacto se registran agregados en `card_clicks`.
- Los usuarios sociales aceptan `@usuario` o URL completa; los teléfonos españoles de 9 dígitos se normalizan a `+34` y WhatsApp usa el número internacional.
- PWA: botón de instalación, instrucciones iOS y modo offline.
- Prerender de portada/legales en el build para que el HTML inicial tenga contenido.
- Pago Pro preparado con Stripe Checkout; se activa con `STRIPE_SECRET_KEY` y `STRIPE_PRICE_PRO` (webhook: `STRIPE_WEBHOOK_SECRET`). El webhook activa `is_premium`, cambia a la plantilla Pro y retira la marca; la cancelación de la suscripción devuelve la tarjeta a `minimal`.

## SEO y GSC

- `/sitemap.xml`: portada, precios, legales y tarjetas marcadas como indexables (máximo 5.000).
- `/robots.txt`: permite el sitio público, bloquea API, éxito, estadísticas y tarjetas.
- Las tarjetas llevan `noindex,follow` por defecto; el propietario puede activar la indexación en edición y entonces entran en `/sitemap.xml`.
- Sitemap para Search Console: `https://tarjetas.pruebapublica.com/sitemap.xml`.

## Fase 6 · producto y PWA

- Vista previa en vivo en el formulario y miniaturas de plantilla.
- `/privacidad` y `/terminos`, con enlaces en el pie.
- Favicon, iconos, `manifest.webmanifest`, `og-image.png` y service worker con versión.
- Cache de assets con hash (`7d`, immutable) y `sw.js`/manifest sin caché de aplicación.

## Fase 5 · analíticas y Pro

- `GET /api/cards/:id` incrementa `views` en segundo plano salvo `?count=0`; `/tarjeta/:id` cuenta una visita al servir la página.
- `GET /api/cards/:id/stats` devuelve `views`, `clicks`, `created_at`, `template`, `is_premium` y `name`; requiere token.
- `GET /api/cards/:id/og.svg` genera la imagen social dinámica.
- Plantilla **Pro** marcada `is_premium`; se activa desde una tarjeta creada, tras el pago.
- Nueva ruta `/mis-estadisticas/:id`.
- Migración: `src/migrations/002_analytics_premium.sql` y migración idempotente en `openDb`.

## Fase 4 · SEO, backup y métricas

- `GET /tarjeta/:id` inyecta `og:title`, `og:description`, `og:url` y `og:image` con el nombre, empresa y plantilla de la tarjeta.
- `GET /api/cards/:id/og.svg` genera la imagen social dinámica.
- `GET /metrics` devuelve estado de SQLite, tarjetas publicadas, uptime y memoria; `/health` mantiene una comprobación ligera.
- `deploy/backup.sh` crea una copia consistente con `sqlite3 .backup`, la comprime en `backups/` y conserva 7 días.

Cron diario:

```cron
0 3 * * * cd /srv/tarjeta-viva && ./deploy/backup.sh >> /srv/tarjeta-viva/backups/backup.log 2>&1
```

## Fase 3 · contenedores y despliegue

Archivos:
- `Dockerfile` multi-etapa: build de Vite, dependencias nativas de SQLite y runtime Node 22 Alpine.
- `docker-compose.yml`: app con SQLite persistente y perfil `edge` con Nginx.
- `deploy/nginx.conf`: Nginx de borde con Let's Encrypt y proxy a `127.0.0.1:3040`.
- `deploy/nginx-host.conf`: vhost para el Nginx del host cuando 80/443 ya están ocupados.
- `deploy.sh`: instalación de Docker, certificado inicial y elección automática de modo host/edge.

La app escucha en `127.0.0.1:3040`, así que usa `network_mode: host`; el Nginx del host puede alcanzarla sin exponerla en `0.0.0.0`.

En este servidor ya hay Nginx del sistema: `deploy.sh` detecta el puerto 80 y usa `deploy/nginx-host.conf`, sin levantar el contenedor Nginx. En un servidor limpio usa `--profile edge`.

```bash
APP_DIR=/srv/tarjeta-viva DOMAIN=tarjetas.pruebapublica.com EMAIL=info@pruebapublica.com bash deploy.sh
```

Antes de ejecutar, el DNS `tarjetas.pruebapublica.com` debe apuntar al servidor.

## Tarjeta Viva Especiales

- Modalidad de Tarjeta Viva para felicitaciones y recuerdos: 12 plantillas (`christmas`, `birthday`, `anniversary`, `memory`, `thanks`, `retirement`, `newyear`, `wedding`, `newborn`, `father`, `mother`, `condolence`).
- La plantilla **Recuerdo / Viaje** (`memory`) usa el título «Nuestro viaje» y un mensaje de recuerdo; sirve para álbumes de viaje, rutas y recuerdos con amigos.
- Cada tarjeta admite una imagen principal, **hasta 6 fotos** de álbum (límite en cliente y servidor), mensaje, firma y vídeo/enlaces opcionales.
- **Documento PDF opcional:** uno por tarjeta, máximo **2 MB**, guardado en `special_attachments` como BLOB y ofrecido solo como descarga (`GET /api/especial/:id/attachment`), sin incrustarlo en la página. Se puede añadir, sustituir o quitar al editar; al retirar la tarjeta se elimina. Solo se acepta PDF válido (cabecera `%PDF-`), con cuota diaria de 100 MB; no se admiten `.doc` ni `.docx`.
- La página pública `/felicitacion/:id` se comparte por enlace o QR y no exige registro al destinatario; es `noindex`.
- El álbum se limita a 6 fotos para mantener el procesado de imágenes y el peso de la página bajo control.
- La página pública permite ampliar la imagen principal y las fotos del álbum en un lightbox nativo; el enlace opcional «Mapa» se muestra como botón externo, sin incrustar mapas ni usar geolocalización.
- Las páginas públicas de tarjetas, especiales (excepto condolencia) y eventos incluyen un pie discreto «Hecho con Tarjeta Viva · Soluciones ↗» con UTM; no se añade a la tarjeta PNG, OG ni VuelveQR público.

## Eventos

- `/eventos` crea una página de evento con inicio, fin, lugar, organizador y logo; exige aceptar las condiciones de eventos versionadas.
- `/e/<id>` muestra el evento y cambia a **finalizado** al pasar `ends_at`.
- QR PNG/SVG y atribución de escaneos; edición privada en `/editar-evento/<id>#<token>`.
- Los eventos son `noindex`; no sustituyen un control de acceso por asistente. La página y las condiciones avisan de que el QR no es una entrada ni verifica identidad.

## Próxima sesión

- Procesado/optimización de imágenes y límites de almacenamiento por plan.
- Composición visual más rica y PDF generado en servidor.
- Tarjeta pública indexable solo con consentimiento explícito; por defecto sigue `noindex`.
- Activar Stripe con claves y probar checkout, webhook y cancelación.
- Panel de cuenta y límites por plan; hoy la edición es por enlace privado.

## Licencia

Código bajo **GNU Affero General Public License v3.0 (AGPL-3.0)**. Puedes usar, estudiar, modificar y redistribuir el código, y si lo ofreces como servicio en red debes poner a disposición el código de la versión modificada. Los datos personales de las tarjetas y los documentos de terceros no forman parte de esta licencia.

Copyright (C) 2026 Miguel Castillo. Ver [`NOTICE`](NOTICE) y [`TRADEMARK.md`](TRADEMARK.md): la marca y los recursos visuales no se ceden con la licencia del código.
