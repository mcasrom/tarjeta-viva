function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function injectMeta(html, meta) {
  const tags = [
    `<meta name="description" content="${escapeHtml(meta.description)}">`,
    `<meta name="robots" content="${escapeHtml(meta.robots || 'index,follow')}">`,
    `<meta property="og:type" content="${escapeHtml(meta.ogType || 'profile')}">`,
    `<meta property="og:site_name" content="Tarjeta Viva">`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}">`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}">`,
    `<meta property="og:url" content="${escapeHtml(meta.url)}">`,
    `<meta property="og:image" content="${escapeHtml(meta.image)}">`,
    `<meta property="og:image:width" content="${escapeHtml(meta.imageWidth || 1200)}">`,
    `<meta property="og:image:height" content="${escapeHtml(meta.imageHeight || 630)}">`,
    `<meta property="og:image:alt" content="${escapeHtml(meta.title)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}">`,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}">`,
    `<meta name="twitter:image" content="${escapeHtml(meta.image)}">`,
    `<link rel="canonical" href="${escapeHtml(meta.url)}">`,
    ...(meta.alternates || []).map((a) => `<link rel="alternate" hreflang="${escapeHtml(a.hreflang)}" href="${escapeHtml(a.href)}">`),
  ].join('\n    ');
  const jsonLd = meta.jsonLd
    ? `<script type="application/ld+json">${JSON.stringify(meta.jsonLd).replaceAll('<', '\\u003c')}</script>`
    : '';
  const withLang = meta.lang ? html.replace(/<html\s+lang="[^"]*"/i, `<html lang="${escapeHtml(meta.lang)}"`) : html;
  const clean = withLang
    .replace(/<script\s+type="application\/ld\+json">[\s\S]*?<\/script>\s*/gi, meta.jsonLd ? '' : '$&')
    .replace(/<meta\s+(?:name|property)="(?:description|robots|og:[^"]+|twitter:[^"]+)"[^>]*>\s*/gi, '')
    .replace(/<link\s+rel="canonical"[^>]*>\s*/gi, '')
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(meta.title)}</title>`);
  return clean.replace('</head>', `    ${tags}${jsonLd ? `\n    ${jsonLd}` : ''}\n  </head>`);
}

module.exports = { escapeHtml, injectMeta };
