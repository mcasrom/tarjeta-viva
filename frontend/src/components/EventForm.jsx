import { useState } from 'react';
import { Link } from 'react-router-dom';

function localNow(offsetHours = 1) {
  const d = new Date(Date.now() + offsetHours * 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function toLocalInput(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function toIso(value) { return value ? new Date(value).toISOString() : ''; }

export default function EventForm({ initial = null, onSubmit, submitLabel = 'Crear evento', compact = false }) {
  const [form, setForm] = useState(() => ({
    name: initial?.name || '',
    description: initial?.description || '',
    location: initial?.location || '',
    organizer: initial?.organizer || '',
    logo_url: initial?.logo_url || '',
    starts_at: initial ? toLocalInput(initial.starts_at) : localNow(0),
    ends_at: initial ? toLocalInput(initial.ends_at) : localNow(2),
    accept_terms: Boolean(initial),
  }));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  async function submit(event) {
    event.preventDefault(); setError(''); setSaving(true);
    try { await onSubmit({ ...form, starts_at: toIso(form.starts_at), ends_at: toIso(form.ends_at) }); }
    catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/75" htmlFor="event-name">Nombre del evento *</label><input id="event-name" required minLength={2} maxLength={120} value={form.name} onChange={(e) => update('name', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="Seminario de diseño 2027" /></div>
      <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/75" htmlFor="event-description">Descripción</label><textarea id="event-description" rows={3} maxLength={800} value={form.description} onChange={(e) => update('description', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="Qué va a pasar y para quién" /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/75" htmlFor="event-location">Lugar</label><input id="event-location" value={form.location} onChange={(e) => update('location', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="Murcia · Auditorio" /></div>
        <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/75" htmlFor="event-organizer">Organiza</label><input id="event-organizer" value={form.organizer} onChange={(e) => update('organizer', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="Nombre de la entidad" /></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/75" htmlFor="event-start">Empieza *</label><input id="event-start" type="datetime-local" required value={form.starts_at} onChange={(e) => update('starts_at', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" /></div>
        <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/75" htmlFor="event-end">Termina / caduca *</label><input id="event-end" type="datetime-local" required value={form.ends_at} onChange={(e) => update('ends_at', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" /></div>
      </div>
      <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/75" htmlFor="event-logo">Logo (URL, opcional)</label><input id="event-logo" value={form.logo_url} onChange={(e) => update('logo_url', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="https://…/logo.png" /></div>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}
      {!initial && <label className="flex items-start gap-3 rounded-xl border border-clay/25 bg-amber-50/60 p-4 text-xs leading-5 text-ink/75"><input type="checkbox" required checked={form.accept_terms} onChange={(e) => update('accept_terms', e.target.checked)} className="mt-0.5 accent-[#c96f4a]" /><span>He leído y acepto las <Link className="underline underline-offset-4" to="/terminos#eventos">condiciones de eventos</Link>. Entiendo que el QR no es una entrada, no verifica identidad y no sustituye un control de acceso.</span></label>}
      <button disabled={saving} className="w-full rounded-xl bg-ink px-5 py-4 text-sm font-bold text-paper transition hover:bg-clay disabled:opacity-60">{saving ? 'Guardando…' : submitLabel}</button>
      {!compact && <p className="text-center text-[11px] leading-5 text-ink/70">El QR llevará a una página pública del evento. Al terminar la fecha, se mostrará como finalizado.</p>}
    </form>
  );
}
