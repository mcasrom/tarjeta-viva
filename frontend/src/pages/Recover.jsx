import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getConfig, recoverCard, requestEmailRecovery } from '../lib/api';
import { rememberRecovery } from '../lib/edit';
import Layout from '../components/Layout';

export default function Recover() {
  const [id, setId] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [emailRecovery, setEmailRecovery] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [emailLoading, setEmailLoading] = useState(false);

  useEffect(() => { getConfig().then((config) => setEmailRecovery(Boolean(config.emailRecovery))).catch(() => {}); }, []);

  async function requestEmail(event) {
    event.preventDefault(); setEmailError(''); setEmailSent(false); setEmailLoading(true);
    try {
      await requestEmailRecovery(email.trim());
      setEmailSent(true);
    } catch (err) { setEmailError(err.message); }
    finally { setEmailLoading(false); }
  }

  async function submit(event) {
    event.preventDefault();
    setError(''); setResult(null); setLoading(true);
    try {
      const data = await recoverCard(id.trim(), code.trim());
      setResult(data);
      localStorage.setItem(`tarjeta-viva-edit-${id.trim()}`, new URL(data.edit_url).hash.slice(1));
      rememberRecovery({ id: id.trim(), recovery_code: data.recovery_code });
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  return (
    <Layout>
      <section className="mx-auto max-w-xl px-5 py-14 sm:px-8 lg:py-20">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-clay">Acceso privado</p>
        <h1 className="font-display text-5xl leading-[0.98] tracking-[-0.04em]">Recuperar una tarjeta.</h1>
        <p className="mt-5 text-sm leading-7 text-ink/65">Si guardaste el código, usa el identificador y el código. Si no lo encuentras, pide un enlace de un solo uso al email con el que creaste la tarjeta. Al recuperarla se genera un acceso nuevo y el anterior deja de funcionar.</p>
        {emailRecovery && (
          <form onSubmit={requestEmail} className="mt-8 space-y-4 rounded-2xl border border-clay/30 bg-amber-50/60 p-5 sm:p-6">
            <h2 className="font-display text-2xl">No tengo el código</h2>
            <p className="text-xs leading-5 text-ink/60">Envía un enlace de un solo uso al email con el que creaste la tarjeta. Caduca en 30 minutos.</p>
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="recovery-email">Email de la tarjeta</label><input id="recovery-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="tu@email.com" /></div>
            {emailError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">{emailError}</p>}
            {emailSent && <p className="rounded-lg bg-moss/10 px-3 py-2 text-xs text-ink/70">Si existe una tarjeta con ese email, recibirás un enlace en unos minutos. Revisa también spam.</p>}
            <button disabled={emailLoading} className="w-full rounded-xl border border-ink/20 px-5 py-3 text-sm font-bold transition hover:border-clay hover:text-clay disabled:opacity-60">{emailLoading ? 'Enviando…' : 'Enviarme enlace por email'}</button>
          </form>
        )}

        <form onSubmit={submit} className="mt-8 space-y-4 rounded-2xl bg-white/55 p-5 ring-1 ring-ink/10 sm:p-6">
          <h2 className="font-display text-2xl">Tengo el código</h2>
          <p className="text-xs leading-5 text-ink/60">El identificador está en la URL pública: <code>/tarjeta/&lt;id&gt;</code>. El código se muestra al crear la tarjeta y en el kit de recuperación.</p>
          <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="card-id">Identificador de la tarjeta</label><input id="card-id" required value={id} onChange={(e) => setId(e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="RvFVyV-MwX" /></div>
          <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="recovery-code">Código de recuperación</label><input id="recovery-code" required value={code} onChange={(e) => setCode(e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 font-mono text-sm outline-none focus:border-clay" placeholder="Código del kit de recuperación" /></div>
          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}
          {result && <div className="rounded-lg bg-moss/10 p-3 text-xs leading-5 text-ink/70"><p className="font-semibold text-ink">Recuperada. Guarda el nuevo kit.</p><a className="mt-2 block break-all underline underline-offset-4" href={result.edit_url}>Abrir enlace de edición</a><p className="mt-2">Nuevo código: <code className="break-all">{result.recovery_code}</code></p></div>}
          <button disabled={loading} className="w-full rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper transition hover:bg-clay disabled:opacity-60">{loading ? 'Comprobando…' : 'Recuperar acceso'}</button>
        </form>
        <p className="mt-5 text-xs text-ink/45">{emailRecovery ? 'Si no guardaste el código, usa el enlace por email de arriba. ' : 'La recuperación por email no está configurada en este momento. '} ¿Solo quieres ver tus tarjetas? <Link className="underline underline-offset-4" to="/mis-tarjetas">Mis tarjetas</Link> · <Link className="underline underline-offset-4" to="/">Volver</Link></p>
      </section>
    </Layout>
  );
}
