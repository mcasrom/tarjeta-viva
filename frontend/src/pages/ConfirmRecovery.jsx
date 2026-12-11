import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { confirmEmailRecovery } from '../lib/api';
import { tokenFromHash } from '../lib/edit';
import Layout from '../components/Layout';

export default function ConfirmRecovery() {
  const [cards, setCards] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = tokenFromHash();
    if (!token) { setError('Falta el enlace de recuperación.'); return; }
    confirmEmailRecovery(token)
      .then((data) => {
        setCards(data.cards || []);
        for (const card of data.cards || []) {
          try { localStorage.setItem(`tarjeta-viva-edit-${card.id}`, new URL(card.edit_url).hash.slice(1)); } catch { /* sin almacenamiento */ }
        }
      })
      .catch((err) => setError(err.message));
  }, []);

  return (
    <Layout>
      <section className="mx-auto max-w-xl px-5 py-14 sm:px-8 lg:py-20">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-clay">Recuperación</p>
        <h1 className="font-display text-5xl leading-[0.98] tracking-[-0.04em]">Acceso recuperado.</h1>
        {error && <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p>}
        {!error && cards === null && <p className="mt-6 text-sm text-ink/60">Comprobando el enlace…</p>}
        {!error && cards?.length === 0 && <p className="mt-6 text-sm leading-7 text-ink/65">No hay tarjetas activas con ese email.</p>}
        {cards?.length > 0 && <div className="mt-6 space-y-4">{cards.map((card) => <div key={card.id} className="rounded-2xl border border-ink/10 bg-white/55 p-5"><p className="font-semibold">{card.name}</p><a className="mt-2 block break-all text-sm underline underline-offset-4" href={card.edit_url}>Abrir enlace de edición</a><p className="mt-2 break-all text-xs text-ink/55">Código nuevo: <code>{card.recovery_code}</code></p></div>)}</div>}
        <p className="mt-6 text-xs text-ink/45">Guarda el enlace y el código nuevos. El enlace anterior deja de funcionar. <Link className="underline underline-offset-4" to="/">Volver</Link></p>
      </section>
    </Layout>
  );
}
