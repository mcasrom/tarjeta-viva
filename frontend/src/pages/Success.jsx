import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { createCheckout, getCard, getConfig, qrSvgUrl, qrUrl, publicUrl, trackClick, vcfUrl } from '../lib/api';
import { whatsappDigits } from '../lib/phone';
import { editPath, editToken, recoveryCode, rememberEdit, rememberRecovery } from '../lib/edit';
import Layout from '../components/Layout';

export default function Success() {
  const { id } = useParams();
  const location = useLocation();
  const [card, setCard] = useState(location.state?.card || null);
  const [error, setError] = useState('');
  const [billing, setBilling] = useState(false);
  const [paying, setPaying] = useState(false);
  const [shared, setShared] = useState(false);
  const [editCopied, setEditCopied] = useState(false);
  const [recoveryCopied, setRecoveryCopied] = useState(false);

  useEffect(() => {
    if (card) return;
    getCard(id, { countView: false }).then((value) => { setCard(value); rememberEdit(value); }).catch((err) => setError(err.message));
  }, [card, id]);

  useEffect(() => { rememberEdit(card); rememberRecovery(card); }, [card]);
  useEffect(() => { getConfig().then((config) => setBilling(Boolean(config.billing))).catch(() => {}); }, []);

  const recovery = card ? recoveryCode(card) : '';
  const phoneDigits = whatsappDigits(card?.phone);
  const whatsapp = phoneDigits ? `https://wa.me/${phoneDigits}` : '';

  async function copyEditLink() {
    const tokenValue = editToken(card);
    if (!tokenValue) return;
    try { await navigator.clipboard.writeText(`${window.location.origin}${editPath(card)}`); setEditCopied(true); } catch { /* sin portapapeles */ }
  }

  async function copyRecoveryCode() {
    if (!recovery) return;
    try { await navigator.clipboard.writeText(recovery); setRecoveryCopied(true); } catch { /* sin portapapeles */ }
  }

  function downloadEditKit() {
    const tokenValue = editToken(card);
    const codeValue = recoveryCode(card);
    if (!tokenValue || !codeValue) return;
    const text = `Tarjeta Viva · kit de recuperación\n\nEnlace privado de edición:\n${window.location.origin}${editPath(card)}\n\nCódigo de recuperación:\n${codeValue}\n\nGuarda ambos. El código permite generar un enlace nuevo si pierdes el anterior.\n`;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `tarjeta-viva-${card.id}-edicion.txt`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  async function shareCard() {
    if (!card) return;
    trackClick(card.id, 'share');
    try {
      if (navigator.share) await navigator.share({ title: `${card.name} · Tarjeta Viva`, url: publicUrl(card) });
      else await navigator.clipboard.writeText(publicUrl(card));
      setShared(true);
    } catch { /* cancelado */ }
  }

  async function activatePro() {
    const token = editToken(card);
    if (!token) { setError('Guarda el enlace privado para activar Pro.'); return; }
    setPaying(true); setError('');
    try {
      const checkout = await createCheckout(card.id, token);
      window.location.href = checkout.url;
    } catch (err) { setError(err.message); }
    finally { setPaying(false); }
  }

  if (error) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20"><p className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p><Link className="mt-5 inline-block text-sm underline" to="/">Volver</Link></div></Layout>;
  if (!card) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20 text-sm text-ink/60">Cargando tarjeta…</div></Layout>;

  return (
    <Layout compact>
      <section className="mx-auto grid max-w-4xl gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[1fr_1fr] lg:items-center lg:py-20">
        <div>
          <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-moss">Tarjeta creada</p>
          <h1 className="font-display text-4xl leading-tight tracking-[-0.03em] sm:text-5xl">Ya está. Tu tarjeta está viva.</h1>
          <p className="mt-4 text-sm leading-7 text-ink/65">Guarda el QR o comparte directamente el enlace. La tarjeta es pública y está lista para abrirse en cualquier móvil; cada visita cuenta en tus estadísticas.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href={qrUrl(card)} download={`tarjeta-viva-${card.id}.png`} className="rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper transition hover:bg-clay">Descargar QR</a>
            <a href={qrSvgUrl(card)} download={`tarjeta-viva-${card.id}.svg`} className="rounded-xl border border-ink/20 px-5 py-3 text-sm font-bold transition hover:border-clay hover:text-clay">QR SVG</a>
            <Link to={`/imprimir/${card.id}`} className="rounded-xl border border-ink/20 px-5 py-3 text-sm font-bold transition hover:border-clay hover:text-clay">Imprimir</Link>
            <a href={publicUrl(card)} target="_blank" rel="noreferrer" className="rounded-xl border border-ink/20 px-5 py-3 text-sm font-bold transition hover:border-clay hover:text-clay">Abrir tarjeta</a>
            <a href={vcfUrl(card)} onClick={() => trackClick(card.id, 'vcf')} className="rounded-xl border border-ink/20 px-5 py-3 text-sm font-bold transition hover:border-clay hover:text-clay">Guardar contacto</a>
            {whatsapp && <a href={whatsapp} onClick={() => trackClick(card.id, 'whatsapp')} target="_blank" rel="noreferrer" className="rounded-xl border border-ink/20 px-5 py-3 text-sm font-bold transition hover:border-clay hover:text-clay">WhatsApp</a>}
            <button type="button" onClick={shareCard} className="rounded-xl border border-ink/20 px-5 py-3 text-sm font-bold transition hover:border-clay hover:text-clay">{shared ? 'Enlace copiado' : 'Compartir'}</button>
          </div>
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs">
            {card.email && <a className="underline underline-offset-4 hover:text-clay" href={`mailto:${card.email}`} onClick={() => trackClick(card.id, 'email')}>Email</a>}
            {card.phone && <a className="underline underline-offset-4 hover:text-clay" href={`tel:${card.phone}`} onClick={() => trackClick(card.id, 'phone')}>Llamar</a>}
            {card.website && <a className="underline underline-offset-4 hover:text-clay" href={card.website} target="_blank" rel="noreferrer" onClick={() => trackClick(card.id, 'website')}>Web</a>}
          </div>
          <div className="mt-5 rounded-xl border border-clay/30 bg-amber-50/70 px-4 py-4 text-xs leading-5 text-ink/70">
            <p className="font-semibold text-ink">Kit de recuperación</p>
            <p className="mt-1">Guarda el enlace privado y el código. Sin ellos, necesitarás recuperar el acceso por email.</p>
            {recovery ? (
              <>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink/55">Código</span>
                  <code className="break-all rounded-md bg-white/80 px-2 py-1 font-mono text-[11px] text-ink">{recovery}</code>
                  <button type="button" onClick={copyRecoveryCode} className="font-semibold underline underline-offset-4">{recoveryCopied ? 'Código copiado' : 'Copiar código'}</button>
                </div>
                <div className="mt-3 flex flex-wrap gap-4">
                  <button type="button" onClick={copyEditLink} className="font-semibold underline underline-offset-4">{editCopied ? 'Enlace copiado' : 'Copiar enlace privado'}</button>
                  <button type="button" onClick={downloadEditKit} className="underline underline-offset-4">Descargar kit completo</button>
                </div>
              </>
            ) : (
              <div className="mt-3">
                <p>El código no está guardado en este navegador. Puedes recuperar el acceso con el email de la tarjeta.</p>
                <div className="mt-2 flex flex-wrap gap-4">
                  <Link to="/recuperar" className="font-semibold underline underline-offset-4">Recuperar por email</Link>
                  <button type="button" onClick={copyEditLink} className="underline underline-offset-4">{editCopied ? 'Enlace copiado' : 'Copiar enlace privado'}</button>
                </div>
              </div>
            )}
          </div>
          <div className="mt-4 rounded-xl border border-ink/10 bg-white/55 px-4 py-3 text-xs leading-5 text-ink/65">
            <p className="font-semibold text-ink">¿También tienes un negocio?</p>
            <p className="mt-1">Negocio Visible prepara una ficha con QR, cartel y tus servicios. Hay 5 fichas de lanzamiento sin coste de alta hasta el 10 de enero.</p>
            <a className="mt-2 inline-block font-semibold underline underline-offset-4 hover:text-clay" href="https://negocio.pruebapublica.com/alta/?utm_source=tarjeta-viva&amp;utm_medium=success&amp;utm_campaign=negocio-lanzamiento-2026">Ver Negocio Visible ↗</a>
          </div>
          {card.is_premium ? <p className="mt-4 rounded-xl bg-moss/10 px-4 py-3 text-xs font-semibold text-ink/70">Pro activo: plantilla premium y sin marca.</p> : billing && (
            <button type="button" onClick={activatePro} disabled={paying} className="mt-4 w-full rounded-xl bg-clay px-5 py-3 text-sm font-bold text-white transition hover:bg-ink disabled:opacity-60">
              {paying ? 'Abriendo pago…' : 'Activar Pro · 9,90 €/año'}
            </button>
          )}
          <div className="mt-4 flex flex-wrap gap-5">
            <Link to={editPath(card)} className="text-xs font-semibold text-ink underline underline-offset-4 hover:text-clay">Editar tarjeta</Link>
            <Link to={`/mis-estadisticas/${card.id}#${editToken(card)}`} className="text-xs text-ink/50 underline underline-offset-4 hover:text-clay">Ver estadísticas</Link>
            <Link to="/" className="text-xs text-ink/50 underline underline-offset-4 hover:text-clay">Crear otra tarjeta</Link>
          </div>
        </div>
        <div className="rounded-2xl bg-white/55 p-5 ring-1 ring-ink/10 sm:p-8">
          <div className="mx-auto max-w-xs rounded-xl bg-paper p-4 ring-1 ring-ink/10">
            <img src={qrUrl(card)} alt={`Código QR de la tarjeta de ${card.name}`} className="block w-full rounded-lg" />
            <p className="mt-4 text-center text-[10px] uppercase tracking-[0.16em] text-ink/45">Apunta al enlace público</p>
            <p className="mt-2 break-all text-center text-xs font-semibold text-ink">{publicUrl(card)}</p>
          </div>
        </div>
      </section>
    </Layout>
  );
}
