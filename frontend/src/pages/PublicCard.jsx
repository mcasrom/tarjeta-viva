import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import SolucionesLink from '../components/SolucionesLink';
import { getCard, trackClick, vcfUrl } from '../lib/api';
import { whatsappDigits } from '../lib/phone';
import { palette } from '../lib/templates';


function socialLabel(key) {
  return ({ linkedin: 'LinkedIn', x: 'X', instagram: 'Instagram', github: 'GitHub', facebook: 'Facebook', tiktok: 'TikTok' })[key] || key;
}

function websiteLabel(value) {
  try {
    const parsed = new URL(value);
    return `${parsed.hostname}${parsed.pathname}`.replace(/\/$/, '');
  } catch {
    return String(value || '').replace(/^https?:\/\//, '').split('?')[0];
  }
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

  const p = palette(card.template);
  const socials = Object.entries(card.socials || {}).filter(([, value]) => value);
  const phoneDigits = whatsappDigits(card.phone);
  const whatsapp = phoneDigits ? `https://wa.me/${phoneDigits}` : '';
  const track = (channel) => trackClick(card.id, channel);
  async function share() {
    track('share');
    try {
      if (navigator.share) await navigator.share({ title: `${card.name} · Tarjeta Viva`, url: card.public_url });
      else await navigator.clipboard.writeText(card.public_url);
    } catch { /* cancelado o sin permiso */ }
  }

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 sm:py-10" style={{ background: p.bg, color: p.text }}>
      <div className="mx-auto max-w-lg">
        <div className="overflow-hidden rounded-[2rem] border shadow-[0_30px_80px_rgba(0,0,0,0.12)]" style={{ borderColor: `${p.text}22`, background: p.bg }}>
          <div className="px-7 pt-8 sm:px-9 sm:pt-10">
            <span className="inline-flex rounded-full px-3 py-1 text-[9px] font-bold uppercase tracking-[0.17em]" style={{ background: p.soft, color: p.text }}>Tarjeta Viva</span>
            {(card.logo_url || card.photo_url) && <img src={card.logo_url || card.photo_url} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} className="mt-5 h-16 w-16 rounded-2xl object-cover" />}
            <h1 className="mt-7 font-display text-5xl leading-[0.96] tracking-[-0.04em] sm:text-6xl">{card.name}</h1>
            {(card.specialty || card.role || card.company) && <p className="mt-3 text-sm leading-6 opacity-70">{[card.specialty, card.role, card.company].filter(Boolean).join(' · ')}</p>}
            <div className="mt-8 h-px w-full" style={{ background: `${p.text}20` }} />
            {card.description && <p className="mt-6 whitespace-pre-line text-sm leading-7 opacity-80">{card.description}</p>}
          </div>
          <div className="grid gap-4 px-7 py-7 sm:grid-cols-[1.65fr_1fr] sm:px-9">
            {card.email && <a href={`mailto:${card.email}`} onClick={() => track('email')} className="group rounded-2xl p-4 transition" style={{ background: p.soft }}><span className="block text-[9px] font-bold uppercase tracking-[0.15em] opacity-55">Email</span><span className="mt-2 block break-all text-sm font-semibold group-hover:underline">{card.email}</span></a>}
            {card.phone && <a href={`tel:${card.phone}`} onClick={() => track('phone')} className="group rounded-2xl p-4 transition" style={{ background: p.soft }}><span className="block text-[9px] font-bold uppercase tracking-[0.15em] opacity-55">Teléfono</span><span className="mt-2 block text-sm font-semibold group-hover:underline">{card.phone}</span></a>}
            {card.website && <a href={card.website} onClick={() => track('website')} target="_blank" rel="nofollow noreferrer" className="group rounded-2xl p-4 transition sm:col-span-2" style={{ background: p.accent, color: p.bg }}><span className="block text-[9px] font-bold uppercase tracking-[0.15em] opacity-60">Web</span><span className="mt-2 block break-all text-sm font-semibold group-hover:underline">{websiteLabel(card.website)}</span></a>}
          </div>
          {(card.location || card.hours || card.services) && <div className="grid gap-3 border-t px-7 py-6 text-sm sm:px-9" style={{ borderColor: `${p.text}18` }}>
            <div className="grid gap-3 sm:grid-cols-2">
              {card.location && <div><span className="block text-[9px] font-bold uppercase tracking-[0.15em] opacity-55">Localización</span><span className="mt-1 block opacity-80">{card.location}</span></div>}
              {card.hours && <div><span className="block text-[9px] font-bold uppercase tracking-[0.15em] opacity-55">Horario</span><span className="mt-1 block opacity-80">{card.hours}</span></div>}
            </div>
            {card.services && <div><span className="block text-[9px] font-bold uppercase tracking-[0.15em] opacity-55">Servicios</span><p className="mt-2 whitespace-pre-line text-sm leading-6 opacity-80">{card.services}</p></div>}
          </div>}
          {socials.length > 0 && <div className="flex flex-wrap gap-x-4 gap-y-2 px-7 pb-7 text-xs sm:px-9">{socials.map(([key, value]) => <a key={key} href={value} onClick={() => track(key)} target="_blank" rel="nofollow noreferrer" className="opacity-65 underline decoration-current/30 underline-offset-4 hover:opacity-100">{socialLabel(key)}</a>)}</div>}
          <div className="flex flex-wrap gap-2 border-t px-7 py-5 sm:px-9" style={{ borderColor: `${p.text}18` }}>
            {whatsapp && <a href={whatsapp} onClick={() => track('whatsapp')} target="_blank" rel="nofollow noreferrer" className="rounded-full px-4 py-2 text-xs font-bold" style={{ background: p.accent, color: p.bg }}>WhatsApp</a>}
            <a href={vcfUrl(card)} onClick={() => track('vcf')} className="rounded-full border px-4 py-2 text-xs font-bold" style={{ borderColor: `${p.text}30`, color: p.text }}>Guardar contacto</a>
            <button type="button" onClick={share} className="rounded-full border px-4 py-2 text-xs font-bold" style={{ borderColor: `${p.text}30`, color: p.text }}>Compartir</button>
            <Link to={`/imprimir/${card.id}`} className="rounded-full border px-4 py-2 text-xs font-bold" style={{ borderColor: `${p.text}30`, color: p.text }}>Imprimir</Link>
          </div>
          {!card.is_premium && <div className="border-t px-7 py-5 text-[10px] uppercase tracking-[0.15em] opacity-60 sm:px-9" style={{ borderColor: `${p.text}18` }}><SolucionesLink content="personal" className="underline decoration-current/30 underline-offset-4 hover:opacity-100" /></div>}
        </div>
        {!card.is_premium && <p className="mt-5 text-center text-[10px] uppercase tracking-[0.16em]" style={{ color: p.text, opacity: 0.45 }}>Una tarjeta digital · un gesto</p>}
        <p className="mx-auto mt-3 max-w-md text-center text-[10px] leading-4" style={{ color: p.text, opacity: 0.55 }}>Contenido publicado por el usuario; no verificamos identidad. <a className="underline underline-offset-2" href={`mailto:info@pruebapublica.com?subject=${encodeURIComponent(`Denunciar tarjeta ${card.id}`)}`}>Denunciar</a>.</p>
      </div>
    </main>
  );
}
