function escapeXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function renderOgSvg(card, template) {
  const bg = template?.background || '#fffdf8';
  const text = template?.text_color || '#1e292d';
  const accent = template?.accent || '#123c46';
  const name = escapeXml(card.name);
  const subtitle = escapeXml([card.role, card.company].filter(Boolean).join(' · ') || 'Tarjeta digital');
  const url = escapeXml(card.public_url.replace(/^https?:\/\//, ''));
  const nameSize = card.name.length > 26 ? 54 : card.name.length > 18 ? 64 : 78;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="${name} · Tarjeta Viva">
  <rect width="1200" height="630" fill="${bg}"/>
  <rect x="70" y="70" width="12" height="490" rx="6" fill="${accent}"/>
  <text x="125" y="126" font-family="Georgia,serif" font-size="18" letter-spacing="4" fill="${text}" opacity=".55">TARJETA VIVA</text>
  <text x="122" y="285" font-family="Georgia,serif" font-size="${nameSize}" font-weight="700" fill="${text}">${name}</text>
  <text x="125" y="345" font-family="Arial,sans-serif" font-size="28" fill="${text}" opacity=".72">${subtitle}</text>
  <line x1="125" y1="410" x2="1080" y2="410" stroke="${text}" stroke-opacity=".18"/>
  <text x="125" y="480" font-family="Arial,sans-serif" font-size="20" fill="${text}" opacity=".55">${url}</text>
  <text x="1075" y="545" text-anchor="end" font-family="Arial,sans-serif" font-size="16" letter-spacing="2" fill="${accent}">UNA TARJETA DIGITAL · UN GESTO</text>
</svg>`;
}

module.exports = { renderOgSvg };
