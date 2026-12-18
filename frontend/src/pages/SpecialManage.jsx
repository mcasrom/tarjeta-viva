import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { deleteSpecialCard, getSpecialOwner, specialCardPngUrl, specialQrUrl } from '../lib/api';
import Layout from '../components/Layout';

export default function SpecialManage() {
  const { id } = useParams();
  const [token, setToken] = useState('');
  const [card, setCard] = useState(null);
  const [error, setError] = useState('');
  const [removed, setRemoved] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const value = window.location.hash.slice(1) || localStorage.getItem(`special-token-${id}`) || '';
    if (!value) { setError('Falta el enlace de gestión. Guarda el enlace que recibiste al publicar.'); return; }
    setToken(value);
    try { localStorage.setItem(`special-token-${id}`, value); } catch { /* sin almacenamiento */ }
    getSpecialOwner(id, value).then(setCard).catch((err) => setError(err.message));
  }, [id]);
  async function remove() {
    if (!window.confirm('¿Retirar esta tarjeta? El enlace y el QR dejarán de funcionar. Podrás restaurarla durante 14 días desde Mis tarjetas.')) return;
    setBusy(true); setError('');
    try { await deleteSpecialCard(id, token); setRemoved(true); } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  if (removed) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20"><p className="text-sm text-ink/70">La tarjeta ha sido retirada. Su enlace y su QR ya no funcionan. Puedes restaurarla durante 14 días desde Mis tarjetas.</p><div className="mt-5 flex flex-wrap gap-4 text-sm"><Link to="/mis-tarjetas" className="font-semibold underline underline-offset-4">Ir a Mis tarjetas</Link><Link to="/felicitaciones" className="underline underline-offset-4">Crear otra tarjeta</Link></div></div></Layout>;
  if (error && !card) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20"><p className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p><Link to="/" className="mt-5 inline-block text-sm underline">Volver</Link></div></Layout>;
  if (!card) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20 text-sm text-ink/60">Cargando tarjeta…</div></Layout>;
  return (
    <Layout>
      <section className="mx-auto max-w-3xl px-5 py-12 sm:px-8 lg:py-20">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-clay-dark">Tarjetas Especiales · Gestión</p>
        <h1 className="mt-3 font-display text-4xl leading-tight tracking-[-0.03em]">{card.title}</h1>
        <p className="mt-3 text-sm text-ink/60">Publicada el {new Date(card.created_at).toLocaleDateString('es-ES')}. Mientras no la retires, el enlace y el QR siguen activos.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <a href={card.public_url} target="_blank" rel="noreferrer" className="rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper hover:bg-clay">Abrir tarjeta</a>
          <a href={specialCardPngUrl(card.id)} download={`tarjeta-${card.id}.png`} className="rounded-xl border border-ink/20 px-5 py-3 text-sm font-bold hover:border-clay hover:text-clay">Descargar tarjeta</a>
          <a href={specialQrUrl(card.id)} download={`qr-${card.id}.png`} className="rounded-xl border border-ink/20 px-5 py-3 text-sm font-bold hover:border-clay hover:text-clay">Descargar QR</a>
          <a href={`/felicitacion/${card.id}/editar#${token}`} className="rounded-xl border border-ink/20 px-5 py-3 text-sm font-bold hover:border-clay hover:text-clay">Editar</a>
        </div>
        {card.attachment && <div className="mt-8 rounded-2xl border border-ink/10 bg-white/55 p-5 text-xs leading-5 text-ink/65">
          <p className="font-semibold text-ink">Documento adjunto</p>
          <p className="mt-1 break-all">{card.attachment.filename} · PDF · {card.attachment.size >= 1024 * 1024 ? `${(card.attachment.size / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(card.attachment.size / 1024))} KB`}</p>
          <a href={card.attachment.url} download={card.attachment.filename} rel="nofollow noopener noreferrer" className="mt-3 inline-flex rounded-xl border border-ink/20 px-4 py-2 font-bold hover:border-clay hover:text-clay">Descargar PDF</a>
        </div>}
        <div className="mt-8 rounded-2xl border border-ink/10 bg-white/55 p-5 text-xs leading-5 text-ink/65">
          <p className="font-semibold text-ink">Retirar la tarjeta</p>
          <p className="mt-1">Al retirarla, el enlace público y el QR dejan de funcionar de inmediato. Queda 14 días en la papelera de Mis tarjetas; después se elimina de forma permanente.</p>
          {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-red-800">{error}</p>}
          <button type="button" onClick={remove} disabled={busy} className="mt-4 rounded-xl border border-red-300 px-4 py-2 font-bold text-red-800 hover:bg-red-50 disabled:opacity-60">{busy ? 'Retirando…' : 'Retirar tarjeta'}</button>
        </div>
        <p className="mt-6 text-xs text-ink/45">La dirección no cambia mientras permanezca publicada. Guarda este enlace: es la única llave de gestión.</p>
      </section>
    </Layout>
  );
}
