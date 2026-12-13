import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { activateVuelveQR } from '../lib/api';
import { tokenFromHash } from '../lib/edit';
import Layout from '../components/Layout';

export default function VuelveQRActivate() {
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = tokenFromHash();
    if (!token) { setError('Falta el enlace de activación.'); return; }
    activateVuelveQR(token)
      .then((data) => {
        setResult(data);
        try { localStorage.setItem(`vuelveqr-token-${data.id}`, token); } catch { /* sin almacenamiento */ }
      })
      .catch((err) => setError(err.message));
  }, []);

  return (
    <Layout>
      <section className="mx-auto max-w-xl px-5 py-14 sm:px-8 lg:py-20">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-clay">VuelveQR · Activación</p>
        <h1 className="font-display text-4xl leading-tight tracking-[-0.03em]">Activar identificador.</h1>
        {error && <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p>}
        {!error && !result && <p className="mt-6 text-sm text-ink/60">Activando…</p>}
        {result && (
          <div className="mt-6 rounded-2xl border border-moss/30 bg-moss/10 p-5 text-sm leading-7 text-ink/70">
            <p className="font-semibold text-ink">Activado: {result.label}</p>
            <p>El QR ya puede usarse. Guarda este acceso para gestionar los avisos y descargar el identificador.</p>
            <Link className="mt-4 inline-block rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper hover:bg-clay" to={`/vuelveqr/${result.id}#${new URL(result.edit_url).hash.slice(1)}`}>Gestionar y descargar</Link>
          </div>
        )}
        <Link to="/" className="mt-6 inline-block text-xs underline underline-offset-4">Volver a Tarjeta Viva</Link>
      </section>
    </Layout>
  );
}
