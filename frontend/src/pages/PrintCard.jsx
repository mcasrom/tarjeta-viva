import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getCard, publicUrl, qrUrl } from '../lib/api';
import { palette } from '../lib/templates';

export default function PrintCard() {
  const { id } = useParams();
  const [card, setCard] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getCard(id, { countView: false }).then(setCard).catch((err) => setError(err.message));
  }, [id]);

  if (error) return <main className="p-10 text-sm text-red-800">{error}</main>;
  if (!card) return <main className="p-10 text-sm text-ink/60">Cargando…</main>;
  const p = palette(card.template);
  const image = card.logo_url || card.photo_url;

  return (
    <main className="min-h-screen bg-white p-6 text-ink print:p-0">
      <div className="mx-auto max-w-md">
        <div className="rounded-3xl border p-8 shadow-sm print:border-0 print:shadow-none" style={{ borderColor: `${p.text}25` }}>
          {image && <img src={image} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} className="mb-5 h-16 w-16 rounded-2xl object-cover" />}
          <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-clay">Tarjeta Viva</p>
          <h1 className="mt-4 font-display text-4xl leading-[0.98] tracking-[-0.04em]">{card.name}</h1>
          <p className="mt-2 text-sm text-ink/65">{[card.specialty, card.role, card.company].filter(Boolean).join(' · ')}</p>
          {card.description && <p className="mt-4 text-sm leading-6 text-ink/70">{card.description}</p>}
          <div className="mt-6 grid grid-cols-[1fr_auto] items-center gap-5 border-t pt-6" style={{ borderColor: `${p.text}18` }}>
            <div className="space-y-1 text-xs text-ink/70">
              {card.email && <p>{card.email}</p>}
              {card.phone && <p>{card.phone}</p>}
              {card.website && <p className="break-all">{card.website.replace(/^https?:\/\//, '')}</p>}
              {card.location && <p className="pt-2 text-ink/55">{card.location}</p>}
            </div>
            <img src={qrUrl(card)} alt={`QR de ${card.name}`} className="h-28 w-28 rounded-lg" />
          </div>
          <p className="mt-5 break-all text-[10px] text-ink/45">{publicUrl(card)}</p>
        </div>
        <div className="mt-5 flex justify-center gap-3 print:hidden">
          <button type="button" onClick={() => window.print()} className="rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper">Imprimir / Guardar PDF</button>
          <Link to={`/tarjeta/${card.id}`} className="rounded-xl border border-ink/20 px-5 py-3 text-sm font-bold">Volver</Link>
        </div>
      </div>
    </main>
  );
}
