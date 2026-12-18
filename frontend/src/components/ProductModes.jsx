import { Link } from 'react-router-dom';

const modes = [
  {
    to: '/?tipo=personal',
    name: 'Tarjeta personal',
    text: 'Tu identidad y contacto. Crear y compartir con enlace y QR.',
    cta: 'Crear tarjeta personal',
    tone: 'border-ink/15 bg-white/55',
  },
  {
    to: '/?tipo=profesional',
    name: 'Tarjeta profesional',
    text: 'Identidad visual, servicios, contacto y presencia comercial.',
    cta: 'Crear tarjeta profesional',
    tone: 'border-clay/35 bg-[#fff8eb]',
  },
  {
    to: '/felicitaciones',
    name: 'Especiales',
    text: 'Felicitaciones y recuerdos, con álbum y dedicatoria.',
    cta: 'Crear felicitación o recuerdo',
    tone: 'border-ink/15 bg-white/55',
  },
  {
    to: '/qr',
    name: 'Proyectos',
    text: 'Un QR estable para un portfolio, una causa o un proyecto.',
    cta: 'Crear QR',
    tone: 'border-ink/15 bg-white/55',
  },
  {
    to: '/eventos',
    name: 'Eventos',
    text: 'Invitaciones y programas con fecha de inicio y caducidad.',
    cta: 'Crear evento',
    tone: 'border-ink/15 bg-white/55',
  },
];

export default function ProductModes() {
  return (
    <section aria-labelledby="tarjeta-viva-modes" className="mt-5">
      <p id="tarjeta-viva-modes" className="mb-3 text-[9px] font-bold uppercase tracking-[0.18em] text-ink/70">Tarjeta Viva · elige una modalidad</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {modes.map((mode) => (
          <Link key={mode.to} to={mode.to} className={`group rounded-2xl border p-4 transition hover:border-clay ${mode.tone}`}>
            <span className="flex items-baseline justify-between gap-3">
              <strong className="font-display text-xl leading-none tracking-[-0.03em] text-ink">{mode.name}</strong>
              <span className="text-[10px] font-bold text-clay-dark group-hover:text-clay" aria-hidden="true">↗</span>
            </span>
            <span className="mt-1.5 block text-[11px] leading-5 text-ink/60">{mode.text}</span>
            <span className="mt-3 block text-[10px] font-bold uppercase tracking-[0.12em] text-ink/70 group-hover:text-clay">{mode.cta}</span>
          </Link>
        ))}
      </div>
      <Link to="/vuelveqr" className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-moss/25 bg-moss/10 px-4 py-3 text-xs text-ink/70 transition hover:border-moss">
        <span><strong className="text-ink">VuelveQR</strong> · utilidad para objetos perdidos</span>
        <span className="font-bold text-moss" aria-hidden="true">↗</span>
      </Link>
    </section>
  );
}
