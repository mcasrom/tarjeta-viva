const configured = import.meta.env.VITE_API_URL?.trim();
const API_BASE = configured || (import.meta.env.DEV ? 'http://127.0.0.1:3040' : '');

function url(path) {
  return `${API_BASE}${path}`;
}

async function request(path, options = {}) {
  const response = await fetch(url(path), {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || 'No se pudo completar la operación');
  }
  return payload;
}

export function normalizeCard(payload) {
  const raw = payload?.data ?? payload;
  const data = raw?.data ?? raw;
  return {
    id: raw.id ?? data.id,
    public_url: raw.public_url ?? data.public_url,
    qr_url: raw.qr_url ?? data.qr_url,
    template: raw.template ?? raw.template_id ?? data.template ?? data.template_id ?? 'minimal',
    is_premium: Boolean(raw.is_premium ?? data.is_premium ?? false),
    name: data.name ?? raw.name ?? '',
    company: data.company ?? raw.company ?? '',
    role: data.role ?? data.title ?? raw.role ?? raw.title ?? '',
    phone: data.phone ?? raw.phone ?? '',
    email: data.email ?? raw.email ?? '',
    website: data.website ?? raw.website ?? '',
    socials: data.socials ?? raw.socials ?? {},
    created_at: raw.created_at ?? data.created_at,
  };
}

export async function getTemplates() {
  const payload = await request('/api/templates');
  return (payload.data || []).map((template) => ({ ...template, is_premium: Boolean(template.is_premium) }));
}

export async function createCard(form) {
  const payload = await request('/api/cards', {
    method: 'POST',
    body: JSON.stringify(form),
  });
  return normalizeCard(payload);
}

export async function getCard(id, { countView = true } = {}) {
  const suffix = countView ? '' : '?count=0';
  const payload = await request(`/api/cards/${encodeURIComponent(id)}${suffix}`);
  return normalizeCard(payload);
}

export async function getStats(id) {
  const payload = await request(`/api/cards/${encodeURIComponent(id)}/stats`);
  return payload.data;
}

export function qrUrl(card) {
  return url(`/api/cards/${encodeURIComponent(card?.id || '')}/qr.png`);
}

export function publicUrl(card) {
  return `${window.location.origin}/tarjeta/${encodeURIComponent(card?.id || '')}`;
}
