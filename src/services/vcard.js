function vcardEscape(value) {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function buildVcard(card) {
  const [first, ...rest] = (card.name || '').split(/\s+/);
  const last = rest.join(' ');
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${vcardEscape(card.name)}`,
    `N:${vcardEscape(last)};${vcardEscape(first)};;;`,
  ];
  if (card.company) lines.push(`ORG:${vcardEscape(card.company)}`);
  if (card.role) lines.push(`TITLE:${vcardEscape(card.role)}`);
  if (card.phone) lines.push(`TEL;TYPE=CELL:${vcardEscape(card.phone)}`);
  if (card.email) lines.push(`EMAIL;TYPE=INTERNET:${vcardEscape(card.email)}`);
  if (card.website) lines.push(`URL:${vcardEscape(card.website)}`);
  const socials = card.socials || {};
  for (const [key, value] of Object.entries(socials)) {
    if (value) lines.push(`X-SOCIALPROFILE;TYPE=${vcardEscape(key)}:${vcardEscape(value)}`);
  }
  lines.push(`NOTE:${vcardEscape('Tarjeta Viva · ' + card.public_url)}`);
  lines.push('END:VCARD');
  return `${lines.join('\r\n')}\r\n`;
}

module.exports = { buildVcard, vcardEscape };
