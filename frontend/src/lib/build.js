export const BUILD_DATE = typeof __BUILD_DATE__ === 'string' ? __BUILD_DATE__ : new Date().toISOString();
export const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '0.2.11';

export function formatBuildDate(locale = 'es-ES') {
  return new Date(BUILD_DATE).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
}
