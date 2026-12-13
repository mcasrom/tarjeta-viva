import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getVuelveQRPublic, sendVuelveQRMessage } from '../lib/api';
import Layout from '../components/Layout';

export default function VuelveQRPublic() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ message: '', finder_name: '', finder_contact: '', consent: false, website: '' });
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getVuelveQRPublic(id).then(setItem).catch((err) => setError(err.message));
  }, [id]);

  function update(field, value) { setForm((current) => ({ ...current, [field]: value })); }

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!form.consent) { setError('Confirma que aceptas enviar el aviso.'); return; }
    setLoading(true);
    try {
      await sendVuelveQRMessage(id, { message: form.message, finder_name: form.finder_name, finder_contact: form.finder_contact, consent: true, website: form.website });
      setSent(true);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  if (error) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20"><p className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p><Link className="mt-5 inline-block text-sm underline" to="/">Ir a Tarjeta Viva</Link></div></Layout>;
  if (!item) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20 text-sm text-ink/60">Cargando identificador…</div></Layout>;

  return (
    <Layout compact>
      <section className="mx-auto max-w-xl px-5 py-14 sm:px-8 lg:py-20">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-clay">VuelveQR · Objeto encontrado</p>
        <h1 className="font-display text-4xl leading-tight tracking-[-0.03em]">{item.label}</h1>
        <p className="mt-2 text-sm text-ink/60">{item.kind}</p>
        <p className="mt-5 text-sm leading-7 text-ink/65">Si has encontrado este objeto, puedes avisar a su propietario con este formulario. No verás su email ni su teléfono; el aviso se envía de forma privada.</p>

        {sent ? (
          <div className="mt-6 rounded-2xl border border-moss/30 bg-moss/10 p-5 text-sm leading-7 text-ink/70">
            <p className="font-semibold text-ink">Aviso enviado. Gracias.</p>
            <p>El propietario recibirá tu mensaje. Si has dejado un contacto, podrá responderte.</p>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl bg-white/55 p-5 ring-1 ring-ink/10">
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="vq-message">Mensaje para el propietario *</label><textarea id="vq-message" required minLength={5} maxLength={1000} rows={4} value={form.message} onChange={(e) => update('message', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="He encontrado este objeto en…"></textarea></div>
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="vq-finder-name">Tu nombre (opcional)</label><input id="vq-finder-name" maxLength={120} value={form.finder_name} onChange={(e) => update('finder_name', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" /></div>
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="vq-finder-contact">Tu contacto (opcional)</label><input id="vq-finder-contact" maxLength={160} value={form.finder_contact} onChange={(e) => update('finder_contact', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="Email o teléfono si quieres que te respondan" /></div>
            <div className="hidden" aria-hidden="true"><label>No rellenar<input tabIndex={-1} value={form.website} onChange={(e) => update('website', e.target.value)} /></label></div>
            <label className="flex items-start gap-3 rounded-xl border border-ink/10 bg-paper/60 p-4 text-xs leading-5 text-ink/65"><input type="checkbox" checked={form.consent} onChange={(e) => update('consent', e.target.checked)} className="mt-0.5 accent-[#c96f4a]" /><span>Confirmo que he encontrado este objeto y acepto enviar el aviso al propietario. Mi mensaje no se publica. <Link className="underline underline-offset-4" to="/privacidad">Privacidad</Link>.</span></label>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}
            <button disabled={loading} className="w-full rounded-xl bg-ink px-5 py-4 text-sm font-bold text-paper transition hover:bg-clay disabled:opacity-60">{loading ? 'Enviando…' : 'Enviar aviso al propietario'}</button>
          </form>
        )}
        <p className="mt-6 text-xs leading-5 text-ink/45">VuelveQR no es un GPS ni un localizador. Solo facilita el contacto con quien ha encontrado el objeto.</p>
      </section>
    </Layout>
  );
}
