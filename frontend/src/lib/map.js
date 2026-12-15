export function isMapUrl(value) {
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol)) return false;
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'maps.app.goo.gl' || host === 'maps.apple.com' || host === 'openstreetmap.org') return true;
    if (host === 'goo.gl' && url.pathname.startsWith('/maps')) return true;
    return /(^|\.)google\.[a-z.]+$/.test(host) && (host.startsWith('maps.') || url.pathname.startsWith('/maps'));
  } catch {
    return false;
  }
}
