import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getCard } from '../lib/api';

const palettes = {
  minimal: { bg: '#fffdf8', text: '#1e292d', accent: '#123c46', soft: '#f1eadf' },
  editorial: { bg: '#f7f2e8', text: '#123c46', accent: '#d99532', soft: '#eadfce' },
  nocturna: { bg: '#0b2b33', text: '#fffdf8', accent: '#f0b65b', soft: '#173c44' },
};

function socialLabel(key) {
  return ({ linkedin: 'LinkedIn', x: 'X', instagram: 'Instagram', github: 'GitHub', facebook: 'Facebook', tiktok: 'TikTok' })[key] || key;
}

export default function PublicCard() {
  const { id } = useParams();
  const [card, setCard] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getCard(id, { countView: false }).then(setCard).catch((err) => setError(err.message));
  }, [id]);

  if (error) return <div className="grid min-h-screen place-items-center bg-paper px-5"><div className="max-w-md text-center"><p className="font-display text-3xl">Esta tarjeta no existe.</p><p className="mt-3 text-sm text-ink/60">{error}</p><Link className="mt-6 inline-block text-sm underline" to="/">Crear una tarjeta</Link></div></div>;
  if (!card) return <div className="grid min-h-screen place-items-center bg-paper text-sm text-ink/50">Abriendo tarjeta…</div>;

  const p = palettes[card.template] || palettes.minimal;
  const socials = Object.entries(card.socials || {}).filter(([, value]) => value);

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 sm:py-10" style={{ background: p.bg, color: p.text }}>
      <div className="mx-auto max-w-lg">
        <div className="overflow-hidden rounded-[2rem] border shadow-[0_30px_80px_rgba(0,0,0,0.12)]" style={{ borderColor: `${p.text}22`, background: p.bg }}>
          <div className="px-7 pt-8 sm:px-9 sm:pt-10">
            <span className="inline-flex rounded-full px-3 py-1 text-[9px] font-bold uppercase tracking-[0.17em]" style={{ background: p.soft, color: p.text }}>Tarjeta Viva</span>
            <h1 className="mt-7 font-display text-5xl leading-[0.96] tracking-[-0.04em] sm:text-6xl">{card.name}</h1>
            {(card.role || card.company) && <p className="mt-3 text-sm leading-6 opacity-70">{[card.role, card.company].filter(Boolean).join(' · ')}</p>}
            <div className="mt-8 h-px w-full" style={{ background: `${p.text}20` }} />
          </div>
          <div className="grid gap-4 px-7 py-7 sm:grid-cols-2 sm:px-9">
            {card.email && <a href={`mailto:${card.email}`} className="group rounded-2xl p-4 transition" style={{ background: p.soft }}><span className="block text-[9px] font-bold uppercase tracking-[0.15em] opacity-55">Email</span><span className="mt-2 block break-all text-sm font-semibold group-hover:underline">{card.email}</span></a>}
            {card.phone && <a href={`tel:${card.phone}`} className="group rounded-2xl p-4 transition" style={{ background: p.soft }}><span className="block text-[9px] font-bold uppercase tracking-[0.15em] opacity-55">Teléfono</span><span className="mt-2 block text-sm font-semibold group-hover:underline">{card.phone}</span></a>}
            {card.website && <a href={card.website} target="_blank" rel="noreferrer" className="group rounded-2xl p-4 transition sm:col-span-2" style={{ background: p.accent, color: p.bg }}><span className="block text-[9px] font-bold uppercase tracking-[0.15em] opacity-60">Web</span><span className="mt-2 block break-all text-sm font-semibold group-hover:underline">{card.website.replace(/^https?:\/\//, '')}</span></a>}
          </div>
          {socials.length > 0 && <div className="flex flex-wrap gap-x-4 gap-y-2 px-7 pb-7 text-xs sm:px-9">{socials.map(([key, value]) => <a key={key} href={value} target="_blank" rel="noreferrer" className="opacity-65 underline decoration-current/30 underline-offset-4 hover:opacity-100">{socialLabel(key)}</a>)}</div>}
          <div className="border-t px-7 py-5 text-[10px] uppercase tracking-[0.15em] opacity-45 sm:px-9" style={{ borderColor: `${p.text}18` }}>Hecha con Tarjeta Viva</div>
        </div>
        <p className="mt-5 text-center text-[10px] uppercase tracking-[0.16em]" style={{ color: p.text, opacity: 0.45 }}>Una tarjeta digital · un gesto</p>
      </div>
    </main>
  );
}
