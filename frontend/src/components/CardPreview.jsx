import { palette } from '../lib/templates';

export default function CardPreview({ card, template }) {
  const p = palette(template);
  const name = card.name || 'Tu nombre';
  const subtitle = [card.specialty, card.role, card.company].filter(Boolean).join(' · ') || 'Tu cargo · Tu empresa';
  return (
    <div className="rounded-[1.5rem] border p-3 shadow-[0_18px_50px_rgba(16,42,47,0.12)]" style={{ borderColor: `${p.text}22`, background: p.bg, color: p.text }}>
      <div className="rounded-[1.1rem] px-5 py-5 sm:px-6 sm:py-6">
        <span className="inline-flex rounded-full px-2.5 py-1 text-[8px] font-bold uppercase tracking-[0.16em]" style={{ background: p.soft }}>Tarjeta Viva</span>
        {(card.logo_url || card.photo_url) && <img src={card.logo_url || card.photo_url} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} className="mt-4 h-10 w-10 rounded-lg object-cover" />}
        <h3 className="mt-5 font-display text-3xl leading-[0.98] tracking-[-0.04em] sm:text-4xl">{name}</h3>
        <p className="mt-2 text-xs opacity-65">{subtitle}</p>
        {card.description && <p className="mt-3 line-clamp-3 text-[11px] leading-5 opacity-60">{card.description}</p>}
        <div className="mt-5 h-px" style={{ background: `${p.text}22` }} />
        <div className="mt-4 space-y-2 text-[11px]">
          {card.email && <p className="break-words rounded-lg px-3 py-2 [overflow-wrap:anywhere]" style={{ background: p.soft }}><span className="opacity-55">Email · </span>{card.email}</p>}
          {card.phone && <p className="rounded-lg px-3 py-2" style={{ background: p.soft }}><span className="opacity-55">Teléfono · </span>{card.phone}</p>}
          {card.website && <p className="rounded-lg px-3 py-2" style={{ background: p.accent, color: p.bg }}>{card.website.replace(/^https?:\/\//, '')}</p>}
        </div>
        <p className="mt-5 text-[8px] uppercase tracking-[0.15em] opacity-40">Hecha con Tarjeta Viva</p>
      </div>
    </div>
  );
}
