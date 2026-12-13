import { useState } from 'react';
import { Link } from 'react-router-dom';
import { requestVuelveQRManage } from '../lib/api';
import Layout from '../components/Layout';

export default function VuelveQRRecover() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError(''); setLoading(true);
    try {
      await requestVuelveQRManage(email.trim());
      setSent(true);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  return (
    <Layout compact>
      <section className="mx-auto max-w-xl px-5 py-14 sm:px-8 lg:py-20">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-clay">VuelveQR · Acceso privado</p>
        <h1 className="font-display text-4xl leading-tight tracking-[-0.03em]">Recuperar la gestión.</h1>
        <p className="mt-4 text-sm leading-7 text-ink/65">Si perdiste el enlace de gestión, escribe el email con el que creaste tus VuelveQR. Te enviaré un enlace nuevo para cada identificador. Los enlaces anteriores dejarán de funcionar.</p>
        {sent ? (
          <div className="mt-6 rounded-2xl border border-moss/30 bg-moss/10 p-5 text-sm leading-7 text-ink/70">
            <p className="font-semibold text-ink">Solicitud recibida.</p>
            <p>Si existe alguna cuenta con ese email, recibirás los enlaces en unos minutos. Revisa también spam.</p>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl border border-clay/30 bg-amber-50/60 p-5 sm:p-6">
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="vq-recover-email">Email</label><input id="vq-recover-email" type="email" required maxLength={160} value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="tu@email.com" /></div>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}
            <button disabled={loading} className="w-full rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper hover:bg-clay disabled:opacity-60">{loading ? 'Enviando…' : 'Enviarme los enlaces'}</button>
          </form>
        )}
        <p className="mt-5 text-xs leading-5 text-ink/45">Por seguridad, los enlaces nuevos invalidan los anteriores. No los compartas. <Link className="underline underline-offset-4" to="/vuelveqr">Volver a VuelveQR</Link>.</p>
      </section>
    </Layout>
  );
}
