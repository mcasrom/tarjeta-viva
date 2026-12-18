import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { createCard, getTemplates } from '../lib/api';
import Layout from '../components/Layout';
import CardPreview from '../components/CardPreview';
import ProductModes from '../components/ProductModes';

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
  const [profileMode, setProfileMode] = useState(() => (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('tipo') === 'profesional' ? 'profesional' : 'personal'));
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
          <p className="mb-4 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.22em] text-clay-dark"><span className="h-px w-8 bg-clay" />Tarjeta Viva · {profileMode === 'profesional' ? 'Profesional' : 'Personal'}</p>
          <h1 className="max-w-xl font-display text-5xl leading-[0.98] tracking-[-0.04em] sm:text-6xl">{profileMode === 'profesional' ? 'Tu identidad profesional, con QR.' : 'Una tarjeta que sigue viva.'}</h1>
          <p className="mt-5 max-w-lg text-[15px] leading-7 text-ink/70">{profileMode === 'profesional' ? 'Presenta tu empresa, servicios, contacto y presencia comercial con un enlace y un QR estable. Edita los datos sin reimprimir el código.' : 'Rellena tus datos, elige una piel y comparte un enlace. El QR lleva a tu tarjeta pública; puedes descargarlo y llevarlo en el móvil, en la solapa o en la firma.'}</p>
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
            <ProductModes />
          </div>
        </div>

        <div className="rounded-2xl bg-white/55 p-4 shadow-[0_18px_60px_rgba(16,42,47,0.08)] ring-1 ring-ink/8 sm:p-6">
          <form onSubmit={submit} className="space-y-5">
            <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Tipo de tarjeta">
              <button type="button" onClick={() => setProfileMode('personal')} aria-pressed={profileMode === 'personal'} className={`rounded-xl border p-3 text-left transition ${profileMode === 'personal' ? 'border-clay bg-amber-50/70 ring-2 ring-clay/20' : 'border-ink/10 bg-paper/60 hover:border-ink/30'}`}>
                <strong className="block text-sm">Tarjeta personal</strong>
                <span className="mt-1 block text-[10px] leading-4 text-ink/60">Crear y compartir</span>
              </button>
              <button type="button" onClick={() => setProfileMode('profesional')} aria-pressed={profileMode === 'profesional'} className={`rounded-xl border p-3 text-left transition ${profileMode === 'profesional' ? 'border-clay bg-amber-50/70 ring-2 ring-clay/20' : 'border-ink/10 bg-paper/60 hover:border-ink/30'}`}>
                <strong className="block text-sm">Tarjeta profesional</strong>
                <span className="mt-1 block text-[10px] leading-4 text-ink/60">Identidad visual, servicios y contacto</span>
              </button>
            </div>
            <p className="text-[10px] leading-4 text-ink/50">Personal: solo lo necesario para crear y compartir. Profesional: añade empresa, cargo, servicios, ubicación, logo, foto y redes.</p>
            <div>
              <label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/75" htmlFor="name">Nombre *</label>
              <input id="name" required minLength={2} maxLength={80} value={form.name} onChange={(e) => update('name', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none transition focus:border-clay" placeholder="Ana Martín" />
            </div>
{profileMode === 'profesional' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/75" htmlFor="company">Empresa</label><input id="company" value={form.company} onChange={(e) => update('company', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none transition focus:border-clay" placeholder="Estudio Norte" /></div>
              <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/75" htmlFor="role">Cargo</label><input id="role" value={form.role} onChange={(e) => update('role', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none transition focus:border-clay" placeholder="Diseñadora" /></div>
            </div>
            )}
            <div className="grid gap-4 sm:grid-cols-[1.65fr_1fr]">
              <div className="min-w-0"><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/75" htmlFor="email">Email *</label><input id="email" type="email" required value={form.email} onChange={(e) => update('email', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none transition focus:border-clay" placeholder="ana@estudio.com" /></div>
              <div className="min-w-0"><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/75" htmlFor="phone">Teléfono</label><input id="phone" value={form.phone} onChange={(e) => update('phone', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none transition focus:border-clay" placeholder="+34 600 000 000" /></div>
            </div>
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/75" htmlFor="website">Web</label><input id="website" value={form.website} onChange={(e) => update('website', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none transition focus:border-clay" placeholder="tudominio.com" /></div>
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/75" htmlFor="note">Nota privada</label><input id="note" maxLength={160} value={form.note} onChange={(e) => update('note', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none transition focus:border-clay" placeholder="Ej. QR para mi esposa" /><p className="mt-1 text-[10px] leading-4 text-ink/50">No se publica. Solo aparece en Mis tarjetas.</p></div>

{profileMode === 'profesional' && (
            <details open className="rounded-xl border border-ink/10 bg-paper/60 p-4">
              <summary className="cursor-pointer text-xs font-semibold text-ink/70">Perfil profesional</summary>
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
            )}

{profileMode === 'profesional' && (
            <details className="rounded-xl border border-ink/10 bg-paper/60 p-4">
              <summary className="cursor-pointer text-xs font-semibold text-ink/70">Redes sociales</summary>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {['linkedin', 'x', 'instagram', 'github', 'facebook', 'tiktok'].map((key) => (
                  <div key={key}><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/70" htmlFor={`social-${key}`}>{key}</label><input id={`social-${key}`} value={form.socials[key]} onChange={(e) => updateSocial(key, e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" placeholder="usuario o enlace" /></div>
                ))}
              </div>
            </details>
            )}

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
            <button disabled={saving} className="w-full rounded-xl bg-ink px-5 py-4 text-sm font-bold text-paper transition hover:bg-clay disabled:cursor-wait disabled:opacity-60">{saving ? 'Creando tarjeta…' : (profileMode === 'profesional' ? 'Crear mi tarjeta profesional' : 'Crear mi tarjeta personal')}</button>
            <p className="text-center text-[10px] leading-4 text-ink/70">Al crearla, la tarjeta será pública. Podrás descargar el QR en el siguiente paso.</p>
          </form>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-5 pb-4 sm:px-8">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-clay">Identificación y acceso con QR</p>
        <h2 className="mt-2 font-display text-3xl leading-tight tracking-[-0.03em] sm:text-4xl">Un QR, varios usos.</h2>
        <p className="mt-3 max-w-2xl text-xs leading-6 text-ink/65">Tarjeta Viva no es solo una tarjeta de presentación: es un sistema de identificación y acceso mediante QR. Elige el uso que encaje contigo.</p>
        <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <Link to="/?tipo=profesional" className="rounded-xl border border-ink/10 bg-white/55 p-4 transition hover:border-clay"><strong className="block text-sm">QR para profesionales</strong><span className="mt-1 block text-[11px] leading-5 text-ink/60">Identidad visual, servicios, contacto y presencia comercial.</span></Link>
          <Link to="/eventos" className="rounded-xl border border-ink/10 bg-white/55 p-4 transition hover:border-clay"><strong className="block text-sm">QR para eventos</strong><span className="mt-1 block text-[11px] leading-5 text-ink/60">Programa, horario y cómo llegar, con fecha de caducidad.</span></Link>
          <Link to="/qr" className="rounded-xl border border-ink/10 bg-white/55 p-4 transition hover:border-clay"><strong className="block text-sm">QR para documentación informativa</strong><span className="mt-1 block text-[11px] leading-5 text-ink/60">Instrucciones, normas o información de una página, sin app.</span></Link>
          <Link to="/qr" className="rounded-xl border border-ink/10 bg-white/55 p-4 transition hover:border-clay"><strong className="block text-sm">QR para proyectos</strong><span className="mt-1 block text-[11px] leading-5 text-ink/60">Portfolio, idea o proyecto personal con un enlace estable.</span></Link>
          <Link to="/qr" className="rounded-xl border border-ink/10 bg-white/55 p-4 transition hover:border-clay"><strong className="block text-sm">QR para campañas</strong><span className="mt-1 block text-[11px] leading-5 text-ink/60">Un mismo QR impreso que apunta a la información actual.</span></Link>
          <Link to="/vuelveqr" className="rounded-xl border border-moss/25 bg-moss/10 p-4 transition hover:border-moss"><strong className="block text-sm">QR para objetos perdidos</strong><span className="mt-1 block text-[11px] leading-5 text-ink/60">VuelveQR: quien lo encuentre puede avisarte sin ver tus datos.</span></Link>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-5 pb-12 sm:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          <article className="rounded-2xl border border-ink/10 bg-white/55 p-5 sm:p-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-clay-dark">Servicio independiente</p>
            <h2 className="mt-2 font-display text-2xl leading-tight tracking-[-0.03em]">¿Necesitas una ficha para tu negocio?</h2>
            <p className="mt-2 text-xs leading-5 text-ink/65">Negocio Visible es otro servicio, gestionado aparte: prepara la ficha, el QR y el cartel. Hay 5 fichas de lanzamiento sin coste de alta hasta el 10 de enero; después, plan o despublicar.</p>
            <a className="mt-4 inline-block text-xs font-bold underline decoration-clay/40 underline-offset-4 hover:text-clay" href="https://negocio.pruebapublica.com/alta/?utm_source=tarjeta-viva&amp;utm_medium=cross-sell&amp;utm_campaign=negocio-lanzamiento-2026">Ver Negocio Visible ↗</a>
          </article>
          <article className="rounded-2xl border border-ink/10 bg-white/55 p-5 sm:p-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-clay-dark">Dominio y confianza</p>
            <h2 className="mt-2 font-display text-2xl leading-tight tracking-[-0.03em]">¿Quieres revisar tu dominio?</h2>
            <p className="mt-2 text-xs leading-5 text-ink/65">Revisa gratis HTTPS, certificado, cabeceras, DNS y correo. La revisión externa ya está disponible; la vigilancia se contrata aparte.</p>
            <a className="mt-4 inline-block text-xs font-bold underline decoration-clay/40 underline-offset-4 hover:text-clay" href="https://soluciones.pruebapublica.com/proteccion-digital.html?utm_source=tarjeta-viva&amp;utm_medium=cross-sell&amp;utm_campaign=proteccion-check-2026#comprobar">Comprobar mi web ↗</a>
          </article>
          <article className="rounded-2xl border border-clay/20 bg-amber-50/60 p-5 sm:p-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-clay-dark">Gestión</p>
            <h2 className="mt-2 font-display text-2xl leading-tight tracking-[-0.03em]">¿Ya tienes una Tarjeta Viva?</h2>
            <p className="mt-2 text-xs leading-5 text-ink/65">Consulta tus tarjetas, edita tu nota privada o recupera un enlace de gestión. También puedes gestionar tus VuelveQR desde el mismo acceso.</p>
            <div className="mt-4 flex flex-wrap gap-4 text-xs font-bold"><Link to="/mis-tarjetas" className="underline decoration-clay/40 underline-offset-4 hover:text-clay">Mis tarjetas ↗</Link><Link to="/recuperar" className="underline decoration-clay/40 underline-offset-4 hover:text-clay">Recuperar ↗</Link></div>
          </article>
        </div>
      </section>
    </Layout>
  );
}
