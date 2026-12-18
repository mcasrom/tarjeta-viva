import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getSpecialCard, specialCardPngUrl } from '../lib/api';
import { isMapUrl } from '../lib/map';
import SolucionesLink from '../components/SolucionesLink';

export default function SpecialPublic() {
  const { id } = useParams();
  const [card, setCard] = useState(null);
  const [error, setError] = useState('');
  const [shared, setShared] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const previousFocusRef = useRef(null);
  const touchStartX = useRef(null);
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    getSpecialCard(id).then((data) => { setCard(data); document.title = `${data.title} · Tarjeta Viva Especiales`; }).catch((err) => setError(err.message));
  }, [id]);
  useEffect(() => { setSlide(0); }, [id]);
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!media) return undefined;
    const update = () => setReduceMotion(Boolean(media.matches));
    update();
    media.addEventListener?.('change', update);
    return () => media.removeEventListener?.('change', update);
  }, []);
  const lightboxOpen = lightbox !== null;
  const imageCount = card ? (card.image_url ? 1 : 0) + (card.album?.length || 0) : 0;
  useEffect(() => { if (lightbox !== null) setSlide(lightbox); }, [lightbox]);
  useEffect(() => {
    if (imageCount < 2 || paused || userPaused || lightboxOpen || reduceMotion) return undefined;
    const timer = window.setInterval(() => setSlide((current) => (current + 1) % imageCount), 5000);
    return () => window.clearInterval(timer);
  }, [imageCount, paused, userPaused, lightboxOpen, reduceMotion]);
  useEffect(() => {
    if (!lightboxOpen) return undefined;
    const total = (card?.image_url ? 1 : 0) + (card?.album?.length || 0);
    const focusable = () => Array.from(dialogRef.current?.querySelectorAll('button:not([disabled])') || []);
    const onKey = (event) => {
      if (event.key === 'Escape') { setLightbox(null); return; }
      if (event.key === 'ArrowRight' && total > 1) { setLightbox((current) => (current + 1) % total); return; }
      if (event.key === 'ArrowLeft' && total > 1) { setLightbox((current) => (current - 1 + total) % total); return; }
      if (event.key !== 'Tab') return;
      const items = focusable();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || !items.includes(document.activeElement))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !items.includes(document.activeElement))) { event.preventDefault(); first.focus(); }
    };
    closeButtonRef.current?.focus();
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [lightboxOpen, card]);

  if (error) return <main className="grid min-h-screen place-items-center bg-[#0b2f2a] px-5 text-center text-[#fff8ef]"><div><p className="font-display text-4xl">Esta tarjeta no está disponible.</p><Link to="/felicitaciones" className="mt-6 inline-block text-sm underline underline-offset-4">Crear una tarjeta</Link></div></main>;
  if (!card) return <main className="grid min-h-screen place-items-center bg-[#0b2f2a] text-sm text-[#fff8ef]/70">Abriendo tarjeta…</main>;
  const colors = card.template_colors || { background: '#0b2f2a', secondary: '#103a33', accent: '#d2ad68', text: '#fff8ef', soft: '#f4e8d3' };
  const images = [card.image_url, ...(card.album || [])].filter(Boolean);
  const activeSlide = images.length ? slide % images.length : 0;
  const albumOffset = card.image_url ? 1 : 0;
  const sized = (url, width) => `${url}${url.includes('?') ? '&' : '?'}w=${width}`;
  const formatSize = (bytes) => bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
  const mapLinks = (card.links || []).filter((link) => link.label === 'Mapa');
  const mapLink = mapLinks.find((link) => isMapUrl(link.url));
  const otherLinks = (card.links || []).filter((link) => link !== mapLink);
  function openLightbox(index) {
    previousFocusRef.current = document.activeElement;
    setLightbox(index);
  }
  function goToSlide(index) {
    if (!images.length) return;
    setSlide((index + images.length) % images.length);
  }
  function moveSlide(delta) {
    goToSlide(activeSlide + delta);
  }
  function moveLightbox(delta) {
    if (images.length < 2) return;
    setLightbox((current) => (current + delta + images.length) % images.length);
  }
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: card.title, url: card.public_url });
      else await navigator.clipboard.writeText(card.public_url);
      setShared(true);
    } catch { /* cancelado */ }
  }
  return (
    <main className="min-h-screen px-4 py-5 sm:px-6 sm:py-10" style={{ backgroundColor: colors.background, color: colors.text }}>
      <div className="mx-auto max-w-2xl overflow-hidden rounded-[2rem] border shadow-[0_30px_90px_rgba(0,0,0,.28)]" style={{ borderColor: `${colors.accent}99`, backgroundColor: colors.secondary }}>
        <div className="px-6 pb-8 pt-9 sm:px-10 sm:pt-12">
          <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-[0.22em]" style={{ color: colors.accent }}><span>{card.template_eyebrow || "Tarjeta Viva"}</span><span>Tarjeta Viva</span></div>
          {images.length > 0 && (
            <div className="relative mt-6" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlurCapture={() => setPaused(false)} onTouchStart={() => setPaused(true)} onTouchEnd={() => setPaused(false)}>
              <div className="relative overflow-hidden rounded-2xl bg-black/10 ring-1 ring-[#d2ad68]/30">
                {images.map((image, index) => {
                  const isMain = Boolean(card.image_url) && index === 0;
                  const albumNumber = index - albumOffset + 1;
                  return (
                    <button key={`${image}-${index}`} type="button" onClick={() => openLightbox(index)} tabIndex={index === activeSlide ? 0 : -1} aria-hidden={index !== activeSlide} className={`block w-full cursor-zoom-in ${index === activeSlide ? 'relative' : 'pointer-events-none absolute inset-0'}`} aria-label={isMain ? 'Ampliar imagen principal' : `Ampliar recuerdo ${albumNumber}`}>
                      <img src={sized(image, 900)} alt={isMain ? card.title : `Recuerdo ${albumNumber}`} fetchPriority={isMain ? 'high' : undefined} decoding="async" loading={index === activeSlide ? 'eager' : 'lazy'} className={`max-h-96 w-full rounded-2xl bg-black/10 object-contain ${reduceMotion ? '' : 'transition-opacity duration-500'} ${index === activeSlide ? 'opacity-100' : 'opacity-0'}`} />
                    </button>
                  );
                })}
              </div>
              {images.length > 1 && (
                <>
                  <button type="button" onClick={() => moveSlide(-1)} aria-label="Imagen anterior" className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/55 px-3 py-2 text-lg text-white hover:bg-black/75 focus:outline-none focus:ring-2 focus:ring-[#d2ad68]">‹</button>
                  <button type="button" onClick={() => moveSlide(1)} aria-label="Imagen siguiente" className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/55 px-3 py-2 text-lg text-white hover:bg-black/75 focus:outline-none focus:ring-2 focus:ring-[#d2ad68]">›</button>
                  <div className="mt-3 flex items-center justify-center gap-2" role="group" aria-label="Fotos de la tarjeta">
                    {images.map((_, index) => (
                      <button key={index} type="button" onClick={() => goToSlide(index)} aria-label={`Ver imagen ${index + 1}`} aria-current={index === activeSlide ? 'true' : undefined} className={`h-2.5 rounded-full ${reduceMotion ? '' : 'transition-all'} ${index === activeSlide ? 'w-6 bg-[#d2ad68]' : 'w-2.5 bg-[#d2ad68]/35 hover:bg-[#d2ad68]/60'}`} />
                    ))}
                    <span className="ml-2 text-[10px] font-bold tabular-nums text-[#d2ad68]">{activeSlide + 1} / {images.length}</span>
                    {!reduceMotion && <button type="button" onClick={() => { setUserPaused((current) => !current); setPaused(false); }} aria-pressed={userPaused} aria-label={userPaused ? 'Reanudar rotación de fotos' : 'Pausar rotación de fotos'} className="ml-1 rounded-full border border-[#d2ad68]/50 px-2.5 py-1 text-[10px] font-bold text-[#d2ad68] hover:bg-[#d2ad68]/10">{userPaused ? '▶ Reanudar' : '❚❚ Pausar'}</button>}
                  </div>
                </>
              )}
            </div>
          )}
          {card.album?.length > 0 && (
            <div className="mt-3 grid grid-cols-3 gap-2">
              {card.album.map((image, index) => {
                const imageIndex = index + albumOffset;
                const isActive = activeSlide === imageIndex;
                return (
                  <button key={`${image}-${index}`} type="button" onClick={() => goToSlide(imageIndex)} className={`cursor-pointer overflow-hidden rounded-xl ring-2 ${isActive ? 'ring-[#d2ad68]' : 'ring-transparent hover:ring-[#d2ad68]/40'}`} aria-label={`Ver recuerdo ${index + 1}`} aria-current={isActive ? 'true' : undefined}>
                    <img src={sized(image, 360)} srcSet={`${sized(image, 240)} 240w, ${sized(image, 360)} 360w, ${sized(image, 720)} 720w`} sizes="(min-width: 640px) 180px, 30vw" alt={`Recuerdo ${index + 1}`} loading="lazy" decoding="async" className="h-24 w-full rounded-xl bg-black/10 object-contain sm:h-32" />
                  </button>
                );
              })}
            </div>
          )}
          <h1 className="mt-7 font-display text-5xl leading-[0.98] tracking-[-0.04em] text-[#fff8ef] sm:text-6xl">{card.title}</h1>
          <p className="mt-6 whitespace-pre-line text-[15px] leading-8 text-[#f4e8d3]/85">{card.message}</p>
          {card.signature && <p className="mt-5 whitespace-pre-line font-display text-2xl italic" style={{ color: colors.accent }}>{card.signature}</p>}
          {card.attachment && <div className="mt-7 rounded-2xl border p-4" style={{ borderColor: `${colors.accent}55`, backgroundColor: `${colors.background}66` }}><p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: colors.accent }}>Documento adjunto</p><p className="mt-2 break-all text-sm text-[#f4e8d3]/85">{card.attachment.filename}</p><p className="mt-1 text-[10px] text-[#fff8ef]/45">PDF · {formatSize(card.attachment.size)} · se descarga como archivo</p><a href={card.attachment.url} download={card.attachment.filename} rel="nofollow noopener noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#d2ad68]/60 px-4 py-2 text-xs font-bold text-[#d2ad68] hover:bg-[#d2ad68]/10">Descargar PDF</a></div>}
          {card.video_url && <a href={card.video_url} target="_blank" rel="nofollow noopener noreferrer" className="mt-7 inline-flex items-center gap-2 rounded-full border border-[#d2ad68]/50 px-4 py-2 text-xs font-bold text-[#d2ad68] hover:bg-[#d2ad68]/10">Ver vídeo ↗</a>}
          {mapLink && <div className="mt-7"><a href={mapLink.url} target="_blank" rel="nofollow noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-[#d2ad68]/60 px-4 py-2 text-xs font-bold text-[#d2ad68] hover:bg-[#d2ad68]/10">Ver punto en el mapa ↗</a><p className="mt-2 text-[10px] leading-4 text-[#fff8ef]/45">Enlace externo; cualquiera con la tarjeta puede verlo.</p></div>}
          {(card.negocio_url || otherLinks.length > 0) && <div className="mt-7 flex flex-wrap gap-3">{[card.negocio_url ? { label: 'Ver ficha en Negocio Visible', url: card.negocio_url } : null, ...otherLinks].filter(Boolean).map((link) => <a key={`${link.label}-${link.url}`} href={link.url} target="_blank" rel="nofollow noopener noreferrer" className="rounded-full border border-[#d2ad68]/50 px-4 py-2 text-xs font-bold text-[#d2ad68] hover:bg-[#d2ad68]/10">{link.label} ↗</a>)}</div>}
        </div>
        <div className="border-t border-[#d2ad68]/25 bg-[#0b2f2a]/50 px-6 py-6 sm:px-10">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
            <img src={card.qr_url} alt={`QR de ${card.title}`} className="h-28 w-28 rounded-xl bg-[#fffdf8] p-2" />
            <div className="min-w-0 flex-1 text-center sm:text-left"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#d2ad68]">Guarda o comparte</p><p className="mt-1 break-all text-[11px] text-[#f4e8d3]/60">{card.public_url}</p></div>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={`https://wa.me/?text=${encodeURIComponent(`${card.title} · ${card.public_url}`)}`} target="_blank" rel="nofollow noopener noreferrer" className="rounded-xl bg-[#d2ad68] px-4 py-3 text-xs font-bold text-[#0b2f2a] hover:bg-[#fff8ef]">Compartir por WhatsApp</a>
            <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(card.public_url)}`} target="_blank" rel="nofollow noopener noreferrer" className="rounded-xl border border-[#d2ad68]/50 px-4 py-3 text-xs font-bold text-[#d2ad68] hover:bg-[#d2ad68]/10">Facebook</a>
            <a href={specialCardPngUrl(card.id)} download={`tarjeta-${card.id}.png`} className="rounded-xl border border-[#d2ad68]/50 px-4 py-3 text-xs font-bold text-[#d2ad68] hover:bg-[#d2ad68]/10">Descargar tarjeta</a>
            <a href={card.qr_url} download={`qr-${card.id}.png`} className="rounded-xl border border-[#d2ad68]/50 px-4 py-3 text-xs font-bold text-[#d2ad68] hover:bg-[#d2ad68]/10">Descargar QR</a>
            <button type="button" onClick={share} className="rounded-xl border border-[#d2ad68]/50 px-4 py-3 text-xs font-bold text-[#d2ad68] hover:bg-[#d2ad68]/10">{shared ? 'Enlace copiado' : 'Compartir'}</button>
          </div>
        </div>
      </div>
      <p className="mx-auto mt-6 max-w-md text-center text-[10px] uppercase tracking-[0.18em] text-[#fff8ef]/35">Tarjeta Viva · Especiales con QR</p>
      {card.template !== 'condolence' && <p className="mx-auto mt-2 max-w-md text-center text-[10px] leading-4 text-[#fff8ef]/60"><SolucionesLink content={card.template === 'memory' ? 'special-memory' : 'special'} className="underline decoration-current/30 underline-offset-4 hover:text-[#d2ad68]" /></p>}
      <p className="mx-auto mt-3 max-w-md text-center text-[10px] leading-4 text-[#fff8ef]/45">Contenido publicado por el usuario; Tarjeta Viva no verifica identidad ni titularidad. <a className="underline underline-offset-2" href={`mailto:info@pruebapublica.com?subject=${encodeURIComponent(`Denunciar contenido ${card.id}`)}`}>Denunciar contenido</a>.</p>
      {lightbox !== null && images[lightbox] && (
        <div ref={dialogRef} className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4" role="dialog" aria-modal="true" aria-label="Imagen ampliada" onClick={() => setLightbox(null)}>
          <div className="relative flex max-h-full w-full max-w-5xl items-center justify-center" onClick={(event) => event.stopPropagation()} onTouchStart={(event) => { touchStartX.current = event.touches[0]?.clientX ?? null; }} onTouchEnd={(event) => { if (touchStartX.current === null) return; const delta = (event.changedTouches[0]?.clientX ?? 0) - touchStartX.current; touchStartX.current = null; if (Math.abs(delta) >= 50) moveLightbox(delta < 0 ? 1 : -1); }}>
            <img src={images[lightbox]} alt={`${card.title} · imagen ${lightbox + 1}`} className="max-h-[85vh] max-w-full rounded-xl object-contain shadow-2xl" />
            <button ref={closeButtonRef} type="button" onClick={() => setLightbox(null)} aria-label="Cerrar imagen ampliada" className="absolute right-0 top-0 -translate-y-5 rounded-full bg-white/10 px-3 py-2 text-lg text-white hover:bg-white/20">✕</button>
            {images.length > 1 && <div className="absolute bottom-0 left-1/2 flex -translate-x-1/2 translate-y-5 items-center gap-3 rounded-full bg-black/70 px-3 py-2 text-xs text-white"><button type="button" onClick={() => moveLightbox(-1)} className="px-2 text-lg" aria-label="Imagen anterior">←</button><span>{lightbox + 1} / {images.length}</span><button type="button" onClick={() => moveLightbox(1)} className="px-2 text-lg" aria-label="Imagen siguiente">→</button></div>}
          </div>
        </div>
      )}
    </main>
  );
}
