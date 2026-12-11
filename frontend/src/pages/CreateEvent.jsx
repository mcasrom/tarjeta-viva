import { useNavigate } from 'react-router-dom';
import { createEvent } from '../lib/api';
import { rememberEventToken } from '../lib/eventEdit';
import EventForm from '../components/EventForm';
import Layout from '../components/Layout';

export default function CreateEvent() {
  const navigate = useNavigate();
  async function submit(form) {
    const event = await createEvent(form);
    rememberEventToken(event.id, event.edit_url);
    navigate(`/evento-exito/${event.id}`, { state: { event } });
  }
  return <Layout compact><section className="mx-auto max-w-3xl px-5 py-10 sm:px-8 lg:py-16"><p className="mb-4 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.22em] text-clay-dark"><span className="h-px w-8 bg-clay" />Evento · QR</p><h1 className="font-display text-5xl leading-[0.98] tracking-[-0.04em] sm:text-6xl">Un QR para un momento concreto.</h1><p className="mt-5 max-w-xl text-[15px] leading-7 text-ink/70">Crea una página de evento con fecha de inicio y fin. El QR se imprime una vez; el contenido se puede editar y caduca solo. No es una entrada ni un control de acceso.</p><div className="mt-8 rounded-2xl bg-white/55 p-5 ring-1 ring-ink/10 sm:p-7"><EventForm onSubmit={submit} /></div></section></Layout>;
}
