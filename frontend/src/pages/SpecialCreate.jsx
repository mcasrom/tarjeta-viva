import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { createSpecialCard, getSpecialTemplates, specialCardPngUrl, specialQrUrl } from '../lib/api';
import Layout from '../components/Layout';
import SpecialPreview from '../components/SpecialPreview';
import { FALLBACK_TEMPLATES } from '../lib/specialTemplates';
import { selectAlbumFiles } from '../lib/album';

const MODALITIES = [
  { id: 'personal', name: 'Personal', text: 'Familia, amistades, recuerdos y mensajes personales.' },
  { id: 'institutional', name: 'Institucional', text: 'Asociaciones, fundaciones y entidades.' },
  { id: 'commercial', name: 'Comercial', text: 'Negocios que felicitan a sus clientes.' },
];

export default function SpecialCreate() {
  const [templates, setTemplates] = useState(FALLBACK_TEMPLATES);
  const [form, setForm] = useState({
    modality: 'personal', template: 'christmas', title: 'Feliz Navidad', message: 'Que la Navidad os traiga calma, encuentros y motivos para brindar.\n\nCon cariño,',
    signature: '', owner_email: '', video_url: '', negocio_url: '', map_url: '', link_web: '', link_social: '', link_whatsapp: '', consent: false,
  });
  const [imageFile, setImageFile] = useState(null);
  const [attachmentFile, setAttachmentFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [albumFiles, setAlbumFiles] = useState([]);
  const [albumPreviews, setAlbumPreviews] = useState([]);
  const [albumNotice, setAlbumNotice] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState(null);
  const [shared, setShared] = useState(false);
  const [createdNoEmail, setCreatedNoEmail] = useState(false);

  useEffect(() => {
    getSpecialTemplates().then((data) => { if (data?.templates?.length) setTemplates(data.templates); }).catch(() => {});
  }, []);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => () => { albumPreviews.forEach((url) => URL.revokeObjectURL(url)); }, [albumPreviews]);

  function update(field, value) { setForm((current) => ({ ...current, [field]: value })); }

  function chooseTemplate(id) {
    const defaultTitles = { memory: 'Nuestro viaje', christmas: 'Feliz Navidad', birthday: 'Feliz Cumpleaños', anniversary: 'Feliz Aniversario', thanks: 'Gracias', retirement: 'Feliz Jubilación', newyear: 'Feliz Año Nuevo', wedding: '¡Enhorabuena!', newborn: '¡Bienvenido/a!', father: 'Feliz Día del Padre', mother: 'Feliz Día de la Madre', condolence: 'En memoria' };
    const defaultMessages = {
      memory: 'Un recuerdo de los días que compartimos. Gracias por estar.\n\nCon cariño,',
      christmas: 'Que la Navidad os traiga calma, encuentros y motivos para brindar.\n\nCon cariño,',
      newyear: 'Que el año nuevo traiga salud, encuentros y proyectos que merezcan la pena.\n\n¡Feliz Año Nuevo!',
      wedding: 'Que la alegría de este día os acompañe siempre.\n\n¡Enhorabuena!',
      newborn: 'Bienvenido/a a casa. Que crezcas rodeado/a de calma, salud y mucho amor.\n\nCon cariño,',
      father: 'Gracias por todo lo que nos enseñaste, también con el ejemplo.\n\n¡Feliz Día del Padre!',
      mother: 'Gracias por tu cuidado, tu paciencia y tu forma de sostenernos.\n\n¡Feliz Día de la Madre!',
      condolence: 'Con todo nuestro cariño y nuestro recuerdo para siempre.\n\nEn memoria,',
      birthday: 'Que tengas un día precioso y un año lleno de cosas buenas.\n\n¡Feliz cumpleaños!',
      anniversary: 'Que sigamos celebrando muchos años más, con los mismos motivos y más calma.\n\n¡Feliz aniversario!',
      thanks: 'Gracias por tu tiempo, tu apoyo y tu confianza.\n\nCon cariño,',
      retirement: 'Después de tantos años, empieza una etapa nueva. Disfrútala.\n\n¡Feliz jubilación!',
    };
    setForm((current) => ({
      ...current, template: id,
      title: current.title === (defaultTitles[current.template] || '') ? (defaultTitles[id] || current.title) : current.title,
      message: current.message === (defaultMessages[current.template] || '') ? (defaultMessages[id] || current.message) : current.message,
    }));
  }

  const selectedTemplate = templates.find((item) => item.id === form.template) || templates[0];

  function chooseImage(event) {
    const file = event.target.files?.[0];
    setError('');
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError('La imagen debe ser JPEG, PNG o WebP y no superar 5 MB.');
      event.target.value = '';
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setImageFile(file);
    setPreview(URL.createObjectURL(file));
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
    setAttachmentFile(file);
  }

  function chooseAlbum(event) {
    const { files, notice } = selectAlbumFiles(event.target.files);
    setAlbumNotice(notice);
    albumPreviews.forEach((url) => URL.revokeObjectURL(url));
    setAlbumFiles(files);
    setAlbumPreviews(files.map((file) => URL.createObjectURL(file)));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!form.consent) { setError('Confirma que tienes derecho a publicar estos contenidos.'); return; }
    setLoading(true);
    try {
      const links = [
        form.link_web ? { label: 'Web', url: form.link_web } : null,
        form.link_social ? { label: 'Red social', url: form.link_social } : null,
        form.link_whatsapp ? { label: 'WhatsApp', url: form.link_whatsapp } : null,
        form.map_url ? { label: 'Mapa', url: form.map_url } : null,
      ].filter(Boolean);
      const data = await createSpecialCard({ ...form, links }, imageFile, albumFiles, attachmentFile);
      setCreatedNoEmail(!String(form.owner_email || '').trim());
      setCreated(data);
      const token = data.manage_url?.split('#')[1] || '';
      if (token) { try { localStorage.setItem(`special-token-${data.id}`, token); } catch { /* sin almacenamiento */ } }
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  async function share() {
    if (!created) return;
    try {
      if (navigator.share) await navigator.share({ title: created.title, url: created.public_url });
      else await navigator.clipboard.writeText(created.public_url);
      setShared(true);
    } catch { /* cancelado */ }
  }

  if (created) return (
    <Layout compact>
      <section className="mx-auto grid max-w-5xl gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[1fr_.9fr] lg:items-center lg:py-20">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-clay-dark">Tarjeta publicada</p>
          <h1 className="mt-3 font-display text-5xl leading-[0.98] tracking-[-0.04em]">Ya puedes compartirla.</h1>
          <p className="mt-4 text-sm leading-7 text-ink/65">El QR abre la tarjeta pública. La tarjeta gráfica ya incluye el QR y se puede descargar o reenviar.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href={created.public_url} target="_blank" rel="noreferrer" className="rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper hover:bg-clay">Abrir tarjeta</a>
            <a href={specialCardPngUrl(created.id)} download={`tarjeta-${created.id}.png`} className="rounded-xl border border-ink/20 px-5 py-3 text-sm font-bold hover:border-clay hover:text-clay">Descargar tarjeta</a>
            <a href={`https://wa.me/?text=${encodeURIComponent(`${created.title} · ${created.public_url}`)}`} target="_blank" rel="noreferrer" className="rounded-xl border border-ink/20 px-5 py-3 text-sm font-bold hover:border-clay hover:text-clay">Compartir por WhatsApp</a>
            <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(created.public_url)}`} target="_blank" rel="noreferrer" className="rounded-xl border border-ink/20 px-5 py-3 text-sm font-bold hover:border-clay hover:text-clay">Facebook</a>
            <button type="button" onClick={share} className="rounded-xl border border-ink/20 px-5 py-3 text-sm font-bold hover:border-clay hover:text-clay">{shared ? 'Enlace copiado' : 'Compartir'}</button>
          </div>
          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs">
            <a href={created.manage_url} className="font-semibold underline underline-offset-4 hover:text-clay">Gestionar o retirar</a>
            <Link to="/felicitaciones" className="underline underline-offset-4 hover:text-clay">Crear otra tarjeta</Link><Link to="/felicitaciones/recuperar" className="underline underline-offset-4 hover:text-clay">Recuperar gestión por email</Link>
          </div>
          <div className="mt-5 rounded-xl border border-clay/25 bg-amber-50/60 p-4 text-xs leading-5 text-ink/65">Guarda el enlace de gestión: permite retirar la tarjeta. Mientras esté publicada, su dirección no cambia.</div>
          {createdNoEmail && <div className="mt-3 rounded-xl border border-red-300 bg-red-50 p-4 text-xs leading-5 text-red-800">No indicaste email de recuperación. Guarda el enlace de gestión: si lo pierdes, no podrás recuperar esta tarjeta.</div>}
        </div>
        <div className="rounded-2xl bg-white/55 p-5 ring-1 ring-ink/10">
          <img src={specialQrUrl(created.id)} alt="QR de la tarjeta" className="mx-auto w-64 rounded-xl bg-paper p-3" />
          <p className="mt-4 break-all text-center text-xs text-ink/55">{created.public_url}</p>
        </div>
      </section>
    </Layout>
  );

  return (
    <Layout compact>
      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8 lg:py-16">
        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-clay-dark">Tarjeta Viva Especiales · Felicitaciones y recuerdos</p>
        <div className="mt-3 max-w-3xl">
          <h1 className="font-display text-5xl leading-[0.98] tracking-[-0.04em] sm:text-6xl">Una tarjeta que se abre con un gesto.</h1>
          <p className="mt-5 text-sm leading-7 text-ink/65">Crea una tarjeta para una ocasión o un recuerdo de viaje: añade tu mensaje, una imagen, un PDF opcional y tus enlaces. La compartes por WhatsApp o la imprimes con un QR; quien la recibe la abre en el móvil sin registro ni instalación.</p>
          <p className="mt-3 text-xs font-semibold text-ink/55">Gratis ahora · <Link to="/felicitaciones/precios" className="underline decoration-clay/40 underline-offset-4 hover:text-clay">Especial y Personalizada: precios previstos, sin cobro</Link></p>
          <p className="mt-2 text-xs"><Link to="/felicitaciones/recuperar" className="font-semibold underline underline-offset-4 hover:text-clay">¿Ya creaste una tarjeta? Recuperar gestión por email</Link></p>
        </div>
        <div className="mt-10 grid gap-10 lg:grid-cols-[.9fr_1.1fr] lg:items-start">
          <div className="lg:sticky lg:top-6">
            <p className="mb-3 text-[9px] font-bold uppercase tracking-[0.18em] text-ink/60">Vista previa</p>
            <SpecialPreview title={form.title} message={form.message} signature={form.signature} modality={form.modality} imageUrl={preview} template={selectedTemplate} attachmentName={attachmentFile?.name || ''} />
          </div>
          <form onSubmit={submit} className="space-y-5 rounded-2xl bg-white/55 p-5 ring-1 ring-ink/10 sm:p-7">
            <div>
              <span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/70">Modalidad</span>
              <div className="grid gap-2 sm:grid-cols-3">
                {MODALITIES.map((item) => <button key={item.id} type="button" onClick={() => update('modality', item.id)} aria-pressed={form.modality === item.id} className={`rounded-xl border p-3 text-left ${form.modality === item.id ? 'border-clay ring-2 ring-clay/15' : 'border-ink/10 hover:border-ink/25'}`}><strong className="block text-sm">{item.name}</strong><span className="mt-1 block text-[10px] leading-4 text-ink/55">{item.text}</span></button>)}
              </div>
            </div>
            <div>
              <span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/70">Ocasión y diseño</span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {templates.map((template) => {
                  const selected = form.template === template.id;
                  return <button key={template.id} type="button" onClick={() => chooseTemplate(template.id)} aria-pressed={selected} className={`rounded-xl border p-3 text-left transition ${selected ? 'border-clay ring-2 ring-clay/20' : 'border-ink/10 hover:border-ink/25'}`} style={{ backgroundColor: template.background, color: template.text }}>
                    <span className="block text-[8px] font-bold uppercase tracking-[0.14em]" style={{ color: template.accent }}>{template.eyebrow || template.name}</span>
                    <strong className="mt-1 block text-xs font-semibold">{template.name}</strong>
                    <span className="mt-3 block h-1 w-8 rounded-full" style={{ backgroundColor: template.accent }} />
                  </button>;
                })}
              </div>
              <p className="mt-2 text-[10px] text-ink/45">Elige una ocasión; el mensaje y los colores se adaptan. Para un recuerdo de viaje usa Recuerdo / Viaje y hasta 6 fotos en el álbum. Puedes cambiarlo después.</p>
            </div>
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/70" htmlFor="special-title">Título *</label><input id="special-title" required minLength={2} maxLength={90} value={form.title} onChange={(e) => update('title', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" /></div>
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/70" htmlFor="special-message">Mensaje *</label><textarea id="special-message" required minLength={10} maxLength={1200} rows={6} value={form.message} onChange={(e) => update('message', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" /></div>
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/70" htmlFor="special-signature">Firma (opcional)</label><input id="special-signature" maxLength={120} value={form.signature} onChange={(e) => update('signature', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="Ej. Ana y Luis · Familia Pérez · Fundación…" /><p className="mt-1 text-[10px] text-ink/45">Se muestra como firma al final. No hace falta repetirla en el mensaje.</p></div>
                        <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/70" htmlFor="special-image">Imagen o logotipo (opcional)</label><input id="special-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseImage} className="block w-full text-xs text-ink/65 file:mr-3 file:rounded-lg file:border-0 file:bg-ink file:px-3 file:py-2 file:text-xs file:font-bold file:text-paper" /><p className="mt-1 text-[10px] text-ink/45">Máx. 5 MB · JPEG, PNG o WebP. Se eliminan metadatos.</p></div>
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/70" htmlFor="special-attachment">Documento adjunto (opcional)</label><input id="special-attachment" type="file" accept="application/pdf,.pdf" onChange={chooseAttachment} className="block w-full text-xs text-ink/65 file:mr-3 file:rounded-lg file:border-0 file:bg-ink file:px-3 file:py-2 file:text-xs file:font-bold file:text-paper" /><p className="mt-1 text-[10px] text-ink/45">Un PDF, máx. 2 MB. Se descarga desde la tarjeta pública; no se incrusta.</p>{attachmentFile && <p className="mt-1 text-[10px] font-semibold text-clay-dark">{attachmentFile.name} · {Math.max(1, Math.round(attachmentFile.size / 1024))} KB</p>}</div>
            <details className="rounded-xl border border-ink/10 bg-paper/60 p-4" open={albumPreviews.length > 0}>
              <summary className="cursor-pointer text-xs font-semibold text-ink/70">{albumPreviews.length ? `Álbum de recuerdos · ${albumPreviews.length} ${albumPreviews.length === 1 ? 'foto' : 'fotos'}` : 'Añadir álbum de recuerdos (opcional)'}</summary>
              <div className="mt-4"><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="special-album">Hasta 6 fotos</label><input id="special-album" type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={chooseAlbum} className="block w-full text-xs text-ink/65 file:mr-3 file:rounded-lg file:border-0 file:bg-ink file:px-3 file:py-2 file:text-xs file:font-bold file:text-paper" /><p className="mt-1 text-[10px] text-ink/45">Se verán como galería. Máximo 6 fotos y 5 MB por foto.</p>{albumNotice && <p role="status" className="mt-1 text-[10px] font-semibold text-clay-dark">{albumNotice}</p>}{albumPreviews.length > 0 && <div className="mt-3 grid grid-cols-3 gap-2">{albumPreviews.map((url, index) => <img key={url} src={url} alt={`Recuerdo ${index + 1}`} className="h-20 w-full rounded-lg object-cover ring-1 ring-ink/10" />)}</div>}</div>
            </details>
            <details className="rounded-xl border border-ink/10 bg-paper/60 p-4" open={Boolean(form.video_url || form.map_url || form.link_web || form.link_social || form.link_whatsapp || form.negocio_url)}>
              <summary className="cursor-pointer text-xs font-semibold text-ink/70">Añadir lugar, vídeo y enlaces (opcional)</summary>
              <div className="mt-4 grid gap-4">
                <div><label className="mb-1 block text-[10px] font-bold uppercase tracking-[0.12em] text-ink/60" htmlFor="special-map">Lugar / punto del mapa (opcional)</label><input id="special-map" type="url" value={form.map_url} onChange={(e) => update('map_url', e.target.value)} placeholder="https://maps.google.com/… o https://www.openstreetmap.org/…" className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" /><p className="mt-1 text-[10px] leading-4 text-ink/45">Enlace externo. Cualquiera con la tarjeta podrá verlo; evita direcciones privadas.</p></div>
                <div><label className="mb-1 block text-[10px] font-bold uppercase tracking-[0.12em] text-ink/60" htmlFor="special-video">Vídeo (enlace)</label><input id="special-video" type="url" value={form.video_url} onChange={(e) => update('video_url', e.target.value)} placeholder="https://…" className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" /><p className="mt-1 text-[10px] text-ink/45">Se abrirá en una pestaña nueva.</p></div>
                <div><label className="mb-1 block text-[10px] font-bold uppercase tracking-[0.12em] text-ink/60" htmlFor="special-web">Web o enlace principal</label><input id="special-web" type="url" value={form.link_web} onChange={(e) => update('link_web', e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" /></div>
                <div><label className="mb-1 block text-[10px] font-bold uppercase tracking-[0.12em] text-ink/60" htmlFor="special-social">Facebook / red social</label><input id="special-social" type="url" value={form.link_social} onChange={(e) => update('link_social', e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" /></div>
                <div><label className="mb-1 block text-[10px] font-bold uppercase tracking-[0.12em] text-ink/60" htmlFor="special-wa">WhatsApp / canal</label><input id="special-wa" type="url" value={form.link_whatsapp} onChange={(e) => update('link_whatsapp', e.target.value)} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" /></div>
                {form.modality === 'commercial' && <div><label className="mb-1 block text-[10px] font-bold uppercase tracking-[0.12em] text-ink/60" htmlFor="special-negocio">Enlace a tu ficha de Negocio Visible</label><input id="special-negocio" type="url" value={form.negocio_url} onChange={(e) => update('negocio_url', e.target.value)} placeholder="https://negocio.pruebapublica.com/…" className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" /></div>}
              </div>
            </details>
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/70" htmlFor="special-owner-email">Email para recuperar la gestión (recomendado)</label><input id="special-owner-email" type="email" maxLength={160} value={form.owner_email} onChange={(e) => update('owner_email', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="tu@email.com" /><p className="mt-1 text-[10px] leading-4 text-clay-dark">Te enviaré un correo con el enlace de gestión y el QR. Si lo dejas vacío y pierdes el enlace de gestión, la tarjeta no se podrá recuperar: sin email solo es posible gestionarla con ese enlace. No se publica.</p></div>
            <label className="flex items-start gap-3 rounded-xl border border-ink/10 bg-paper/60 p-4 text-xs leading-5 text-ink/65"><input type="checkbox" checked={form.consent} onChange={(e) => update('consent', e.target.checked)} className="mt-0.5 accent-[#c96f4a]" /><span>Confirmo que tengo derecho a usar los textos, las imágenes, el documento PDF y los enlaces, y autorizo su publicación en una página pública mientras no la retire. <Link to="/privacidad" className="underline underline-offset-4">Privacidad</Link>.</span></label>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}
            <button disabled={loading} className="w-full rounded-xl bg-ink px-5 py-4 text-sm font-bold text-paper hover:bg-clay disabled:opacity-60">{loading ? 'Publicando…' : 'Publicar tarjeta'}</button>
            <p className="text-center text-[10px] leading-4 text-ink/45">No hay cuentas ni cookies de analítica. Guarda el enlace de gestión para retirarla.</p>
          </form>
        </div>
      </section>
    </Layout>
  );
}
