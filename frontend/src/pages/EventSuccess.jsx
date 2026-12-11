import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { eventQrSvgUrl, eventQrUrl, getEvent } from '../lib/api';
import { eventToken, rememberEventToken } from '../lib/eventEdit';
import Layout from '../components/Layout';

export default function EventSuccess() {
  const { id } = useParams();
  const location = useLocation();
  const [event, setEvent] = useState(location.state?.event || null);
  const [error, setError] = useState('');
  useEffect(() => { if (!event) getEvent(id, { countView: false }).then(setEvent).catch((err) => setError(err.message)); }, [event, id]);
  useEffect(() => { rememberEventToken(id, event?.edit_url); }, [event, id]);
  if (error) return <Layout compact><p className="mx-auto max-w-xl px-5 py-20 text-sm text-red-800">{error}</p></Layout>;
  if (!event) return <Layout compact><p className="mx-auto max-w-xl px-5 py-20 text-sm text-ink/60">Cargando evento…</p></Layout>;
  const token = eventToken(id);
  return <Layout compact><section className="mx-auto grid max-w-4xl gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[1fr_1fr] lg:items-center lg:py-20"><div><p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-moss">Evento creado</p><h1 className="font-display text-4xl leading-tight tracking-[-0.03em] sm:text-5xl">Ya tiene fecha.</h1><p className="mt-4 text-sm leading-7 text-ink/65">Comparte este QR o el enlace. Al llegar la fecha de fin, la página mostrará el evento como finalizado.</p><div className="mt-7 flex flex-wrap gap-3"><a href={eventQrUrl(event)} download={`evento-${event.id}.png`} className="rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper">Descargar QR</a><a href={eventQrSvgUrl(event)} download={`evento-${event.id}.svg`} className="rounded-xl border border-ink/20 px-5 py-3 text-sm font-bold">QR SVG</a><a href={event.public_url} target="_blank" rel="noreferrer" className="rounded-xl border border-ink/20 px-5 py-3 text-sm font-bold">Abrir evento</a></div><div className="mt-6 flex flex-wrap gap-5 text-xs"><Link to={`/editar-evento/${id}#${token}`} className="underline underline-offset-4">Editar evento</Link><Link to="/eventos" className="underline underline-offset-4">Crear otro</Link></div></div><div className="rounded-2xl bg-white/55 p-5 ring-1 ring-ink/10 sm:p-8"><img src={eventQrUrl(event)} alt={`QR de ${event.name}`} className="mx-auto block w-full max-w-xs rounded-xl" /><p className="mt-4 text-center text-[10px] uppercase tracking-[0.16em] text-ink/55">Apunta al evento</p><p className="mt-2 break-all text-center text-xs font-semibold text-ink">{event.public_url}</p></div></section></Layout>;
}
