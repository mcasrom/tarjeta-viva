import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { palette } from '../lib/templates';

const sample = {
  name: 'Elena Ríos',
  company: 'Taller Norte',
  role: 'Diseñadora',
  specialty: 'Identidad visual',
  description: 'Diseño marcas sencillas para negocios que quieren explicarse mejor.',
  location: 'Murcia',
  hours: 'L–V · 9:00–18:00',
  services: 'Identidad visual\nDiseño editorial\nDirección de arte',
  email: 'hola@tallernorte.example',
  phone: '+34 600 123 456',
  website: 'tallernorte.example',
  socials: { linkedin: 'https://www.linkedin.com/in/elena-rios' },
  template: 'editorial',
  is_premium: false,
};

export default function ExampleCard() {
  const p = palette(sample.template);
  return (
    <Layout>
      <section className="mx-auto max-w-5xl px-5 py-10 sm:px-8 lg:py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-clay">Ejemplo</p>
            <h1 className="mt-2 font-display text-4xl leading-tight tracking-[-0.03em] sm:text-5xl">Así se ve una Tarjeta Viva.</h1>
          </div>
          <Link to="/" className="rounded-full bg-ink px-5 py-3 text-sm font-bold text-paper transition hover:bg-clay">Crear la mía</Link>
        </div>

        <div className="mx-auto max-w-lg overflow-hidden rounded-[2rem] border shadow-[0_30px_80px_rgba(0,0,0,0.12)]" style={{ borderColor: `${p.text}22`, background: p.bg, color: p.text }}>
          <div className="px-7 pt-8 sm:px-9 sm:pt-10">
            <span className="inline-flex rounded-full px-3 py-1 text-[9px] font-bold uppercase tracking-[0.17em]" style={{ background: p.soft, color: p.text }}>Tarjeta Viva</span>
            <h2 className="mt-7 font-display text-5xl leading-[0.96] tracking-[-0.04em] sm:text-6xl">{sample.name}</h2>
            <p className="mt-3 text-sm leading-6 opacity-70">{[sample.specialty, sample.role, sample.company].filter(Boolean).join(' · ')}</p>
            <div className="mt-8 h-px w-full" style={{ background: `${p.text}20` }} />
            <p className="mt-6 text-sm leading-7 opacity-80">{sample.description}</p>
          </div>
          <div className="grid gap-4 px-7 py-7 sm:grid-cols-[1.65fr_1fr] sm:px-9">
            <a href={`mailto:${sample.email}`} className="rounded-2xl p-4" style={{ background: p.soft }}><span className="block text-[9px] font-bold uppercase tracking-[0.15em] opacity-55">Email</span><span className="mt-2 block break-all text-sm font-semibold">{sample.email}</span></a>
            <a href={`tel:${sample.phone}`} className="rounded-2xl p-4" style={{ background: p.soft }}><span className="block text-[9px] font-bold uppercase tracking-[0.15em] opacity-55">Teléfono</span><span className="mt-2 block text-sm font-semibold">{sample.phone}</span></a>
            <a href={`https://${sample.website}`} className="rounded-2xl p-4 sm:col-span-2" style={{ background: p.accent, color: p.bg }}><span className="block text-[9px] font-bold uppercase tracking-[0.15em] opacity-60">Web</span><span className="mt-2 block break-all text-sm font-semibold">{sample.website}/</span></a>
          </div>
          <div className="grid gap-3 border-t px-7 py-6 text-sm sm:px-9" style={{ borderColor: `${p.text}18` }}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><span className="block text-[9px] font-bold uppercase tracking-[0.15em] opacity-55">Localización</span><span className="mt-1 block opacity-80">{sample.location}</span></div>
              <div><span className="block text-[9px] font-bold uppercase tracking-[0.15em] opacity-55">Horario</span><span className="mt-1 block opacity-80">{sample.hours}</span></div>
            </div>
            <div><span className="block text-[9px] font-bold uppercase tracking-[0.15em] opacity-55">Servicios</span><p className="mt-2 whitespace-pre-line text-sm leading-6 opacity-80">{sample.services}</p></div>
          </div>
          <div className="flex flex-wrap gap-2 border-t px-7 py-5 sm:px-9" style={{ borderColor: `${p.text}18` }}>
            <span className="rounded-full px-4 py-2 text-xs font-bold" style={{ background: p.accent, color: p.bg }}>WhatsApp</span>
            <span className="rounded-full border px-4 py-2 text-xs font-bold" style={{ borderColor: `${p.text}30` }}>Guardar contacto</span>
            <span className="rounded-full border px-4 py-2 text-xs font-bold" style={{ borderColor: `${p.text}30` }}>Compartir</span>
            <span className="rounded-full border px-4 py-2 text-xs font-bold" style={{ borderColor: `${p.text}30` }}>Imprimir</span>
          </div>
          <div className="border-t px-7 py-5 text-[10px] uppercase tracking-[0.15em] opacity-45 sm:px-9" style={{ borderColor: `${p.text}18` }}>Hecha con Tarjeta Viva</div>
        </div>
        <p className="mx-auto mt-6 max-w-md text-center text-xs leading-5 text-ink/45">Los botones de este ejemplo son visuales. En tu tarjeta funcionan el email, la llamada, WhatsApp, la vCard y el QR.</p>
      </section>
    </Layout>
  );
}
