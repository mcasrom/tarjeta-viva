import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deleteEvent, getEvent, updateEvent } from '../lib/api';
import { eventToken } from '../lib/eventEdit';
import EventForm from '../components/EventForm';
import Layout from '../components/Layout';

export default function EditEvent() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = eventToken(id);
  const [event, setEvent] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { getEvent(id, { countView: false }).then(setEvent).catch((err) => setError(err.message)); }, [id]);
  async function save(form) { await updateEvent(id, token, form); navigate(`/evento-exito/${id}`); }
  async function remove() { if (!window.confirm('¿Eliminar el evento y desactivar el QR?')) return; await deleteEvent(id, token); navigate('/eventos'); }
  if (!token) return <Layout compact><p className="mx-auto max-w-xl px-5 py-20 text-sm text-red-800">Falta el enlace privado de edición.</p></Layout>;
  if (error) return <Layout compact><p className="mx-auto max-w-xl px-5 py-20 text-sm text-red-800">{error}</p></Layout>;
  if (!event) return <Layout compact><p className="mx-auto max-w-xl px-5 py-20 text-sm text-ink/60">Cargando evento…</p></Layout>;
  return <Layout compact><section className="mx-auto max-w-3xl px-5 py-10 sm:px-8 lg:py-16"><p className="mb-4 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.22em] text-clay-dark"><span className="h-px w-8 bg-clay" />Edición privada</p><h1 className="font-display text-5xl leading-[0.98] tracking-[-0.04em]">Editar evento.</h1><p className="mt-5 text-sm leading-7 text-ink/65">Cambiar los datos no cambia el QR. El enlace privado no se comparte.</p><div className="mt-8 rounded-2xl bg-white/55 p-5 ring-1 ring-ink/10 sm:p-7"><EventForm initial={event} onSubmit={save} submitLabel="Guardar evento" /></div><div className="mt-4 flex justify-between text-xs"><Link to={`/e/${id}`} className="underline underline-offset-4">Ver evento</Link><button type="button" onClick={remove} className="text-red-700 underline underline-offset-4">Eliminar evento</button></div></section></Layout>;
}
