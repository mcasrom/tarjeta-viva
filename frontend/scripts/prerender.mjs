import fs from 'node:fs';
import path from 'node:path';
import { render } from '../dist-server/entry-server.js';

const dist = path.resolve('dist');
const base = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const site = 'https://tarjetas.pruebapublica.com';
const routes = [
  { path: '/', file: 'index.html', title: 'Tarjeta Viva · Tarjetas digitales con QR', description: 'Crea una tarjeta digital con QR en segundos. Sin apps. Sin cuenta.', canonical: `${site}/` },
  { path: '/privacidad', file: 'privacidad.html', title: 'Privacidad · Tarjeta Viva', description: 'Cómo trata Tarjeta Viva los datos de la tarjeta, la edición privada y las estadísticas agregadas.', canonical: `${site}/privacidad` },
  { path: '/terminos', file: 'terminos.html', title: 'Términos · Tarjeta Viva', description: 'Condiciones de uso de Tarjeta Viva, límites de la tarjeta y responsabilidad del usuario.', canonical: `${site}/terminos` },
  { path: '/precios', file: 'precios.html', title: 'Precios · Tarjeta Viva', description: 'Tarjeta Viva gratis para empezar. Pro en preparación, sin cobros hasta que esté probado.', canonical: `${site}/precios` },
  { path: '/qr', file: 'qr.html', title: 'QR para proyectos personales · Tarjeta Viva', description: 'Un QR estable con una página mínima para tu proyecto personal: portfolio, evento, producto o idea. Sin negocio ni cuenta.', canonical: `${site}/qr` },
  { path: '/ejemplo', file: 'ejemplo.html', title: 'Ejemplo de tarjeta · Tarjeta Viva', description: 'Mira cómo se ve una Tarjeta Viva con identidad, servicios y botones de contacto.', canonical: `${site}/ejemplo` },
  { path: '/eventos', file: 'eventos.html', title: 'Eventos y QR · Tarjeta Viva', description: 'Crea una página de evento con QR y fecha de caducidad. Sin entradas ni control de acceso.', canonical: `${site}/eventos` },
  { path: '/vuelveqr', file: 'vuelveqr.html', title: 'VuelveQR: identifica maletas y objetos con un QR privado', description: 'Identifica maletas, mochilas, bolsos y llaves con VuelveQR. Descarga tu etiqueta QR y recibe avisos sin publicar tus datos personales.', canonical: `${site}/vuelveqr` },
];

function withMeta(html, route) {
  return html
    .replace(/<title>.*?<\/title>/, `<title>${route.title}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${route.description}$2`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${route.canonical}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${route.title}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${route.description}$2`)
    .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${route.canonical}$2`)
    .replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${route.title}$2`)
    .replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${route.description}$2`);
}

for (const route of routes) {
  const body = render(route.path);
  const html = withMeta(base, route).replace('<div id="root"></div>', `<div id="root">${body}</div>`);
  fs.writeFileSync(path.join(dist, route.file), html);
}
console.log('prerender:', routes.map((route) => route.path).join(', '));
