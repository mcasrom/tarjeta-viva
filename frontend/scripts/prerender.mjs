import fs from 'node:fs';
import path from 'node:path';
import { render } from '../dist-server/entry-server.js';

const dist = path.resolve('dist');
const base = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const routes = [
  ['/', 'index.html'],
  ['/privacidad', 'privacidad.html'],
  ['/terminos', 'terminos.html'],
  ['/precios', 'precios.html'],
  ['/qr', 'qr.html'],
  ['/ejemplo', 'ejemplo.html'],
  ['/eventos', 'eventos.html'],
];

for (const [route, file] of routes) {
  const body = render(route);
  const html = base.replace('<div id="root"></div>', `<div id="root">${body}</div>`);
  fs.writeFileSync(path.join(dist, file), html);
}
console.log('prerender:', routes.map(([route]) => route).join(', '));
