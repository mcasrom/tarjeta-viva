import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { deleteVuelveQR, getVuelveQROwner, rotateVuelveQR, updateVuelveQR } from '../lib/api';
import { tokenFromHash } from '../lib/edit';
import Layout from '../components/Layout';

export default function VuelveQRManage() {
  const { id } = useParams();
  const [token, setToken] = useState('');
  const [item, setItem] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ label: '', kind: '', note: '' });
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const hashToken = tokenFromHash();
    const stored = localStorage.getItem(`vuelveqr-token-${id}`) || '';
    const value = hashToken || stored;
    if (!value) { setError('Falta el enlace de gestión. Ábrelo desde el correo de activación.'); return; }
    setToken(value);
    if (hashToken) { try { localStorage.setItem(`vuelveqr-token-${id}`, hashToken); } catch { /* sin almacenamiento */ } }
    getVuelveQROwner(id, value).then((data) => { setItem(data); setForm({ label: data.label, kind: data.kind, note: data.note || '' }); }).catch((err) => setError(err.message));
  }, [id]);

  async function save(payload) {
    setSaving(true); setError('');
    try { const data = await updateVuelveQR(item?.id || id, token, payload); setItem(data); setForm({ label: data.label, kind: data.kind, note: data.note || '' }); }
    catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }

  async function rotate() {
    if (!window.confirm('¿Renovar el QR? Las etiquetas y pegatinas ya impresas dejarán de funcionar.')) return;
    setSaving(true); setError(''); setNotice('');
    try {
      const data = await rotateVuelveQR(item?.id || id, token);
      setItem(data);
      setForm({ label: data.label, kind: data.kind, note: data.note || '' });
      try { localStorage.setItem(`vuelveqr-token-${data.id}`, token); } catch { /* sin almacenamiento */ }
      window.history.replaceState(null, '', `/vuelveqr/${data.id}#${token}`);
      setNotice('QR renovado. Las etiquetas anteriores ya no funcionan; imprime las nuevas.');
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }

  async function remove() {
    if (!window.confirm('¿Eliminar este identificador y sus avisos?')) return;
    try {
      await deleteVuelveQR(item?.id || id, token);
      setItem({ ...item, active: false, deleted: true });
    } catch (err) { setError(err.message); }
  }

  if (error && !item) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20"><p className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p><div className="mt-5 flex flex-wrap gap-4 text-sm"><Link className="underline" to="/vuelveqr/recuperar">Recuperar enlace</Link><Link className="underline" to="/">Volver</Link></div></div></Layout>;
  if (!item) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20 text-sm text-ink/60">Cargando identificador…</div></Layout>;
  if (item.deleted) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20"><p className="text-sm text-ink/65">Identificador eliminado.</p><Link className="mt-5 inline-block text-sm underline" to="/vuelveqr">Crear otro</Link></div></Layout>;

  return (
    <Layout>
      <section className="mx-auto grid max-w-4xl gap-8 px-5 py-12 sm:px-8 lg:grid-cols-[1fr_1fr] lg:items-start lg:py-20">
        <div>
          <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-clay">VuelveQR · Gestión</p>
          <h1 className="font-display text-4xl leading-tight tracking-[-0.03em]">{item.label}</h1>
          <p className="mt-2 text-sm text-ink/60">{item.kind} · {item.active ? 'Activo' : 'Desactivado'}</p>
          {notice && <p className="mt-3 rounded-lg bg-moss/10 px-3 py-2 text-xs text-ink/70">{notice}</p>}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to={`/vuelveqr/${item.id}/imprimir`} className="rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper hover:bg-clay">Descargar / imprimir</Link>
            <a href={item.public_url} target="_blank" rel="noreferrer" className="rounded-xl border border-ink/20 px-5 py-3 text-sm font-bold hover:border-clay">Abrir página pública</a>
          </div>
          <form onSubmit={(event) => { event.preventDefault(); save({ ...form, owner_name: item.owner_name, active: item.active }); }} className="mt-6 space-y-3 rounded-2xl bg-white/55 p-5 ring-1 ring-ink/10">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink/55">Datos privados</p>
            <div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/50" htmlFor="vq-edit-label">Nombre del objeto</label><input id="vq-edit-label" required maxLength={120} value={form.label} onChange={(e) => setForm((current) => ({ ...current, label: e.target.value }))} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" /></div>
            <div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/50" htmlFor="vq-edit-kind">Tipo</label><input id="vq-edit-kind" required maxLength={80} value={form.kind} onChange={(e) => setForm((current) => ({ ...current, kind: e.target.value }))} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" /></div>
            <div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/50" htmlFor="vq-edit-note">Nota privada</label><input id="vq-edit-note" maxLength={160} value={form.note} onChange={(e) => setForm((current) => ({ ...current, note: e.target.value }))} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" placeholder="Ej. Maleta Australia" /><p className="mt-1 text-[10px] text-ink/45">Solo se ve aquí. No se publica.</p></div>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}
            <button disabled={saving} className="w-full rounded-lg bg-ink px-4 py-2.5 text-xs font-bold text-paper hover:bg-clay disabled:opacity-60">{saving ? 'Guardando…' : 'Guardar datos'}</button>
          </form>
          <div className="mt-5 rounded-2xl bg-white/55 p-5 ring-1 ring-ink/10">
            <img src={item.qr_url} alt={`QR de ${item.label}`} className="mx-auto w-56 rounded-xl bg-paper p-3" />
            <p className="mt-3 text-center text-[10px] uppercase tracking-[0.14em] text-ink/45">QR del identificador</p>
          </div>
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-xs leading-5 text-red-800">
            <p className="font-semibold">Renovar QR invalida todas las etiquetas impresas.</p>
            <p className="mt-1">Las etiquetas y pegatinas anteriores dejarán de abrir la página. Tendrás que imprimir las nuevas.</p>
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs">
            <button type="button" onClick={() => save({ label: item.label, kind: item.kind, owner_name: item.owner_name, note: item.note || '', active: !item.active })} disabled={saving} className="font-semibold underline underline-offset-4">{item.active ? 'Desactivar' : 'Reactivar'}</button>
            <button type="button" onClick={rotate} disabled={saving} className="font-semibold underline underline-offset-4">Renovar QR</button>
            <button type="button" onClick={remove} className="text-red-700 underline underline-offset-4">Eliminar</button>
          </div>
        </div>
        <div>
          <div className="rounded-2xl border border-ink/10 bg-white/55 p-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink/55">Avisos recibidos</p>
            {item.messages.length === 0 ? <p className="mt-3 text-sm text-ink/60">Todavía no hay avisos.</p> : <div className="mt-3 space-y-4">{item.messages.map((message) => <article key={message.id} className="border-t border-ink/10 pt-3 text-sm"><p className="whitespace-pre-line text-ink/75">{message.message}</p>{message.photo?.data && <figure className="mt-3"><img src={message.photo.data} alt="Foto del hallazgo" loading="lazy" className="max-h-72 w-auto max-w-full rounded-lg ring-1 ring-ink/10" /><figcaption className="mt-1 text-[10px] text-ink/45">Foto del hallazgo · {Math.round((message.photo.bytes || 0) / 1024)} KB</figcaption></figure>}<p className="mt-2 text-xs text-ink/50">{message.finder_name || 'Anónimo'} · {message.finder_contact || 'sin contacto'} · {new Date(message.created_at).toLocaleString('es-ES')}</p></article>)}</div>}
          </div>
          <p className="mt-4 text-xs leading-5 text-ink/45">La página pública no muestra tu email. Los avisos llegan a {item.owner_email}. La copia se guarda para que puedas consultarla aquí.</p>
          <p className="mt-2 text-xs leading-5 text-ink/45">¿Perdiste el enlace? <Link className="underline underline-offset-4" to="/vuelveqr/recuperar">Recuperar gestión por email</Link>.</p>
        </div>
      </section>
    </Layout>
  );
}
