const { z } = require('zod');

const socialSchema = z.object({
  linkedin: z.string().trim().max(300).optional().default(''),
  x: z.string().trim().max(300).optional().default(''),
  instagram: z.string().trim().max(300).optional().default(''),
  github: z.string().trim().max(300).optional().default(''),
  facebook: z.string().trim().max(300).optional().default(''),
  tiktok: z.string().trim().max(300).optional().default(''),
}).default({});

const SOCIAL_HOSTS = {
  linkedin: 'https://www.linkedin.com/in/',
  x: 'https://x.com/',
  instagram: 'https://www.instagram.com/',
  github: 'https://github.com/',
  facebook: 'https://www.facebook.com/',
  tiktok: 'https://www.tiktok.com/@',
};

const cardSchema = z.object({
  name: z.string().trim().min(2, 'Nombre demasiado corto').max(80),
  company: z.string().trim().max(120).optional().default(''),
  role: z.string().trim().max(120).optional().default(''),
  specialty: z.string().trim().max(120).optional().default(''),
  description: z.string().trim().max(600).optional().default(''),
  location: z.string().trim().max(160).optional().default(''),
  hours: z.string().trim().max(200).optional().default(''),
  services: z.string().trim().max(1000).optional().default(''),
  photo_url: z.string().trim().max(500).optional().default(''),
  logo_url: z.string().trim().max(500).optional().default(''),
  phone: z.string().trim().max(40).optional().default(''),
  email: z.string().trim().email('Email no válido').max(160).optional().or(z.literal('')),
  website: z.string().trim().max(300).optional().default(''),
  socials: socialSchema,
  template: z.string().trim().min(1).max(40).default('minimal'),
  premium: z.boolean().optional().default(false),
  indexable: z.boolean().optional().default(false),
  note: z.string().trim().max(160).optional().default(''),
}).refine((data) => Boolean(data.email || data.phone || data.website), {
  message: 'Añade al menos email, teléfono o web',
  path: ['email'],
});

function normalizeSocial(key, value) {
  if (!value) return '';
  const raw = value.trim();
  if (!raw) return '';
  const host = SOCIAL_HOSTS[key];
  if (!host) return normalizeUrl(raw);
  if (/^https?:\/\//i.test(raw)) {
    const url = new URL(raw);
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Solo se permiten enlaces http/https');
    // Un host sin punto suele ser un usuario escrito sin dominio (p. ej. vijeintel2026).
    if (host && !url.hostname.includes('.') && (url.pathname === '/' || url.pathname === '')) {
      return `${host}${url.hostname.replace(/^@/, '')}`;
    }
    return url.toString();
  }
  if (/^[^\s/]+\.[a-z]{2,}(\/|$)/i.test(raw)) return normalizeUrl(raw);
  const handle = raw.replace(/^@/, '');
  if (!/^[A-Za-z0-9_.-]{1,64}$/.test(handle)) throw new Error('Usuario social no válido');
  return `${host}${handle}`;
}

function normalizePhone(value) {
  if (!value) return '';
  const raw = value.trim();
  if (!raw) return '';
  let digits = raw.replace(/[^\d+]/g, '');
  if (digits.startsWith('00')) digits = `+${digits.slice(2)}`;
  if (digits.startsWith('+')) return `+${digits.slice(1).replace(/\D/g, '')}`;
  digits = digits.replace(/\D/g, '');
  if (/^[679]\d{8}$/.test(digits)) return `+34${digits}`;
  if (/^34\d{9}$/.test(digits)) return `+${digits}`;
  return raw;
}

function normalizeUrl(value) {
  if (!value) return '';
  let candidate = value.trim();
  if (!candidate) return '';
  if (!/^https?:\/\//i.test(candidate)) candidate = `https://${candidate}`;
  let url;
  try { url = new URL(candidate); } catch { throw new Error('URL no válida'); }
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Solo se permiten enlaces http/https');
  return url.toString();
}

function normalizeCard(input) {
  const parsed = cardSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || 'Datos no válidos' };
  }
  const data = parsed.data;
  try {
    const socials = Object.fromEntries(
      Object.entries(data.socials).map(([key, value]) => [key, value ? normalizeSocial(key, value) : ''])
    );
    return {
      ok: true,
      data: {
        ...data,
        phone: normalizePhone(data.phone),
        website: normalizeUrl(data.website),
        photo_url: normalizeUrl(data.photo_url),
        logo_url: normalizeUrl(data.logo_url),
        socials,
      },
    };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

module.exports = { normalizeCard, normalizeUrl, normalizeSocial, normalizePhone };
