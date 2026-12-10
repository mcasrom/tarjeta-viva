# Tarjeta Viva · Frontend

React + Vite + TailwindCSS + React Router.

## Comandos

```bash
npm install
npm run dev
npm run build
```

Desarrollo: `http://127.0.0.1:5173`. API por defecto: `http://127.0.0.1:3040` (`VITE_API_URL`).

## Rutas

- `/` · crear tarjeta.
- `/exito/:id` · QR y descarga.
- `/tarjeta/:id` · tarjeta pública.
- `/mis-estadisticas/:id` · visitas, fecha y plantilla.

## Build

`npm run build` genera `dist/`, que el backend sirve en producción desde `src/app.js`.
