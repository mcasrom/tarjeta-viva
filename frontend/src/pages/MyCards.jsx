import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getConfig, requestCardList } from '../lib/api';
import Layout from '../components/Layout';

export default function MyCards() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailRecovery, setEmailRecovery] = useState(true);

  useEffect(() => { document.title = 'Mis tarjetas · Tarjeta Viva'; getConfig().then((config) => setEmailRecovery(Boolean(config.emailRecovery))).catch(() => {}); }, []);

  async function submit(event) {
    event.preventDefault();
    setError(''); setSent(false); setLoading(true);
    try {
      await requestCardList(email.trim());
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Layout>
      <section className="mx-auto max-w-xl px-5 py-14 sm:px-8 lg:py-20">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-clay">Acceso privado</p>
        <h1 className="font-display text-5xl leading-[0.98] tracking-[-0.04em]">Mis tarjetas y QR.</h1>
        <p className="mt-5 text-sm leading-7 text-ink/65">Introduce el email con el que creaste tus tarjetas y VuelveQR. Te envío un enlace de un solo uso para verlos, poner una nota privada, desactivar identificadores o eliminar lo que ya no uses. No cambia el enlace de edición ni el código de recuperación.</p>
        <p className="mt-3 rounded-xl border border-ink/10 bg-white/55 px-4 py-3 text-xs leading-5 text-ink/60">Mismo email y mismo panel, pero identificadores distintos: cada Tarjeta Viva y cada VuelveQR tiene su propio QR y su propia página.</p>

        {emailRecovery ? (
          <form onSubmit={submit} className="mt-8 space-y-4 rounded-2xl border border-clay/30 bg-amber-50/60 p-5 sm:p-6">
            <div>
              <label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="cards-email">Email de la cuenta</label>
              <input id="cards-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="tu@email.com" />
            </div>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}
            {sent && <p className="rounded-lg bg-moss/10 px-3 py-2 text-xs text-ink/70">Si existe alguna tarjeta o VuelveQR con ese email, recibirás un enlace en unos minutos. Revisa también spam.</p>}
            <button disabled={loading} className="w-full rounded-xl border border-ink/20 px-5 py-3 text-sm font-bold transition hover:border-clay hover:text-clay disabled:opacity-60">{loading ? 'Enviando…' : 'Enviarme el enlace'}</button>
            <p className="text-xs leading-5 text-ink/55">El enlace caduca en 30 minutos y solo se puede usar una vez.</p>
          </form>
        ) : (
          <p className="mt-8 rounded-xl border border-ink/10 bg-white/55 p-4 text-sm text-ink/65">El acceso por email no está configurado en este momento. Puedes usar <Link className="underline underline-offset-4" to="/recuperar">Recuperar acceso</Link> con el código de una tarjeta.</p>
        )}

        <div className="mt-6 rounded-xl border border-ink/10 bg-white/55 p-4 text-xs leading-6 text-ink/65">
          <p><strong className="text-ink">¿Solo quieres editar una tarjeta?</strong> Usa <Link className="underline underline-offset-4" to="/recuperar">Recuperar acceso</Link> con el identificador y el código. Si no guardaste el código, también puedes pedir un enlace por email desde allí.</p>
        </div>
      </section>
    </Layout>
  );
}
