const { z } = require('zod');

const socialSchema = z.object({
  linkedin: z.string().trim().max(300).optional().default(''),
  x: z.string().trim().max(300).optional().default(''),
  instagram: z.string().trim().max(300).optional().default(''),
  github: z.string().trim().max(300).optional().default(''),
  facebook: z.string().trim().max(300).optional().default(''),
  tiktok: z.string().trim().max(300).optional().default(''),
}).default({});

const cardSchema = z.object({
  name: z.string().trim().min(2, 'Nombre demasiado corto').max(80),
  company: z.string().trim().max(120).optional().default(''),
  role: z.string().trim().max(120).optional().default(''),
  phone: z.string().trim().max(40).optional().default(''),
  email: z.string().trim().email('Email no válido').max(160).optional().or(z.literal('')),
  website: z.string().trim().max(300).optional().default(''),
  socials: socialSchema,
  template: z.string().trim().min(1).max(40).default('minimal'),
  premium: z.boolean().optional().default(false),
}).refine((data) => Boolean(data.email || data.phone || data.website), {
  message: 'Añade al menos email, teléfono o web',
  path: ['email'],
});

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
      Object.entries(data.socials).map(([key, value]) => [key, value ? normalizeUrl(value) : ''])
    );
    return {
      ok: true,
      data: { ...data, website: normalizeUrl(data.website), socials },
    };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

module.exports = { normalizeCard, normalizeUrl };
