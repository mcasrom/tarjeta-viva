import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { confirmCardList, deleteMine, getMine, restoreMineSpecial, setMineActive, updateMineNote } from '../lib/api';
import { tokenFromHash } from '../lib/edit';
import Layout from '../components/Layout';

function NoteEditor({ value, onSave }) {
  const [note, setNote] = useState(value || '');
  const [saving, setSaving] = useState(false);
  useEffect(() => { setNote(value || ''); }, [value]);
  async function save() {
    setSaving(true);
    try { await onSave(note); } finally { setSaving(false); }
  }
  return (
    <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
      <input value={note} maxLength={160} onChange={(event) => setNote(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-ink/15 bg-paper px-3 py-2 text-xs outline-none focus:border-clay" placeholder="Nota privada para reconocerla" />
      <button type="button" onClick={save} disabled={saving} className="rounded-lg border border-ink/15 px-3 py-2 text-[11px] font-bold hover:border-clay disabled:opacity-50">{saving ? 'Guardando…' : 'Guardar nota'}</button>
    </div>
  );
}

function Check({ checked, onChange, label }) {
  return <input type="checkbox" checked={checked} onChange={onChange} aria-label={label} className="mt-1 h-4 w-4 shrink-0 accent-[#c96f4a]" />;
}

export default function MyCardsConfirm() {
  const [cards, setCards] = useState(null);
  const [vuelveqr, setVuelveqr] = useState([]);
  const [special, setSpecial] = useState([]);
  const [specialTrash, setSpecialTrash] = useState([]);
  const [manageToken, setManageToken] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState({ cards: [], vuelveqr: [], special: [] });
  const [busy, setBusy] = useState(false);

  function apply(data, token) {
    setCards(data.cards || []);
    setVuelveqr(data.vuelveqr || []);
    setSpecial(data.special || []);
    setSpecialTrash(data.special_trash || []);
    setManageToken(token || data.manage_token || '');
    if (data.manage_token) sessionStorage.setItem('tarjeta-viva-manage-token', data.manage_token);
  }

  useEffect(() => {
    document.title = 'Tus tarjetas y QR · Tarjeta Viva';
    const hash = tokenFromHash();
    const stored = sessionStorage.getItem('tarjeta-viva-manage-token') || '';
    async function load() {
      if (hash) {
        try {
          const data = await confirmCardList(hash);
          apply(data, data.manage_token || '');
          window.history.replaceState(null, '', '/mis-tarjetas/confirmar');
          return;
        } catch (err) {
          if (!stored) { setError(err.message); return; }
        }
      }
      if (!stored) { setError('Falta el enlace de acceso. Pide uno nuevo desde Mis tarjetas.'); return; }
      try { apply(await getMine(stored), stored); }
      catch (err) { sessionStorage.removeItem('tarjeta-viva-manage-token'); setError(err.message); }
    }
    load();
  }, []);

  function toggle(type, id) {
    setSelected((current) => {
      const list = current[type];
      return { ...current, [type]: list.includes(id) ? list.filter((item) => item !== id) : [...list, id] };
    });
  }

  function allVisibleIds() {
    const c = filteredCards.map((card) => card.id);
    const v = filteredVuelveqr.map((item) => item.id);
    const s = filteredSpecial.map((item) => item.id);
    return { cards: c, vuelveqr: v, special: s };
  }

  async function saveNote(type, id, note) {
    setError(''); setNotice('');
    await updateMineNote(manageToken, { type, id, note });
    if (type === 'card') setCards((current) => current.map((card) => card.id === id ? { ...card, note } : card));
    else setVuelveqr((current) => current.map((item) => item.id === id ? { ...item, note } : item));
    setNotice('Nota guardada.');
  }

  async function removeItems(payload) {
    const clean = { cards: payload.cards || [], vuelveqr: payload.vuelveqr || [], special: payload.special || [] };
    const total = clean.cards.length + clean.vuelveqr.length + clean.special.length;
    if (!total) return;
    if (!window.confirm(`¿Eliminar ${total} elemento(s)? Esta acción no se puede deshacer.`)) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const result = await deleteMine(manageToken, clean);
      const fresh = await getMine(manageToken);
      apply(fresh, manageToken);
      setSelected({ cards: [], vuelveqr: [], special: [] });
      setNotice(`Eliminados: ${result.cards} tarjeta(s), ${result.vuelveqr} VuelveQR${result.special ? ` y ${result.special} Tarjeta(s) Especial(es) (recuperables 14 días en la papelera)` : ''}.`);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function restoreSpecial(item) {
    setBusy(true); setError(''); setNotice('');
    try {
      await restoreMineSpecial(manageToken, item.id);
      const fresh = await getMine(manageToken);
      apply(fresh, manageToken);
      setNotice('Tarjeta Especial restaurada. Su enlace y su QR vuelven a funcionar.');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function toggleActive(item) {
    setError(''); setNotice('');
    try {
      const data = await setMineActive(manageToken, item.id, !item.active);
      setVuelveqr((current) => current.map((entry) => entry.id === item.id ? { ...entry, active: data.active } : entry));
      setNotice(data.active ? 'VuelveQR reactivado.' : 'VuelveQR desactivado. Sus etiquetas dejan de funcionar.');
    } catch (err) { setError(err.message); }
  }

  const term = query.trim().toLowerCase();
  const filteredCards = (cards || []).filter((card) => !term || `${card.name} ${card.note}`.toLowerCase().includes(term));
  const filteredVuelveqr = vuelveqr.filter((item) => !term || `${item.name} ${item.kind} ${item.note}`.toLowerCase().includes(term));
  const filteredSpecial = special.filter((item) => !term || `${item.name} ${item.modality || ''}`.toLowerCase().includes(term));
  const selectedCount = selected.cards.length + selected.vuelveqr.length + selected.special.length;
  const allIds = allVisibleIds();
  const allSelected = allIds.cards.every((id) => selected.cards.includes(id)) && allIds.vuelveqr.every((id) => selected.vuelveqr.includes(id)) && allIds.special.every((id) => selected.special.includes(id)) && (allIds.cards.length + allIds.vuelveqr.length + allIds.special.length) > 0;

  if (error && cards === null) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20"><p className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p><div className="mt-5 flex flex-wrap gap-4 text-sm"><Link className="underline" to="/mis-tarjetas">Pedir un enlace nuevo</Link><Link className="underline" to="/">Volver</Link></div></div></Layout>;
  if (cards === null) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20 text-sm text-ink/60">Comprobando el enlace…</div></Layout>;

  return (
    <Layout>
      <section className="mx-auto max-w-4xl px-5 py-12 sm:px-8 lg:py-16">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-clay">Acceso privado</p>
        <h1 className="font-display text-5xl leading-[0.98] tracking-[-0.04em]">Tus tarjetas y QR.</h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-ink/65">Aquí están las Tarjetas Viva, los VuelveQR y las Tarjetas Especiales creadas con tu email. Puedes descargar sus QR, poner una nota privada, desactivar un VuelveQR o eliminar lo que ya no uses. Las Tarjetas Especiales solo aparecen si indicaste un email de recuperación al crearlas.</p>
        <p className="mt-2 text-xs leading-5 text-ink/50">Mismo panel, distintos identificadores: cada uno conserva su QR, su página y sus acciones de gestión.</p>

        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-ink/10 bg-white/55 p-4 sm:flex-row sm:items-center">
          <input value={query} onChange={(event) => setQuery(event.target.value)} className="min-w-0 flex-1 rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="Buscar por nombre o nota…" />
          <button type="button" onClick={() => setSelected(allSelected ? { cards: [], vuelveqr: [], special: [] } : allIds)} className="rounded-xl border border-ink/15 px-4 py-2.5 text-xs font-bold hover:border-clay">{allSelected ? 'Quitar selección' : 'Seleccionar todo'}</button>
          <button type="button" onClick={() => removeItems(selected)} disabled={busy || selectedCount === 0} className="rounded-xl bg-red-700 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-45">{busy ? 'Eliminando…' : `Eliminar${selectedCount ? ` (${selectedCount})` : ''}`}</button>
        </div>
        {notice && <p className="mt-4 rounded-lg bg-moss/10 px-3 py-2 text-xs text-ink/70">{notice}</p>}
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}

        <section className="mt-10">
          <div className="flex items-baseline justify-between gap-3 border-b border-ink/10 pb-3">
            <h2 className="font-display text-3xl">Tarjetas Viva <span className="text-base text-ink/45">({filteredCards.length})</span></h2>
            <Link to="/" className="text-xs font-semibold underline underline-offset-4">Crear otra</Link>
          </div>
          {filteredCards.length === 0 ? <p className="mt-5 text-sm text-ink/55">No hay tarjetas que coincidan.</p> : (
            <div className="mt-4 space-y-3">
              {filteredCards.map((card) => (
                <article key={card.id} className="rounded-2xl border border-ink/10 bg-white/55 p-4 sm:p-5">
                  <div className="flex gap-3">
                    <Check checked={selected.cards.includes(card.id)} onChange={() => toggle('cards', card.id)} label={`Seleccionar ${card.name}`} />
                    <img src={card.qr_url} alt={`QR de ${card.name}`} className="h-20 w-20 rounded-lg bg-paper p-1 ring-1 ring-ink/10" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-display text-2xl leading-tight">{card.name}</h3>
                        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-moss">Tarjeta</span>
                      </div>
                      <a className="mt-1 block break-all text-xs text-ink/55 underline underline-offset-4" href={card.public_url}>{card.public_url}</a>
                      <NoteEditor value={card.note} onSave={(note) => saveNote('card', card.id, note).catch((err) => setError(err.message))} />
                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs">
                        <a className="font-semibold underline underline-offset-4" href={card.public_url} target="_blank" rel="noreferrer">Abrir</a>
                        <a className="underline underline-offset-4" href={card.qr_url} download={`tarjeta-viva-${card.id}.png`}>QR PNG</a>
                        <a className="underline underline-offset-4" href={card.qr_svg_url} download={`tarjeta-viva-${card.id}.svg`}>QR SVG</a>
                        <button type="button" onClick={() => removeItems({ cards: [card.id], vuelveqr: [] })} disabled={busy} className="text-red-700 underline underline-offset-4">Eliminar</button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="mt-10">
          <div className="flex items-baseline justify-between gap-3 border-b border-ink/10 pb-3">
            <h2 className="font-display text-3xl">VuelveQR <span className="text-base text-ink/45">({filteredVuelveqr.length})</span></h2>
            <Link to="/vuelveqr" className="text-xs font-semibold underline underline-offset-4">Crear otro</Link>
          </div>
          {filteredVuelveqr.length === 0 ? <p className="mt-5 text-sm text-ink/55">No hay VuelveQR que coincidan.</p> : (
            <div className="mt-4 space-y-3">
              {filteredVuelveqr.map((item) => (
                <article key={item.id} className="rounded-2xl border border-ink/10 bg-white/55 p-4 sm:p-5">
                  <div className="flex gap-3">
                    <Check checked={selected.vuelveqr.includes(item.id)} onChange={() => toggle('vuelveqr', item.id)} label={`Seleccionar ${item.name}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-display text-2xl leading-tight">{item.name}</h3>
                        <span className={`rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em] ${item.active ? 'bg-moss/15 text-moss' : 'bg-ink/10 text-ink/45'}`}>{item.active ? 'Activo' : 'Desactivado'}</span>
                      </div>
                      <p className="mt-1 text-xs text-ink/55">{item.kind} · {item.messages} aviso(s) · {new Date(item.created_at).toLocaleDateString('es-ES')}</p>
                      <a className="mt-1 block break-all text-xs text-ink/55 underline underline-offset-4" href={item.public_url}>{item.public_url}</a>
                      <NoteEditor value={item.note} onSave={(note) => saveNote('vuelveqr', item.id, note).catch((err) => setError(err.message))} />
                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs">
                        <a className="font-semibold underline underline-offset-4" href={item.public_url} target="_blank" rel="noreferrer">Abrir</a>
                        <button type="button" onClick={() => toggleActive(item)} className="underline underline-offset-4">{item.active ? 'Desactivar' : 'Reactivar'}</button>
                        <Link className="underline underline-offset-4" to="/vuelveqr/recuperar">Recuperar acceso</Link>
                        <button type="button" onClick={() => removeItems({ cards: [], vuelveqr: [item.id] })} disabled={busy} className="text-red-700 underline underline-offset-4">Eliminar</button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="mt-10">
          <div className="flex items-baseline justify-between gap-3 border-b border-ink/10 pb-3">
            <h2 className="font-display text-3xl">Tarjetas Especiales <span className="text-base text-ink/45">({filteredSpecial.length})</span></h2>
            <Link to="/felicitaciones" className="text-xs font-semibold underline underline-offset-4">Crear una</Link>
          </div>
          {filteredSpecial.length === 0 ? <p className="mt-5 text-sm text-ink/55">No hay Tarjetas Especiales asociadas a este email. Solo aparecen las creadas con email de recuperación.</p> : (
            <div className="mt-4 space-y-3">
              {filteredSpecial.map((item) => (
                <article key={item.id} className="rounded-2xl border border-ink/10 bg-white/55 p-4 sm:p-5">
                  <div className="flex gap-3">
                    <Check checked={selected.special.includes(item.id)} onChange={() => toggle('special', item.id)} label={`Seleccionar ${item.name}`} />
                    <img src={item.qr_url} alt={`QR de ${item.name}`} className="h-20 w-20 rounded-lg bg-paper p-1 ring-1 ring-ink/10" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-display text-2xl leading-tight">{item.name}</h3>
                        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-clay-dark">Especial</span>
                      </div>
                      <p className="mt-1 text-xs text-ink/55">{item.modality || 'personal'} · {new Date(item.created_at).toLocaleDateString('es-ES')}</p>
                      <a className="mt-1 block break-all text-xs text-ink/55 underline underline-offset-4" href={item.public_url}>{item.public_url}</a>
                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs">
                        <a className="font-semibold underline underline-offset-4" href={item.public_url} target="_blank" rel="noreferrer">Abrir</a>
                        <a className="underline underline-offset-4" href={item.qr_url} download={`qr-${item.id}.png`}>Descargar QR</a>
                        <a className="underline underline-offset-4" href={item.card_png_url} download={`tarjeta-${item.id}.png`}>Descargar tarjeta</a>
                        <Link className="underline underline-offset-4" to="/felicitaciones/recuperar">Recuperar enlace de gestión</Link>
                        <button type="button" onClick={() => removeItems({ cards: [], vuelveqr: [], special: [item.id] })} disabled={busy} className="text-red-700 underline underline-offset-4">Eliminar</button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {specialTrash.length > 0 && (
          <section className="mt-8 rounded-2xl border border-amber-300 bg-amber-50/60 p-4 sm:p-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-2xl">Papelera de Tarjetas Especiales <span className="text-base text-ink/45">({specialTrash.length})</span></h2>
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-clay-dark">Recuperable 14 días</span>
            </div>
            <p className="mt-2 text-xs leading-5 text-ink/60">Las tarjetas retiradas pueden restaurarse durante 14 días. Después se eliminarán de forma permanente.</p>
            <div className="mt-3 space-y-2">
              {specialTrash.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white/60 px-3 py-2 text-xs">
                  <span><strong>{item.name}</strong> · retirada {new Date(item.deleted_at).toLocaleDateString('es-ES')} · recuperable hasta {new Date(item.restore_until).toLocaleDateString('es-ES')}</span>
                  <button type="button" onClick={() => restoreSpecial(item)} disabled={busy} className="rounded-lg border border-ink/15 px-3 py-1.5 font-bold hover:border-clay disabled:opacity-50">Restaurar</button>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="mt-8 flex flex-wrap gap-5 text-xs">
          <Link to="/mis-tarjetas" className="font-semibold underline underline-offset-4">Pedir otro enlace</Link>
          <Link to="/recuperar" className="underline underline-offset-4">Recuperar acceso a una tarjeta</Link>
          <Link to="/" className="underline underline-offset-4">Crear tarjeta</Link>
        </div>
        <p className="mt-5 text-xs leading-5 text-ink/45">La sesión de gestión caduca en 30 minutos. Las notas son privadas: no aparecen en las páginas públicas. En Tarjetas Viva y VuelveQR eliminar es permanente; las Tarjetas Especiales pasan a una papelera recuperable durante 14 días.</p>
      </section>
    </Layout>
  );
}
