const configured = import.meta.env.VITE_API_URL?.trim();
const API_BASE = configured || (import.meta.env.DEV ? 'http://127.0.0.1:3040' : '');

function url(path) {
  return `${API_BASE}${path}`;
}

async function request(path, options = {}) {
  const isForm = options.body instanceof FormData;
  const response = await fetch(url(path), {
    ...options,
    headers: isForm ? { ...(options.headers || {}) } : { 'Content-Type': 'application/json', ...(options.headers || {}) },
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
    indexable: Boolean(raw.indexable ?? data.indexable ?? false),
    edit_url: raw.edit_url ?? data.edit_url,
    recovery_code: raw.recovery_code ?? data.recovery_code,
    name: data.name ?? raw.name ?? '',
    company: data.company ?? raw.company ?? '',
    role: data.role ?? data.title ?? raw.role ?? raw.title ?? '',
    specialty: data.specialty ?? raw.specialty ?? '',
    description: data.description ?? raw.description ?? '',
    location: data.location ?? raw.location ?? '',
    hours: data.hours ?? raw.hours ?? '',
    services: data.services ?? raw.services ?? '',
    photo_url: data.photo_url ?? raw.photo_url ?? '',
    logo_url: data.logo_url ?? raw.logo_url ?? '',
    phone: data.phone ?? raw.phone ?? '',
    email: data.email ?? raw.email ?? '',
    website: data.website ?? raw.website ?? '',
    note: data.note ?? raw.note ?? '',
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

export async function createEvent(form) {
  const payload = await request('/api/events', { method: 'POST', body: JSON.stringify(form) });
  return { ...payload.data, edit_url: payload.data?.edit_url };
}

export async function getEvent(id, { countView = true } = {}) {
  const payload = await request(`/api/events/${encodeURIComponent(id)}${countView ? '' : '?count=0'}`);
  return payload.data;
}

export async function updateEvent(id, token, form) {
  const payload = await request(`/api/events/${encodeURIComponent(id)}`, {
    method: 'PATCH', headers: { 'X-Edit-Token': token }, body: JSON.stringify(form),
  });
  return payload.data;
}

export async function deleteEvent(id, token) {
  await request(`/api/events/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { 'X-Edit-Token': token } });
}

export async function getEventStats(id, token) {
  const payload = await request(`/api/events/${encodeURIComponent(id)}/stats`, { headers: { 'X-Edit-Token': token } });
  return payload.data;
}

export function eventQrUrl(event) {
  return url(`/api/events/${encodeURIComponent(event?.id || '')}/qr.png`);
}

export function eventIcsUrl(event) {
  return url(`/api/events/${encodeURIComponent(event?.id || '')}/ics`);
}

export function eventQrSvgUrl(event) {
  return url(`/api/events/${encodeURIComponent(event?.id || '')}/qr.svg`);
}

export async function getConfig() {
  const payload = await request('/api/config');
  return payload.data;
}

export async function createCheckout(id, token) {
  const payload = await request(`/api/cards/${encodeURIComponent(id)}/checkout`, {
    method: 'POST',
    headers: { 'X-Edit-Token': token },
  });
  return payload.data;
}

export async function getStats(id, token) {
  const payload = await request(`/api/cards/${encodeURIComponent(id)}/stats`, {
    headers: { 'X-Edit-Token': token },
  });
  return payload.data;
}

export async function uploadCardImage(id, token, kind, file) {
  const body = new FormData();
  body.append('kind', kind);
  body.append('image', file);
  const response = await fetch(url(`/api/cards/${encodeURIComponent(id)}/image`), {
    method: 'POST',
    headers: { 'X-Edit-Token': token },
    body,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || 'No se pudo subir la imagen');
  return payload.data;
}

export async function requestEmailRecovery(email) {
  const payload = await request('/api/cards/recover/request', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
  return payload;
}

export async function confirmEmailRecovery(token) {
  const payload = await request('/api/cards/recover/confirm', {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
  return payload.data;
}

export async function recoverCard(id, code) {
  const payload = await request(`/api/cards/${encodeURIComponent(id)}/recover`, {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
  return payload.data;
}

export async function updateCard(id, token, form) {
  const payload = await request(`/api/cards/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'X-Edit-Token': token },
    body: JSON.stringify(form),
  });
  return normalizeCard(payload);
}

export async function deleteCard(id, token) {
  await request(`/api/cards/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'X-Edit-Token': token },
  });
}

export async function exportCard(id, token) {
  const payload = await request(`/api/cards/${encodeURIComponent(id)}/export`, {
    headers: { 'X-Edit-Token': token },
  });
  return payload.data;
}

export function trackClick(id, channel) {
  const body = JSON.stringify({ channel });
  if (navigator.sendBeacon) {
    navigator.sendBeacon(url(`/api/cards/${encodeURIComponent(id)}/click`), new Blob([body], { type: 'application/json' }));
    return;
  }
  fetch(url(`/api/cards/${encodeURIComponent(id)}/click`), {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true,
  }).catch(() => {});
}

export function qrUrl(card) {
  return url(`/api/cards/${encodeURIComponent(card?.id || '')}/qr.png`);
}

export function qrSvgUrl(card) {
  return url(`/api/cards/${encodeURIComponent(card?.id || '')}/qr.svg`);
}

export function vcfUrl(card) {
  return url(`/api/cards/${encodeURIComponent(card?.id || '')}/vcf`);
}


export function publicUrl(card) {
  return `${window.location.origin}/tarjeta/${encodeURIComponent(card?.id || '')}`;
}

export async function requestCardList(email) {
  const payload = await request('/api/cards/mine/request', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
  return payload;
}

export async function getMine(manageToken) {
  const payload = await request('/api/mine', { headers: { 'X-Manage-Token': manageToken } });
  return payload.data;
}

export async function restoreMineSpecial(manageToken, id) {
  const payload = await request('/api/mine/restore', {
    method: 'POST',
    headers: { 'X-Manage-Token': manageToken },
    body: JSON.stringify({ id }),
  });
  return payload.data;
}

export async function deleteMine(manageToken, { cards = [], vuelveqr = [], special = [] }) {
  const payload = await request('/api/mine/delete', {
    method: 'POST',
    headers: { 'X-Manage-Token': manageToken },
    body: JSON.stringify({ cards, vuelveqr, special }),
  });
  return payload.data;
}

export async function updateMineNote(manageToken, { type, id, note }) {
  const payload = await request('/api/mine/note', {
    method: 'PATCH',
    headers: { 'X-Manage-Token': manageToken },
    body: JSON.stringify({ type, id, note }),
  });
  return payload.data;
}

export async function setMineActive(manageToken, id, active) {
  const payload = await request('/api/mine/active', {
    method: 'PATCH',
    headers: { 'X-Manage-Token': manageToken },
    body: JSON.stringify({ id, active }),
  });
  return payload.data;
}

export async function confirmCardList(token) {
  const payload = await request('/api/cards/mine/confirm', {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
  return payload.data;
}

export async function requestVuelveQRManage(email) {
  return request('/api/vuelveqr/manage/request', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function rotateVuelveQR(id, token) {
  const payload = await request(`/api/vuelveqr/${encodeURIComponent(id)}/rotate`, {
    method: 'POST',
    headers: { 'X-Edit-Token': token },
  });
  return payload.data;
}

export async function joinVuelveQRPlus({ email, interest }) {
  return request('/api/vuelveqr/plus-waitlist', {
    method: 'POST',
    body: JSON.stringify({ email, interest, consent: true, source: 'vuelveqr' }),
  });
}

export async function createVuelveQR(form) {
  const payload = await request('/api/vuelveqr', { method: 'POST', body: JSON.stringify(form) });
  return payload;
}

export async function activateVuelveQR(token) {
  const payload = await request('/api/vuelveqr/activate', { method: 'POST', body: JSON.stringify({ token }) });
  return payload.data;
}

export async function getVuelveQRPublic(id) {
  const payload = await request(`/api/vuelveqr/${encodeURIComponent(id)}/public`);
  return payload.data;
}

export async function getVuelveQROwner(id, token) {
  const payload = await request(`/api/vuelveqr/${encodeURIComponent(id)}`, { headers: { 'X-Edit-Token': token } });
  return payload.data;
}

export async function updateVuelveQR(id, token, form) {
  const payload = await request(`/api/vuelveqr/${encodeURIComponent(id)}`, {
    method: 'PATCH', headers: { 'X-Edit-Token': token }, body: JSON.stringify(form),
  });
  return payload.data;
}

export async function deleteVuelveQR(id, token) {
  await request(`/api/vuelveqr/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { 'X-Edit-Token': token } });
}

export async function sendVuelveQRMessage(id, form, photoFile = null) {
  const body = new FormData();
  Object.entries(form).forEach(([key, value]) => {
    if (value !== undefined && value !== null) body.append(key, typeof value === 'boolean' ? String(value) : String(value));
  });
  if (photoFile) body.append('photo', photoFile);
  const payload = await request(`/api/vuelveqr/${encodeURIComponent(id)}/message`, { method: 'POST', body });
  return payload;
}

export async function getSpecialTemplates() {
  const payload = await request('/api/especial/templates');
  return payload.data;
}

export async function createSpecialCard(form, imageFile = null, albumFiles = [], attachmentFile = null) {
  const body = new FormData();
  Object.entries(form).forEach(([key, value]) => {
    if (value !== undefined && value !== null) body.append(key, typeof value === 'object' ? JSON.stringify(value) : String(value));
  });
  if (imageFile) body.append('image', imageFile);
  for (const file of albumFiles || []) body.append('album', file);
  if (attachmentFile) body.append('attachment', attachmentFile);
  const payload = await request('/api/especial', { method: 'POST', body });
  return payload.data;
}

export async function getSpecialCard(id) {
  const payload = await request(`/api/especial/${encodeURIComponent(id)}`);
  return payload.data;
}

export async function getSpecialOwner(id, token) {
  const payload = await request(`/api/especial/${encodeURIComponent(id)}/manage`, { headers: { 'X-Edit-Token': token } });
  return payload.data;
}

export async function deleteSpecialCard(id, token) {
  await request(`/api/especial/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { 'X-Edit-Token': token } });
}

export function specialCardPngUrl(id) { return url(`/api/especial/${encodeURIComponent(id)}/card.png`); }
export function specialQrUrl(id) { return url(`/api/especial/${encodeURIComponent(id)}/qr.png`); }

export async function updateSpecialCard(id, token, form, imageFile = null, albumFiles = [], attachmentFile = null, removeAttachment = false) {
  const body = new FormData();
  Object.entries(form).forEach(([key, value]) => {
    if (value !== undefined && value !== null) body.append(key, typeof value === 'object' ? JSON.stringify(value) : String(value));
  });
  if (imageFile) body.append('image', imageFile);
  for (const file of albumFiles || []) body.append('album', file);
  if (attachmentFile) body.append('attachment', attachmentFile);
  if (removeAttachment && !attachmentFile) body.append('remove_attachment', 'true');
  const payload = await request(`/api/especial/${encodeURIComponent(id)}`, { method: 'PATCH', headers: { 'X-Edit-Token': token }, body });
  return payload.data;
}

export async function recoverSpecial(email) {
  return request('/api/especial/recovery', { method: 'POST', body: JSON.stringify({ email }) });
}
