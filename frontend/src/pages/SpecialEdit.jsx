import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getSpecialOwner, getSpecialTemplates, updateSpecialCard } from '../lib/api';
import Layout from '../components/Layout';
import SpecialPreview from '../components/SpecialPreview';
import { FALLBACK_TEMPLATES } from '../lib/specialTemplates';
import { selectAlbumFiles } from '../lib/album';

export default function SpecialEdit() {
  const { id } = useParams();
  const [token, setToken] = useState('');
  const [card, setCard] = useState(null);
  const [templates, setTemplates] = useState(FALLBACK_TEMPLATES);
  const [form, setForm] = useState({ template: 'christmas', title: '', message: '', signature: '', video_url: '', negocio_url: '', owner_email: '', map_url: '', link_web: '', link_social: '', link_whatsapp: '', consent: false });
  const [extraLinks, setExtraLinks] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [attachmentFile, setAttachmentFile] = useState(null);
  const [removeAttachment, setRemoveAttachment] = useState(false);
  const [preview, setPreview] = useState('');
  const [albumFiles, setAlbumFiles] = useState([]);
  const [albumPreviews, setAlbumPreviews] = useState([]);
  const [albumNotice, setAlbumNotice] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const value = window.location.hash.slice(1) || localStorage.getItem(`special-token-${id}`) || '';
    if (!value) { setError('Falta el enlace de gestión.'); return; }
    setToken(value);
    getSpecialTemplates().then((data) => { if (data.templates?.length) setTemplates(data.templates); }).catch(() => {});
    getSpecialOwner(id, value).then((data) => {
      setCard(data);
      const links = data.links || [];
      setForm({ template: data.template, title: data.title, message: data.message, signature: data.signature || '', video_url: data.video_url || '', negocio_url: data.negocio_url || '', owner_email: data.owner_email || '', map_url: links.find((l) => l.label === 'Mapa')?.url || '', link_web: links.find((l) => l.label === 'Web')?.url || '', link_social: links.find((l) => l.label === 'Red social')?.url || '', link_whatsapp: links.find((l) => l.label === 'WhatsApp')?.url || '', consent: false });
      setExtraLinks(links.filter((l) => !['Web', 'Red social', 'WhatsApp', 'Mapa'].includes(l.label)));
    }).catch((err) => setError(err.message));
  }, [id]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => () => { albumPreviews.forEach((url) => URL.revokeObjectURL(url)); }, [albumPreviews]);

  function update(field, value) { setForm((current) => ({ ...current, [field]: value })); }
  function chooseAlbum(event) {
    const { files, notice } = selectAlbumFiles(event.target.files);
    setAlbumNotice(notice);
    albumPreviews.forEach((url) => URL.revokeObjectURL(url));
    setAlbumFiles(files);
    setAlbumPreviews(files.map((file) => URL.createObjectURL(file)));
  }
  function chooseAttachment(event) {
    const file = event.target.files?.[0];
    setError('');
    if (!file) { setAttachmentFile(null); return; }
    const isPdf = file.name.toLowerCase().endsWith('.pdf') && (file.type === 'application/pdf' || !file.type);
    if (!isPdf || file.size > 2 * 1024 * 1024) {
      setError('El documento debe ser un PDF y no superar 2 MB.');
      event.target.value = '';
      setAttachmentFile(null);
      return;
    }
    setRemoveAttachment(false);
    setAttachmentFile(file);
  }
  function chooseImage(event) {
    const file = event.target.files?.[0]; if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) { setError('Imagen no válida o demasiado grande.'); return; }
    if (preview) URL.revokeObjectURL(preview);
    setImageFile(file); setPreview(URL.createObjectURL(file));
  }
  async function submit(event) {
    event.preventDefault(); setError('');
    if (!form.consent) { setError('Confirma que puedes publicar los cambios.'); return; }
    setLoading(true);
    try {
      const links = [form.link_web ? { label: 'Web', url: form.link_web } : null, form.link_social ? { label: 'Red social', url: form.link_social } : null, form.link_whatsapp ? { label: 'WhatsApp', url: form.link_whatsapp } : null, form.map_url ? { label: 'Mapa', url: form.map_url } : null, ...extraLinks].filter(Boolean);
      const data = await updateSpecialCard(id, token, { ...form, modality: card.modality, links }, imageFile, albumFiles, attachmentFile, removeAttachment);
      setCard(data); setSaved(true);
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  }
  if (error && !card) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20"><p className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p><Link to="/" className="mt-5 inline-block text-sm underline">Volver</Link></div></Layout>;
  if (!card) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20 text-sm text-ink/60">Cargando tarjeta…</div></Layout>;
  const selectedTemplate = templates.find((item) => item.id === form.template);
  if (saved) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20"><p className="text-sm text-ink/70">Cambios guardados. La misma dirección y el mismo QR ya muestran la versión actualizada.</p><div className="mt-5 flex flex-wrap gap-4 text-sm"><a href={card.public_url} className="font-semibold underline underline-offset-4">Abrir tarjeta</a><a href={`/felicitacion/${id}/gestion#${token}`} className="underline underline-offset-4">Volver a gestión</a></div></div></Layout>;
  return (
    <Layout compact>
      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[.9fr_1.1fr] lg:py-16">
        <div><p className="text-[10px] font-bold uppercase tracking-[0.22em] text-clay-dark">Editar tarjeta</p><h1 className="mt-3 font-display text-4xl leading-tight tracking-[-0.03em]">{card.title}</h1><p className="mt-3 text-sm text-ink/60">La dirección y el QR no cambian.</p><div className="mt-7"><SpecialPreview title={form.title} message={form.message} signature={form.signature} modality={card.modality} imageUrl={preview || card.image_url} template={selectedTemplate || { background: '#0b2f2a', secondary: '#17463b', accent: '#d2ad68', text: '#fff8ef', soft: '#f4e8d3', eyebrow: card.template_eyebrow || 'Tarjeta Viva' }} attachmentName={attachmentFile?.name || (removeAttachment ? '' : card.attachment?.filename) || ''} /></div></div>
        <form onSubmit={submit} className="space-y-5 rounded-2xl bg-white/55 p-5 ring-1 ring-ink/10 sm:p-7">
          <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/70" htmlFor="edit-template">Diseño</label><select id="edit-template" value={form.template} onChange={(e) => update('template', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay">{templates.map((template) => <option key={template.id} value={template.id}>{template.name}</option>)}</select></div>
          <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/70" htmlFor="edit-title">Título *</label><input id="edit-title" required minLength={2} maxLength={90} value={form.title} onChange={(e) => update('title', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" /></div>
          <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/70" htmlFor="edit-message">Mensaje *</label><textarea id="edit-message" required minLength={10} maxLength={1200} rows={6} value={form.message} onChange={(e) => update('message', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" /></div>
          <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/70" htmlFor="edit-signature">Firma (opcional)</label><input id="edit-signature" maxLength={120} value={form.signature} onChange={(e) => update('signature', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" /></div>
          <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/70" htmlFor="edit-image">Cambiar imagen (opcional)</label><input id="edit-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseImage} className="block w-full text-xs text-ink/65 file:mr-3 file:rounded-lg file:border-0 file:bg-ink file:px-3 file:py-2 file:text-xs file:font-bold file:text-paper" /></div>
          <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/70" htmlFor="edit-attachment">Documento adjunto (opcional)</label><input id="edit-attachment" type="file" accept="application/pdf,.pdf" onChange={chooseAttachment} className="block w-full text-xs text-ink/65 file:mr-3 file:rounded-lg file:border-0 file:bg-ink file:px-3 file:py-2 file:text-xs file:font-bold file:text-paper" /><p className="mt-1 text-[10px] text-ink/45">Un PDF, máx. 2 MB. Se descarga desde la tarjeta pública; no se incrusta.</p>{card.attachment && <label className="mt-2 flex items-center gap-2 text-[11px] text-ink/65"><input type="checkbox" checked={removeAttachment} onChange={(e) => setRemoveAttachment(e.target.checked)} className="accent-[#c96f4a]" /><span>Quitar documento actual: {card.attachment.filename}</span></label>}{attachmentFile && <p className="mt-1 text-[10px] font-semibold text-clay-dark">{attachmentFile.name} · {Math.max(1, Math.round(attachmentFile.size / 1024))} KB</p>}</div>
          <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/70" htmlFor="edit-album">Cambiar álbum (opcional, hasta 6 fotos)</label><input id="edit-album" type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={chooseAlbum} className="block w-full text-xs text-ink/65 file:mr-3 file:rounded-lg file:border-0 file:bg-ink file:px-3 file:py-2 file:text-xs file:font-bold file:text-paper" />{albumNotice && <p role="status" className="mt-1 text-[10px] font-semibold text-clay-dark">{albumNotice}</p>}{albumPreviews.length > 0 && <div className="mt-3 grid grid-cols-3 gap-2">{albumPreviews.map((url, index) => <img key={url} src={url} alt={`Recuerdo ${index + 1}`} className="h-20 w-full rounded-lg object-cover ring-1 ring-ink/10" />)}</div>}</div>
          <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/70" htmlFor="edit-video">Vídeo (enlace opcional)</label><input id="edit-video" type="url" value={form.video_url} onChange={(e) => update('video_url', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" /></div>
          <details open={Boolean(form.map_url || form.link_web || form.link_social || form.link_whatsapp || form.negocio_url || extraLinks.length)} className="rounded-xl border border-ink/10 bg-paper/60 p-4"><summary className="cursor-pointer text-xs font-semibold text-ink/70">Lugar y enlaces</summary><div className="mt-4 grid gap-3"><div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/60" htmlFor="edit-map">Lugar / punto del mapa (opcional)</label><input id="edit-map" type="url" value={form.map_url} onChange={(e) => update('map_url', e.target.value)} placeholder="https://maps.google.com/… o https://www.openstreetmap.org/…" className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" /><p className="mt-1 text-[10px] leading-4 text-ink/45">Enlace externo visible para cualquiera con la tarjeta.</p></div><div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/60" htmlFor="edit-web">Web</label><input id="edit-web" type="url" value={form.link_web} onChange={(e) => update('link_web', e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" /></div><div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/60" htmlFor="edit-social">Red social</label><input id="edit-social" type="url" value={form.link_social} onChange={(e) => update('link_social', e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" /></div><div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/60" htmlFor="edit-wa">WhatsApp</label><input id="edit-wa" type="url" value={form.link_whatsapp} onChange={(e) => update('link_whatsapp', e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" /></div>{card.modality === 'commercial' && <div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/60" htmlFor="edit-negocio">Negocio Visible</label><input id="edit-negocio" type="url" value={form.negocio_url} onChange={(e) => update('negocio_url', e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" /></div>}</div></details>
          <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/70" htmlFor="edit-owner-email">Email para recuperar la gestión (opcional)</label><input id="edit-owner-email" type="email" maxLength={160} value={form.owner_email} onChange={(e) => update('owner_email', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="tu@email.com" /></div>
          <label className="flex items-start gap-3 rounded-xl border border-ink/10 bg-paper/60 p-4 text-xs leading-5 text-ink/65"><input type="checkbox" checked={form.consent} onChange={(e) => update('consent', e.target.checked)} className="mt-0.5 accent-[#c96f4a]" /><span>Confirmo que tengo derecho a publicar estos cambios, incluido el documento PDF, mientras no retire la tarjeta.</span></label>
          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}
          <button disabled={loading} className="w-full rounded-xl bg-ink px-5 py-4 text-sm font-bold text-paper hover:bg-clay disabled:opacity-60">{loading ? 'Guardando…' : 'Guardar cambios'}</button>
        </form>
      </section>
    </Layout>
  );
}
