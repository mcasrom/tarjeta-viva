const sharp = require('sharp');
const { generateQrPng } = require('./qr');
const { SPECIAL_TEMPLATES } = require('./special');

function xml(value) {
  return String(value || '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function lines(value, maxChars, maxLines) {
  const words = String(value || '').trim().split(/\s+/).filter(Boolean);
  const out = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > maxChars && line) { out.push(line); line = word; } else line = next;
    if (out.length >= maxLines) break;
  }
  if (line && out.length < maxLines) out.push(line);
  return out;
}

async function specialCardPng(row, baseUrl) {
  const template = SPECIAL_TEMPLATES.find((item) => item.id === row.template) || SPECIAL_TEMPLATES[0];
  const bg = template.background, secondary = template.secondary, accent = template.accent, textColor = template.text, soft = template.soft;
  const url = `${baseUrl}/felicitacion/${row.id}`;
  const qr = await generateQrPng(url);
  const qrB64 = qr.toString('base64');
  let image = '';
  let imageData = row.image_data || '';
  if (!imageData) { try { imageData = JSON.parse(row.album || '[]')[0]?.data || ''; } catch { imageData = ''; } }
  if (imageData) {
    const source = Buffer.from(imageData, 'base64');
    const jpeg = await sharp(source).rotate().resize(360, 284, { fit: 'inside', withoutEnlargement: true, background: { r: 255, g: 248, b: 239, alpha: 1 } }).jpeg({ quality: 85 }).toBuffer();
    image = `data:image/jpeg;base64,${jpeg.toString('base64')}`;
  }
  const titleLines = lines(row.title, 23, 2);
  const signature = String(row.signature || '').trim();
  const messageLines = lines(row.message, 37, signature ? 5 : 6);
  const signatureLines = signature ? lines(signature, 32, 1) : [];
  const titleY = 250;
  const messageY = titleY + titleLines.length * 74 + 24;
  const signatureY = messageY + messageLines.length * 47 + 10;
  const text = (items, x, y, size, fill, lineHeight, family, weight = '400', extra = '') => items.map((line, i) => `<text x="${x}" y="${y + i * lineHeight}" text-anchor="middle" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${fill}"${extra}>${xml(line)}</text>`).join('');
  const imageBlock = image
    ? `<rect x="96" y="716" width="376" height="300" rx="18" fill="${textColor}"/><image x="104" y="724" width="360" height="284" preserveAspectRatio="xMidYMid meet" href="${image}"/>`
    : '';
  const qrX = image ? 650 : 390;
  const qrBox = `<rect x="${qrX}" y="716" width="300" height="300" rx="18" fill="#fffdf8"/><image x="${qrX + 18}" y="734" width="264" height="264" href="data:image/png;base64,${qrB64}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="${secondary}"/></linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.1" r="0.8"><stop offset="0" stop-color="${accent}" stop-opacity=".22"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1080" height="1350" fill="url(#bg)"/>
  <rect width="1080" height="1350" fill="url(#glow)"/>
  <rect x="34" y="34" width="1012" height="1282" rx="30" fill="none" stroke="${accent}" stroke-width="2.5"/>
  <rect x="50" y="50" width="980" height="1250" rx="22" fill="none" stroke="${accent}" stroke-opacity=".38" stroke-width="1"/>
  <circle cx="132" cy="122" r="5" fill="${accent}"/><circle cx="948" cy="122" r="5" fill="${accent}"/>
  <text x="540" y="116" text-anchor="middle" font-family="DejaVu Sans, Arial, Helvetica, sans-serif" font-size="22" font-weight="700" letter-spacing="7" fill="${accent}">${xml(template.eyebrow.toUpperCase())}</text>
  ${text(titleLines, 540, titleY, 64, textColor, 74, 'DejaVu Serif, Georgia, serif')}
  ${text(messageLines, 540, messageY, 32, soft, 47, 'DejaVu Sans, Arial, Helvetica, sans-serif')}
  ${text(signatureLines, 540, signatureY, 30, accent, 36, 'DejaVu Serif, Georgia, serif', '400', ' font-style="italic"')}
  ${imageBlock}
  ${qrBox}
  <text x="540" y="1082" text-anchor="middle" font-family="DejaVu Sans, Arial, Helvetica, sans-serif" font-size="22" font-weight="700" letter-spacing="4" fill="${accent}">ESCANEA PARA ABRIR LA FELICITACIÓN</text>
  <text x="540" y="1130" text-anchor="middle" font-family="DejaVu Sans, Arial, Helvetica, sans-serif" font-size="20" fill="${soft}">${xml(url)}</text>
  <text x="540" y="1245" text-anchor="middle" font-family="DejaVu Sans, Arial, Helvetica, sans-serif" font-size="18" letter-spacing="3" fill="${accent}" opacity=".85">TARJETA VIVA · FELICITACIONES</text>
</svg>`;
  return sharp(Buffer.from(svg)).resize(1080, 1350).png({ compressionLevel: 9 }).toBuffer();
}

module.exports = { specialCardPng };
