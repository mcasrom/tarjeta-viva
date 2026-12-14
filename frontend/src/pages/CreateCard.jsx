import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { createCard, getTemplates } from '../lib/api';
import Layout from '../components/Layout';
import CardPreview from '../components/CardPreview';

const emptyForm = {
  name: '', company: '', role: '', specialty: '', description: '', location: '', hours: '', services: '', photo_url: '', logo_url: '', phone: '', email: '', website: '', note: '',
  socials: { linkedin: '', x: '', instagram: '', github: '', facebook: '', tiktok: '' },
  template: 'minimal',
  premium: false,
};

export default function CreateCard() {
  const [form, setForm] = useState(emptyForm);
  const [templates, setTemplates] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    getTemplates().then(setTemplates).catch(() => setError('No se pudieron cargar las plantillas. ¿Está el backend en marcha?'));
  }, []);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }
  function updateSocial(field, value) {
    setForm((current) => ({ ...current, socials: { ...current.socials, [field]: value } }));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (form.template === 'pro' && !form.premium) {
      setError('Activa la plantilla Pro para continuar.');
      return;
    }
    setSaving(true);
    try {
      const card = await createCard(form);
      navigate(`/exito/${card.id}`, { state: { card } });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Layout compact>
      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[1.05fr_.95fr] lg:gap-16 lg:py-16">
        <div>
          <p className="mb-4 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.22em] text-clay-dark"><span className="h-px w-8 bg-clay" />Tarjeta digital · QR</p>
          <h1 className="max-w-xl font-display text-5xl leading-[0.98] tracking-[-0.04em] sm:text-6xl">Una tarjeta que sigue viva.</h1>
          <p className="mt-5 max-w-lg text-[15px] leading-7 text-ink/70">Rellena tus datos, elige una piel y comparte un enlace. El QR lleva a tu tarjeta pública; puedes descargarlo y llevarlo en el móvil, en la solapa o en la firma.</p>
          <div className="mt-8">
            <p className="mb-3 text-[9px] font-bold uppercase tracking-[0.18em] text-ink/70">Cómo funciona</p>
            <div className="grid gap-3 text-sm text-ink/70 sm:grid-cols-3">
              <div className="border-t border-ink/20 pt-3"><span className="block text-[9px] font-bold tracking-[0.16em] text-clay-dark">01</span><strong className="mt-1 block text-ink">Crea</strong><span className="mt-1 block text-xs leading-5">Rellena y elige piel.</span></div>
              <div className="border-t border-ink/20 pt-3"><span className="block text-[9px] font-bold tracking-[0.16em] text-clay-dark">02</span><strong className="mt-1 block text-ink">Comparte</strong><span className="mt-1 block text-xs leading-5">Enlace o QR.</span></div>
              <div className="border-t border-ink/20 pt-3"><span className="block text-[9px] font-bold tracking-[0.16em] text-clay-dark">03</span><strong className="mt-1 block text-ink">Edita</strong><span className="mt-1 block text-xs leading-5">Sin cambiar el QR.</span></div>
            </div>
          </div>
          <div className="mt-9 max-w-sm">
            <p className="mb-3 text-[9px] font-bold uppercase tracking-[0.18em] text-ink/70">Vista previa en vivo</p>
            <CardPreview card={form} template={form.template} />
            <p className="mt-3 text-xs text-ink/60">¿Quieres ver una tarjeta completa? <Link to="/ejemplo" className="font-semibold text-ink underline decoration-clay/30 underline-offset-4 hover:text-clay-dark">Ver ejemplo →</Link></p>
            <p className="mt-5 text-xs text-ink/50">Sin apps. Sin cuenta para empezar.</p>
            <div className="mt-4 rounded-2xl border border-clay/30 bg-[#fff8eb] p-4 shadow-[0_8px_24px_rgba(16,42,47,.06)]">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-clay/10 text-clay-dark" aria-hidden="true">
                  <svg viewBox="0 0 24 24" className="size-4" fill="currentColor"><path d="M12 2.6l2.8 5.7 6.3.9-4.6 4.4 1.1 6.2L12 17l-5.6 2.8 1.1-6.2L2.9 9.2l6.3-.9L12 2.6z" /></svg>
                </span>
                <div className="min-w-0">
                  <p className="text-[8px] font-bold uppercase tracking-[0.18em] text-clay-dark">Nuevo</p>
                  <p className="mt-1 font-display text-xl leading-none tracking-[-0.03em] text-ink">Tarjeta Viva Especiales</p>
                  <p className="mt-1 text-xs leading-5 text-ink/60">¿Quieres felicitar una ocasión?</p>
                  <Link to="/felicitaciones" className="mt-3 inline-flex items-center gap-2 rounded-xl bg-ink px-3.5 py-2.5 text-xs font-bold text-paper transition hover:bg-clay">Crear felicitación <span aria-hidden="true">→</span></Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white/55 p-4 shadow-[0_18px_60px_rgba(16,42,47,0.08)] ring-1 ring-ink/8 sm:p-6">
          <form onSubmit={submit} className="space-y-5">
            <div>
              <label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/75" htmlFor="name">Nombre *</label>
              <input id="name" required minLength={2} maxLength={80} value={form.name} onChange={(e) => update('name', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none transition focus:border-clay" placeholder="Ana Martín" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/75" htmlFor="company">Empresa</label><input id="company" value={form.company} onChange={(e) => update('company', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none transition focus:border-clay" placeholder="Estudio Norte" /></div>
              <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/75" htmlFor="role">Cargo</label><input id="role" value={form.role} onChange={(e) => update('role', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none transition focus:border-clay" placeholder="Diseñadora" /></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-[1.65fr_1fr]">
              <div className="min-w-0"><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/75" htmlFor="email">Email *</label><input id="email" type="email" required value={form.email} onChange={(e) => update('email', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none transition focus:border-clay" placeholder="ana@estudio.com" /></div>
              <div className="min-w-0"><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/75" htmlFor="phone">Teléfono</label><input id="phone" value={form.phone} onChange={(e) => update('phone', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none transition focus:border-clay" placeholder="+34 600 000 000" /></div>
            </div>
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/75" htmlFor="website">Web</label><input id="website" value={form.website} onChange={(e) => update('website', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none transition focus:border-clay" placeholder="tudominio.com" /></div>
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/75" htmlFor="note">Nota privada</label><input id="note" maxLength={160} value={form.note} onChange={(e) => update('note', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none transition focus:border-clay" placeholder="Ej. QR para mi esposa" /><p className="mt-1 text-[10px] leading-4 text-ink/50">No se publica. Solo aparece en Mis tarjetas.</p></div>

            <details className="rounded-xl border border-ink/10 bg-paper/60 p-4">
              <summary className="cursor-pointer text-xs font-semibold text-ink/70">Perfil profesional (opcional)</summary>
              <div className="mt-4 space-y-3">
                <div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/70" htmlFor="specialty">Especialidad</label><input id="specialty" value={form.specialty} onChange={(e) => update('specialty', e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" placeholder="Electricidad industrial" /></div>
                <div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/70" htmlFor="description">Descripción breve</label><textarea id="description" rows={3} maxLength={600} value={form.description} onChange={(e) => update('description', e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" placeholder="Qué haces y para quién" /></div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/70" htmlFor="location">Localización</label><input id="location" value={form.location} onChange={(e) => update('location', e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" placeholder="Murcia" /></div>
                  <div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/70" htmlFor="hours">Horario</label><input id="hours" value={form.hours} onChange={(e) => update('hours', e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" placeholder="L–V · 9–18 h" /></div>
                </div>
                <div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/70" htmlFor="services">Servicios</label><textarea id="services" rows={3} maxLength={1000} value={form.services} onChange={(e) => update('services', e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" placeholder="Un servicio por línea" /></div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/70" htmlFor="logo_url">Logo (URL)</label><input id="logo_url" value={form.logo_url} onChange={(e) => update('logo_url', e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" placeholder="https://…/logo.png" /></div>
                  <div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/70" htmlFor="photo_url">Foto (URL)</label><input id="photo_url" value={form.photo_url} onChange={(e) => update('photo_url', e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" placeholder="https://…/foto.jpg" /></div>
                </div>
              </div>
            </details>

            <details className="rounded-xl border border-ink/10 bg-paper/60 p-4">
              <summary className="cursor-pointer text-xs font-semibold text-ink/70">Añadir redes sociales</summary>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {['linkedin', 'x', 'instagram', 'github', 'facebook', 'tiktok'].map((key) => (
                  <div key={key}><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/70" htmlFor={`social-${key}`}>{key}</label><input id={`social-${key}`} value={form.socials[key]} onChange={(e) => updateSocial(key, e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" placeholder="usuario o enlace" /></div>
                ))}
              </div>
            </details>

            <div>
              <span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/75">Plantilla</span>
              <div className="grid gap-2 sm:grid-cols-3">
                {templates.filter((template) => !template.is_premium).map((template) => {
                  const selected = form.template === template.id;
                  return (
                    <button key={template.id} type="button" onClick={() => setForm((current) => ({ ...current, template: template.id, premium: template.is_premium ? current.premium : false }))} aria-pressed={selected} className={`relative rounded-xl border p-3 text-left transition ${selected ? 'border-clay ring-2 ring-clay/20' : 'border-ink/10 hover:border-ink/30'}`} style={{ background: template.background, color: template.text_color }}>
                      {template.is_premium && <span className="absolute right-2 top-2 rounded-full bg-clay px-2 py-1 text-[8px] font-bold uppercase tracking-[0.12em] text-white">Pro</span>}
                      <div className="mb-3 rounded-md border p-2" style={{ borderColor: `${template.text_color}25`, background: template.background }}>
                        <span className="block h-1 w-6 rounded-full" style={{ background: template.accent }} />
                        <span className="mt-2 block h-1.5 w-3/4 rounded-full opacity-25" style={{ background: template.text_color }} />
                        <span className="mt-1 block h-1 w-1/2 rounded-full opacity-15" style={{ background: template.text_color }} />
                      </div>
                      <span className="block text-sm font-semibold">{template.name}</span>
                      <span className="mt-1 block text-[10px] leading-4 opacity-70">{template.description}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-[11px] leading-5 text-ink/70">La plantilla Pro y la retirada de marca se activan después del pago desde tu tarjeta.</p>
            </div>

            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}
            <button disabled={saving} className="w-full rounded-xl bg-ink px-5 py-4 text-sm font-bold text-paper transition hover:bg-clay disabled:cursor-wait disabled:opacity-60">{saving ? 'Creando tarjeta…' : 'Crear mi tarjeta'}</button>
            <p className="text-center text-[10px] leading-4 text-ink/70">Al crearla, la tarjeta será pública. Podrás descargar el QR en el siguiente paso.</p>
          </form>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-5 pb-12 sm:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          <article className="rounded-2xl border border-ink/10 bg-white/55 p-5 sm:p-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-clay-dark">Del móvil al negocio</p>
            <h2 className="mt-2 font-display text-2xl leading-tight tracking-[-0.03em]">¿También necesitas una ficha para tu negocio?</h2>
            <p className="mt-2 text-xs leading-5 text-ink/65">Negocio Visible prepara la ficha, el QR y el cartel. Hay 5 fichas de lanzamiento sin coste de alta hasta el 10 de enero; después, plan o despublicar.</p>
            <a className="mt-4 inline-block text-xs font-bold underline decoration-clay/40 underline-offset-4 hover:text-clay" href="https://negocio.pruebapublica.com/alta/?utm_source=tarjeta-viva&amp;utm_medium=cross-sell&amp;utm_campaign=negocio-lanzamiento-2026">Ver Negocio Visible ↗</a>
          </article>
          <article className="rounded-2xl border border-ink/10 bg-white/55 p-5 sm:p-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-clay-dark">Dominio y confianza</p>
            <h2 className="mt-2 font-display text-2xl leading-tight tracking-[-0.03em]">¿Quieres revisar tu dominio?</h2>
            <p className="mt-2 text-xs leading-5 text-ink/65">Revisa gratis HTTPS, certificado, cabeceras, DNS y correo. La revisión externa ya está disponible; la vigilancia se contrata aparte.</p>
            <a className="mt-4 inline-block text-xs font-bold underline decoration-clay/40 underline-offset-4 hover:text-clay" href="https://soluciones.pruebapublica.com/proteccion-digital.html?utm_source=tarjeta-viva&amp;utm_medium=cross-sell&amp;utm_campaign=proteccion-check-2026#comprobar">Comprobar mi web ↗</a>
          </article>
          <article className="rounded-2xl border border-clay/20 bg-amber-50/60 p-5 sm:p-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-clay-dark">Objetos perdidos</p>
            <h2 className="mt-2 font-display text-2xl leading-tight tracking-[-0.03em]">Si pierdes algo, que pueda volver.</h2>
            <p className="mt-2 text-xs leading-5 text-ink/65">VuelveQR identifica maletas, mochilas o llaves con un QR privado. Quien lo encuentre puede avisarte sin ver tu email ni tu teléfono.</p>
            <Link to="/vuelveqr" className="mt-4 inline-block text-xs font-bold underline decoration-clay/40 underline-offset-4 hover:text-clay">Crear un VuelveQR ↗</Link>
          </article>
        </div>
      </section>
    </Layout>
  );
}
