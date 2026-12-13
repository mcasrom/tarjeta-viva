import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { confirmCardList } from '../lib/api';
import { tokenFromHash } from '../lib/edit';
import Layout from '../components/Layout';

export default function MyCardsConfirm() {
  const [cards, setCards] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Tus tarjetas · Tarjeta Viva';
    const token = tokenFromHash();
    if (!token) { setError('Falta el enlace de acceso.'); return; }
    confirmCardList(token)
      .then((data) => setCards(data.cards || []))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <Layout>
      <section className="mx-auto max-w-3xl px-5 py-14 sm:px-8 lg:py-20">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-clay">Acceso privado</p>
        <h1 className="font-display text-5xl leading-[0.98] tracking-[-0.04em]">Tus tarjetas.</h1>
        {error && <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p>}
        {!error && cards === null && <p className="mt-6 text-sm text-ink/60">Comprobando el enlace…</p>}
        {!error && cards?.length === 0 && <p className="mt-6 text-sm leading-7 text-ink/65">No hay tarjetas activas con ese email.</p>}
        {cards?.length > 0 && (
          <div className="mt-8 space-y-4">
            {cards.map((card) => (
              <article key={card.id} className="grid gap-4 rounded-2xl border border-ink/10 bg-white/55 p-4 sm:grid-cols-[auto_1fr] sm:p-5">
                <img src={card.qr_url} alt={`Código QR de ${card.name}`} className="h-32 w-32 rounded-lg bg-paper p-2 ring-1 ring-ink/10" />
                <div className="min-w-0">
                  <h2 className="font-display text-2xl leading-tight tracking-[-0.03em]">{card.name}</h2>
                  {card.note && <p className="mt-1 text-xs leading-5 text-ink/60"><span className="font-semibold text-ink">Nota privada:</span> {card.note}</p>}
                  <a className="mt-1 block break-all text-xs text-ink/60 underline underline-offset-4" href={card.public_url}>{card.public_url}</a>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs">
                    <a className="font-semibold underline underline-offset-4" href={card.qr_url} download={`tarjeta-viva-${card.id}.png`}>Descargar QR PNG</a>
                    <a className="underline underline-offset-4" href={card.qr_svg_url} download={`tarjeta-viva-${card.id}.svg`}>QR SVG</a>
                    <a className="underline underline-offset-4" href={card.public_url} target="_blank" rel="noreferrer">Abrir tarjeta</a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
        <div className="mt-8 flex flex-wrap gap-5 text-xs">
          <Link to="/recuperar" className="font-semibold underline underline-offset-4">Recuperar acceso a una tarjeta</Link>
          <Link to="/mis-tarjetas" className="underline underline-offset-4">Pedir otro enlace</Link>
          <Link to="/" className="underline underline-offset-4">Crear otra tarjeta</Link>
        </div>
        <p className="mt-6 text-xs text-ink/45">Este listado no cambia el enlace de edición ni el código de recuperación.</p>
      </section>
    </Layout>
  );
}
