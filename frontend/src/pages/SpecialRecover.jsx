import { useState } from 'react';
import { Link } from 'react-router-dom';
import { recoverSpecial } from '../lib/api';
import Layout from '../components/Layout';

export default function SpecialRecover() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  async function submit(event) {
    event.preventDefault(); setError(''); setStatus(''); setLoading(true);
    try {
      const data = await recoverSpecial(email);
      setStatus(data.message || 'Si existe alguna tarjeta con ese email, recibirás los enlaces.');
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  }
  return (
    <Layout compact>
      <section className="mx-auto max-w-xl px-5 py-16 sm:px-8 lg:py-24">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-clay-dark">Tarjeta Viva Especiales · Mis tarjetas</p>
        <h1 className="mt-3 font-display text-5xl leading-[0.98] tracking-[-0.04em]">Recuperar la gestión.</h1>
        <p className="mt-5 text-sm leading-7 text-ink/65">Escribe el email que indicaste al publicar. Si hay tarjetas asociadas, recibirás un correo con los enlaces privados para editarlas o retirarlas. Solo funciona si indicaste un email al crear la tarjeta: si no lo hiciste, la recuperación solo es posible con el enlace de gestión que guardaste. No hay cuentas ni contraseñas.</p>
        <form onSubmit={submit} className="mt-8 space-y-4 rounded-2xl bg-white/55 p-5 ring-1 ring-ink/10 sm:p-6">
          <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/70" htmlFor="recover-email">Email</label><input id="recover-email" type="email" required maxLength={160} value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="tu@email.com" /></div>
          {status && <p role="status" className="rounded-lg bg-moss/10 px-3 py-2 text-xs text-ink/70">{status}</p>}
          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}
          <button disabled={loading} className="w-full rounded-xl bg-ink px-5 py-4 text-sm font-bold text-paper hover:bg-clay disabled:opacity-60">{loading ? 'Enviando…' : 'Enviar enlaces de gestión'}</button>
        </form>
        <div className="mt-6 flex flex-wrap gap-5 text-xs"><Link to="/felicitaciones" className="font-semibold underline underline-offset-4 hover:text-clay">Crear una tarjeta</Link><Link to="/mis-tarjetas" className="underline underline-offset-4 hover:text-clay">Mis tarjetas y QR</Link></div>
      </section>
    </Layout>
  );
}
