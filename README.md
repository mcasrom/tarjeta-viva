# Tarjeta Viva · Fase 1

Microservicio para crear tarjetas digitales con QR. Fases 1 y 2: API, SQLite, QR y frontend React/Vite/Tailwind. Sin despliegue todavía.

## Nombre y dominio propuestos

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

La base se crea en `data/cards.db` y se siembran tres plantillas: `minimal`, `editorial` y `nocturna`.

En desarrollo:
- Frontend: `http://127.0.0.1:5173`
- API: `http://127.0.0.1:3040`
- `PUBLIC_BASE_URL` debe ser la URL del frontend (`http://localhost:5173`) para que el QR apunte a la vista pública.

## Frontend

Rutas:
- `/` · formulario de creación y selector visual de plantillas.
- `/exito/:id` · QR, descarga PNG y enlace público.
- `/tarjeta/:id` · tarjeta pública responsive con la plantilla elegida.

El cliente está en `frontend/src/lib/api.js`. Normaliza tanto la respuesta plana actual como una respuesta con `data` anidada.

## API

- `GET /health`
- `GET /api/templates`
- `POST /api/cards`
- `GET /api/cards/:id`
- `GET /api/cards/:id/qr.png`

Ejemplo:

```bash
curl -X POST http://127.0.0.1:3040/api/cards \
  -H 'Content-Type: application/json' \
  -d '{"name":"Ana Prueba","email":"ana@example.com","template":"minimal","website":"example.com"}'
```

## Modelo de datos

`templates`: catálogo de plantillas visuales (colores y descripción).
`cards`: datos públicos de la tarjeta, plantilla elegida, URL pública, estado y fechas. Los enlaces sociales se guardan como JSON.

## Seguridad y límites

- Validación de entrada con Zod; solo `http`/`https`.
- Límite de 20 creaciones por IP y hora.
- IDs aleatorios de 10 caracteres; no se usa email ni nombre como identificador.
- SQLite con WAL y consultas parametrizadas.
- No hay autenticación todavía: fase 1 no incluye panel ni pagos.

## Integración estática en producción

`src/app.js` sirve `frontend/dist` solo con `NODE_ENV=production` y mantiene una ruta catch-all para React Router, dejando `/api` y `/health` como JSON. En desarrollo se usa Vite y CORS solo para el servidor local.

## DNS de tarjetas.pruebapublica.com

```bash
export CF_API_TOKEN='...'
# opcional: export CF_ZONE_ID='...'
bash deploy/setup-dns.sh
```

El script busca la zona si no se indica, crea/actualiza el A `<server-ip>` con `proxied:false` y TTL 120, y verifica la propagación durante 60 s. Requiere `curl`, `jq` y `dig` o `nslookup`.

## Fase 5 · analíticas y Pro

- `GET /api/cards/:id` incrementa `views` en segundo plano salvo `?count=0`; `/tarjeta/:id` cuenta una visita al servir la página.
- `GET /api/cards/:id/stats` devuelve `views`, `created_at`, `template`, `is_premium` y `name`.
- `GET /api/cards/:id/og.svg` genera la imagen social dinámica.
- Plantilla **Pro** en `templates.js`, marcada `is_premium`; su uso exige `premium: true` en el alta.
- Nueva ruta `/mis-estadisticas/:id`.
- Migración: `src/migrations/002_analytics_premium.sql` y migración idempotente en `openDb`.

## Fase 4 · SEO, backup y métricas

- `GET /tarjeta/:id` inyecta `og:title`, `og:description`, `og:url` y `og:image` con el nombre, empresa y plantilla de la tarjeta.
- `GET /api/cards/:id/og.svg` genera la imagen social dinámica.
- `GET /metrics` devuelve estado de SQLite, tarjetas publicadas, uptime y memoria; `/health` mantiene una comprobación ligera.
- `deploy/backup.sh` crea una copia consistente con `sqlite3 .backup`, la comprime en `backups/` y conserva 7 días.

Cron diario:

```cron
0 3 * * * cd /opt/tarjeta-viva && ./deploy/backup.sh >> /opt/tarjeta-viva/backups/backup.log 2>&1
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
APP_DIR=/opt/tarjeta-viva DOMAIN=tarjetas.pruebapublica.com EMAIL=info@pruebapublica.com bash deploy.sh
```

Antes de ejecutar, el DNS `tarjetas.pruebapublica.com` debe apuntar al servidor.

## Licencia

Código bajo **GNU Affero General Public License v3.0 (AGPL-3.0)**. Puedes usar, estudiar, modificar y redistribuir el código, y si lo ofreces como servicio en red debes poner a disposición el código de la versión modificada. Los datos personales de las tarjetas y los documentos de terceros no forman parte de esta licencia.

Copyright (C) 2026 Miguel Castillo.
