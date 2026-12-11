import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getStats, publicUrl } from '../lib/api';
import { editToken, tokenFromHash } from '../lib/edit';
import Layout from '../components/Layout';

export default function Stats() {
  const { id } = useParams();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const token = tokenFromHash() || editToken({ id });

  useEffect(() => {
    if (!token) { setError('Falta el enlace privado de estadísticas.'); return; }
    getStats(id, token).then(setStats).catch((err) => setError(err.message));
  }, [id, token]);

  if (error) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20"><p className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p><Link className="mt-5 inline-block text-sm underline" to="/">Volver</Link></div></Layout>;
  if (!stats) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20 text-sm text-ink/60">Cargando estadísticas…</div></Layout>;

  return (
    <Layout compact>
      <section className="mx-auto max-w-3xl px-5 py-12 sm:px-8 lg:py-20">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-moss">Rendimiento</p>
        <h1 className="font-display text-4xl leading-tight tracking-[-0.03em] sm:text-5xl">Tu tarjeta, en cifras.</h1>
        <p className="mt-4 text-sm leading-7 text-ink/65">Vista agregada y simple: visitas, escaneos QR, fecha de creación y plantilla. Sin cookies ni analítica externa. Un escaneo se estima cuando la página se abre desde el QR.</p>
        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-ink/10 bg-white/55 p-5"><span className="text-[9px] font-bold uppercase tracking-[0.16em] text-ink/45">Visitas</span><strong className="mt-3 block font-display text-5xl">{stats.views}</strong></div>
          <div className="rounded-2xl border border-ink/10 bg-white/55 p-5"><span className="text-[9px] font-bold uppercase tracking-[0.16em] text-ink/45">Escaneos QR</span><strong className="mt-3 block font-display text-5xl">{stats.qr_scans || 0}</strong></div>
          <div className="rounded-2xl border border-ink/10 bg-white/55 p-5"><span className="text-[9px] font-bold uppercase tracking-[0.16em] text-ink/45">Plantilla</span><strong className="mt-3 block text-lg capitalize">{stats.template}</strong></div>
          <div className="rounded-2xl border border-ink/10 bg-white/55 p-5"><span className="text-[9px] font-bold uppercase tracking-[0.16em] text-ink/45">Creada</span><strong className="mt-3 block text-sm">{new Date(stats.created_at).toLocaleDateString('es-ES')}</strong></div>
        </div>
        {stats.clicks && Object.keys(stats.clicks).length > 0 && <div className="mt-3 flex flex-wrap gap-2">{Object.entries(stats.clicks).map(([channel, n]) => <span key={channel} className="rounded-full bg-moss/10 px-3 py-2 text-xs">{channel} · {n}</span>)}</div>}
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={publicUrl({ id })} target="_blank" rel="noreferrer" className="rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper transition hover:bg-clay">Abrir tarjeta</a>
          <Link to={`/editar/${id}#${token}`} className="rounded-xl border border-ink/20 px-5 py-3 text-sm font-bold transition hover:border-clay hover:text-clay">Editar tarjeta</Link>
          <Link to="/" className="rounded-xl border border-ink/20 px-5 py-3 text-sm font-bold transition hover:border-clay hover:text-clay">Crear otra</Link>
        </div>
      </section>
    </Layout>
  );
}
