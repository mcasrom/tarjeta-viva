import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deleteCard, exportCard, getTemplates, publicUrl, updateCard, uploadCardImage } from '../lib/api';
import { editToken as readEditToken, tokenFromHash } from '../lib/edit';
import CardPreview from '../components/CardPreview';
import Layout from '../components/Layout';

const SOCIALS = ['linkedin', 'x', 'instagram', 'github', 'facebook', 'tiktok'];

export default function EditCard() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [token] = useState(() => tokenFromHash() || readEditToken({ id }));
  const [templates, setTemplates] = useState([]);
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState('');

  useEffect(() => {
    if (!token) { setError('Falta el enlace privado de edición.'); return; }
    Promise.all([exportCard(id, token), getTemplates()])
      .then(([card, list]) => {
        setTemplates(list);
        setForm({
          name: card.name, company: card.company, role: card.role, specialty: card.specialty || '',
          description: card.description || '', location: card.location || '', hours: card.hours || '',
          services: card.services || '', photo_url: card.photo_url || '', logo_url: card.logo_url || '', phone: card.phone, email: card.email, website: card.website, note: card.note || '',
          socials: { linkedin: '', x: '', instagram: '', github: '', facebook: '', tiktok: '', ...(card.socials || {}) },
          template: card.template, premium: card.is_premium, indexable: Boolean(card.indexable),
        });
      })
      .catch((err) => setError(err.message));
  }, [id, token]);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }
  function updateSocial(field, value) {
    setForm((current) => ({ ...current, socials: { ...current.socials, [field]: value } }));
  }
  async function save(event) {
    event.preventDefault();
    setError(''); setNotice(''); setSaving(true);
    try {
      const card = await updateCard(id, token, form);
      setForm((current) => ({ ...current, ...card, premium: card.is_premium }));
      setNotice('Cambios guardados. El QR no cambia.');
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }
  async function remove() {
    if (!window.confirm('¿Eliminar esta tarjeta definitivamente? El QR dejará de funcionar.')) return;
    try {
      await deleteCard(id, token);
      navigate('/');
    } catch (err) { setError(err.message); }
  }
  async function uploadImage(kind, file) {
    if (!file) return;
    setUploading(kind); setError('');
    try {
      const result = await uploadCardImage(id, token, kind, file);
      update(kind === 'logo' ? 'logo_url' : 'photo_url', result.url);
      setNotice(`${kind === 'logo' ? 'Logo' : 'Foto'} subido.`);
    } catch (err) { setError(err.message); }
    finally { setUploading(''); }
  }

  async function downloadExport() {
    try {
      const card = await exportCard(id, token);
      const blob = new Blob([JSON.stringify({ data: card }, null, 2)], { type: 'application/json' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `tarjeta-viva-${id}.json`;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (err) { setError(err.message); }
  }

  if (error && !form) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20"><p className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p><Link className="mt-5 inline-block text-sm underline" to="/">Volver</Link></div></Layout>;
  if (!form) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20 text-sm text-ink/60">Abriendo editor…</div></Layout>;

  return (
    <Layout compact>
      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[1.05fr_.95fr] lg:gap-16 lg:py-16">
        <div>
          <p className="mb-4 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.22em] text-clay"><span className="h-px w-8 bg-clay" />Edición privada</p>
          <h1 className="max-w-xl font-display text-5xl leading-[0.98] tracking-[-0.04em] sm:text-6xl">Cambia lo que quieras, sin cambiar el QR.</h1>
          <p className="mt-5 max-w-lg text-[15px] leading-7 text-ink/70">Este enlace es privado. Cualquiera que lo tenga puede editar la tarjeta; no lo compartas como si fuera la tarjeta pública.</p>
          <div className="mt-7 max-w-sm"><CardPreview card={form} template={form.template} /></div>
          <div className="mt-6 flex flex-wrap gap-4 text-xs">
            <a className="underline underline-offset-4 hover:text-clay" href={publicUrl({ id })} target="_blank" rel="noreferrer">Ver tarjeta pública</a>
            <a className="underline underline-offset-4 hover:text-clay" href={`/mis-estadisticas/${id}#${token}`}>Estadísticas</a>
            <button className="underline underline-offset-4 hover:text-clay" type="button" onClick={downloadExport}>Exportar JSON</button>
          </div>
        </div>

        <div className="rounded-2xl bg-white/55 p-4 shadow-[0_18px_60px_rgba(16,42,47,0.08)] ring-1 ring-ink/8 sm:p-6">
          <form onSubmit={save} className="space-y-5">
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="name">Nombre *</label><input id="name" required minLength={2} maxLength={80} value={form.name} onChange={(e) => update('name', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="company">Empresa</label><input id="company" value={form.company} onChange={(e) => update('company', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" /></div>
              <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="role">Cargo</label><input id="role" value={form.role} onChange={(e) => update('role', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" /></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-[1.65fr_1fr]">
              <div className="min-w-0"><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="email">Email *</label><input id="email" type="email" required value={form.email} onChange={(e) => update('email', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" /></div>
              <div className="min-w-0"><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="phone">Teléfono</label><input id="phone" value={form.phone} onChange={(e) => update('phone', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" /></div>
            </div>
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="website">Web</label><input id="website" value={form.website} onChange={(e) => update('website', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" /></div>
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="note">Nota privada</label><input id="note" maxLength={160} value={form.note} onChange={(e) => update('note', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="Ej. QR para mi esposa" /><p className="mt-1 text-[10px] leading-4 text-ink/50">No se publica. Solo aparece en Mis tarjetas.</p></div>
            <details className="rounded-xl border border-ink/10 bg-paper/60 p-4" open>
              <summary className="cursor-pointer text-xs font-semibold text-ink/70">Perfil profesional (opcional)</summary>
              <div className="mt-4 space-y-3">
                <div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/50" htmlFor="specialty">Especialidad</label><input id="specialty" value={form.specialty} onChange={(e) => update('specialty', e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" /></div>
                <div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/50" htmlFor="description">Descripción</label><textarea id="description" rows={3} maxLength={600} value={form.description} onChange={(e) => update('description', e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" /></div>
                <div className="grid gap-3 sm:grid-cols-2"><div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/50" htmlFor="location">Localización</label><input id="location" value={form.location} onChange={(e) => update('location', e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" /></div><div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/50" htmlFor="hours">Horario</label><input id="hours" value={form.hours} onChange={(e) => update('hours', e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" /></div></div>
                <div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/50" htmlFor="services">Servicios</label><textarea id="services" rows={3} maxLength={1000} value={form.services} onChange={(e) => update('services', e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" /></div>
                <div className="grid gap-3 sm:grid-cols-2"><div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/50" htmlFor="logo_url">Logo (URL)</label><input id="logo_url" value={form.logo_url} onChange={(e) => update('logo_url', e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" /><label className="mt-2 block cursor-pointer text-[10px] text-ink/50 underline underline-offset-4 hover:text-clay">o subir archivo<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => uploadImage('logo', e.target.files?.[0])} /></label>{uploading === 'logo' && <span className="ml-2 text-[10px] text-ink/40">subiendo…</span>}</div><div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/50" htmlFor="photo_url">Foto (URL)</label><input id="photo_url" value={form.photo_url} onChange={(e) => update('photo_url', e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" /><label className="mt-2 block cursor-pointer text-[10px] text-ink/50 underline underline-offset-4 hover:text-clay">o subir archivo<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => uploadImage('photo', e.target.files?.[0])} /></label>{uploading === 'photo' && <span className="ml-2 text-[10px] text-ink/40">subiendo…</span>}</div></div>
              </div>
            </details>
            <div className="grid gap-3 sm:grid-cols-2">
              {SOCIALS.map((key) => <div key={key}><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/50" htmlFor={`social-${key}`}>{key}</label><input id={`social-${key}`} value={form.socials[key] || ''} onChange={(e) => updateSocial(key, e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" placeholder="usuario o enlace" /></div>)}
            </div>
            <div>
              <span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60">Plantilla</span>
              <div className="grid gap-2 sm:grid-cols-2">
                {templates.map((template) => {
                  const disabled = template.is_premium && !form.premium;
                  return <button key={template.id} type="button" disabled={disabled} onClick={() => update('template', template.id)} className={`rounded-xl border p-3 text-left transition ${form.template === template.id ? 'border-clay ring-2 ring-clay/20' : 'border-ink/10'} ${disabled ? 'cursor-not-allowed opacity-45' : 'hover:border-ink/30'}`} style={{ background: template.background, color: template.text_color }}><span className="block text-sm font-semibold">{template.name}</span><span className="mt-1 block text-[10px] opacity-70">{template.description}</span></button>;
                })}
              </div>
            </div>
            <label className="flex items-start gap-3 rounded-xl border border-ink/10 bg-paper/60 p-4 text-xs leading-5 text-ink/65">
              <input type="checkbox" checked={form.indexable} onChange={(e) => update('indexable', e.target.checked)} className="mt-0.5 accent-[#c96f4a]" />
              <span><strong className="text-ink">Permitir indexación en buscadores</strong><br />Por defecto la tarjeta lleva <code>noindex</code>. Si lo activas, teléfono, email y web podrán aparecer en Google y entrarán en el sitemap.</span>
            </label>
            {notice && <p className="rounded-lg bg-moss/10 px-3 py-2 text-xs text-ink/70">{notice}</p>}
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}
            <button disabled={saving} className="w-full rounded-xl bg-ink px-5 py-4 text-sm font-bold text-paper transition hover:bg-clay disabled:opacity-60">{saving ? 'Guardando…' : 'Guardar cambios'}</button>
            <div className="flex justify-between gap-3 text-xs"><button type="button" onClick={remove} className="text-red-700 underline underline-offset-4">Eliminar tarjeta</button><Link to="/" className="text-ink/50 underline underline-offset-4">Volver</Link></div>
          </form>
        </div>
      </section>
    </Layout>
  );
}
