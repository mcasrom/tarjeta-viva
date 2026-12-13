import { useState } from 'react';
import { Link } from 'react-router-dom';
import { createVuelveQR } from '../lib/api';
import Layout from '../components/Layout';

const kinds = ['Maleta', 'Mochila', 'Bolso', 'Cartera', 'Llaves', 'Equipo', 'Otro'];

export default function VuelveQR() {
  const [form, setForm] = useState({ label: '', kind: 'Maleta', owner_name: '', owner_email: '', consent: false });
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!form.consent) { setError('Confirma que aceptas las condiciones y la privacidad.'); return; }
    setLoading(true);
    try {
      const payload = await createVuelveQR({ ...form, consent: undefined });
      setSent(payload.data?.id || true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Layout>
      <section className="mx-auto max-w-xl px-5 py-14 sm:px-8 lg:py-20">
        <div className="flex items-start justify-between gap-5">
          <div>
            <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-clay">VuelveQR · Identificación</p>
            <h1 className="font-display text-5xl leading-[0.98] tracking-[-0.04em]">Si alguien encuentra tus cosas, puede avisarte.</h1>
          </div>
          <img src="/vuelveqr-sticker.svg" alt="" aria-hidden="true" className="hidden h-24 w-24 shrink-0 rotate-6 sm:block" width="96" height="96" />
        </div>
        <p className="mt-5 text-sm leading-7 text-ink/65">Identifica maletas, mochilas, bolsos o llaves con un QR único. Quien lo encuentre podrá avisarte sin ver tu email ni tu teléfono. Sin GPS, sin aplicación y sin cuenta.</p>

        {sent ? (
          <div className="mt-8 rounded-2xl border border-moss/30 bg-moss/10 p-5 text-sm leading-7 text-ink/70">
            <p className="font-semibold text-ink">Identificador creado.</p>
            <p>Te he enviado un enlace para activarlo al email indicado. Hasta que lo actives, el QR no estará operativo.</p>
            <p className="mt-2">Si no llega en unos minutos, revisa spam o vuelve a crear el identificador.</p>
            <Link to="/" className="mt-4 inline-block text-xs font-semibold underline underline-offset-4">Volver a Tarjeta Viva</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-4 rounded-2xl bg-white/55 p-5 ring-1 ring-ink/10 sm:p-6">
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="vq-label">Qué quieres identificar *</label><input id="vq-label" required minLength={2} maxLength={120} value={form.label} onChange={(e) => update('label', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="Maleta negra de cabina" /></div>
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="vq-kind">Tipo</label><select id="vq-kind" value={form.kind} onChange={(e) => update('kind', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay">{kinds.map((kind) => <option key={kind} value={kind}>{kind}</option>)}</select></div>
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="vq-name">Tu nombre (opcional)</label><input id="vq-name" maxLength={120} value={form.owner_name} onChange={(e) => update('owner_name', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="No se publica" /></div>
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="vq-email">Email para recibir avisos *</label><input id="vq-email" type="email" required maxLength={160} value={form.owner_email} onChange={(e) => update('owner_email', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="tu@email.com" /></div>
            <label className="flex items-start gap-3 rounded-xl border border-ink/10 bg-paper/60 p-4 text-xs leading-5 text-ink/65"><input type="checkbox" checked={form.consent} onChange={(e) => update('consent', e.target.checked)} className="mt-0.5 accent-[#c96f4a]" /><span>Acepto que se guarde este identificador y que los avisos se envíen a mi email. No se publica mi dirección. <Link className="underline underline-offset-4" to="/privacidad">Privacidad</Link>.</span></label>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}
            <button disabled={loading} className="w-full rounded-xl bg-ink px-5 py-4 text-sm font-bold text-paper transition hover:bg-clay disabled:opacity-60">{loading ? 'Creando…' : 'Crear mi VuelveQR'}</button>
            <p className="text-center text-[10px] leading-4 text-ink/60">El QR no contiene tu email ni tu teléfono. No hay GPS ni seguimiento.</p>
          </form>
        )}

        <div className="mt-6 rounded-xl border border-ink/10 bg-white/55 p-4 text-xs leading-6 text-ink/65">
          <p><strong className="text-ink">Cómo funciona:</strong> creas el identificador, activas el enlace por email, imprimes el QR y lo pones en tu objeto. Quien lo encuentre escanea y te envía un aviso privado.</p>
        </div>
      </section>
    </Layout>
  );
}
