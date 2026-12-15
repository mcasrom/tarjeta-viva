import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import SolucionesLink from '../components/SolucionesLink';
import { eventIcsUrl, eventQrUrl, getEvent } from '../lib/api';

const statusLabel = { upcoming: 'Próximamente', active: 'En curso', ended: 'Finalizado' };
const fmt = (value) => new Date(value).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' });

export default function PublicEvent() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [error, setError] = useState('');
  const [shared, setShared] = useState(false);
  useEffect(() => { getEvent(id, { countView: false }).then(setEvent).catch((err) => setError(err.message)); }, [id]);
  if (error) return <main className="grid min-h-screen place-items-center bg-paper px-5"><div className="max-w-md text-center"><p className="font-display text-3xl">Este evento no existe.</p><Link className="mt-6 inline-block text-sm underline" to="/">Volver</Link></div></main>;
  if (!event) return <main className="grid min-h-screen place-items-center bg-paper text-sm text-ink/60">Abriendo evento…</main>;
  const ended = event.status === 'ended';
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: event.name, url: event.public_url });
      else await navigator.clipboard.writeText(event.public_url);
      setShared(true);
    } catch { /* cancelado */ }
  }
  return <main className="min-h-screen bg-paper px-4 py-6 text-ink sm:px-6 sm:py-10"><div className="mx-auto max-w-lg overflow-hidden rounded-[2rem] border border-ink/15 bg-white/55 shadow-[0_30px_80px_rgba(0,0,0,0.10)]"><div className="px-7 pt-8 sm:px-9 sm:pt-10">{event.logo_url && <img src={event.logo_url} alt="" className="mb-5 h-14 w-14 rounded-2xl object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}<span className="inline-flex rounded-full bg-sand px-3 py-1 text-[9px] font-bold uppercase tracking-[0.17em]">{statusLabel[event.status]}</span><h1 className="mt-6 font-display text-5xl leading-[0.96] tracking-[-0.04em]">{event.name}</h1>{event.organizer && <p className="mt-3 text-sm opacity-70">{event.organizer}</p>}{event.description && <p className="mt-5 whitespace-pre-line text-sm leading-7 opacity-80">{event.description}</p>}<div className="mt-7 grid gap-3 border-t border-ink/10 pt-5 text-sm"><div><span className="block text-[9px] font-bold uppercase tracking-[0.15em] text-ink/55">Inicio</span><span className="mt-1 block">{fmt(event.starts_at)}</span></div><div><span className="block text-[9px] font-bold uppercase tracking-[0.15em] text-ink/55">Fin</span><span className="mt-1 block">{fmt(event.ends_at)}</span></div>{event.location && <div><span className="block text-[9px] font-bold uppercase tracking-[0.15em] text-ink/55">Lugar</span><span className="mt-1 block">{event.location}</span></div>}</div>{ended && <p className="mt-6 rounded-xl bg-sand/60 p-4 text-xs leading-5 text-ink/70">Este evento ha finalizado. El enlace se conserva como archivo; el QR ya no se promociona.</p>}</div><div className="border-t border-ink/10 px-7 py-5 sm:px-9"><div className="flex items-center gap-4"><img src={eventQrUrl(event)} alt={`QR de ${event.name}`} className="h-24 w-24 rounded-lg" /><p className="break-all text-[10px] text-ink/55">{event.public_url}</p></div><div className="mt-4 flex flex-wrap gap-3"><a href={eventIcsUrl(event)} className="rounded-xl bg-ink px-4 py-2.5 text-xs font-bold text-paper hover:bg-clay">Añadir a calendario (.ics)</a><a href={`https://wa.me/?text=${encodeURIComponent(`${event.name} · ${event.public_url}`)}`} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-ink/20 px-4 py-2.5 text-xs font-bold hover:border-clay hover:text-clay">Compartir por WhatsApp</a><button type="button" onClick={share} className="rounded-xl border border-ink/20 px-4 py-2.5 text-xs font-bold hover:border-clay hover:text-clay">{shared ? 'Enlace copiado' : 'Compartir'}</button></div></div></div><p className="mx-auto mt-5 max-w-md text-center text-[10px] uppercase tracking-[0.16em] text-ink/50">Tarjeta Viva · eventos</p><SolucionesLink content="event" className="mx-auto mt-2 block w-fit text-[10px] uppercase tracking-[0.16em] text-ink/60 underline decoration-current/30 underline-offset-4 hover:text-clay" /></main>;
}
