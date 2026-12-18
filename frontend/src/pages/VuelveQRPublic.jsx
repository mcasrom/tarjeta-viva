import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getVuelveQRPublic, sendVuelveQRMessage } from '../lib/api';
import Layout from '../components/Layout';

const KIND_EN = { Maleta: 'Suitcase', Mochila: 'Backpack', Bolso: 'Bag', Cartera: 'Wallet', Llaves: 'Keys', Equipo: 'Equipment', 'Material deportivo': 'Sports gear', 'Material escolar': 'School gear', 'Equipamiento profesional': 'Professional equipment', 'Material de asociaciones': 'Association equipment', Otro: 'Other' };

const TEXT = {
  es: {
    eyebrow: 'VuelveQR · Objeto encontrado',
    intro: 'Si has encontrado este objeto, puedes avisar a su propietario con este formulario. Recibirá tu mensaje por email y una copia en su gestión privada. Si dejas un contacto, podrá responderte; la web no muestra tu email ni tu teléfono.',
    returnInfo: 'Guarda el objeto en un lugar seguro y acuerda la devolución directamente con el propietario. También puedes entregarlo en la oficina de objetos perdidos o al personal de transporte más cercano.',
    message: 'Mensaje para el propietario *',
    messagePlaceholder: 'He encontrado este objeto en…',
    name: 'Tu nombre (opcional)',
    contact: 'Tu contacto (opcional)',
    contactPlaceholder: 'Email o teléfono si quieres que te respondan',
    consent: 'Confirmo que he encontrado este objeto y acepto enviar el aviso al propietario. Mi mensaje no se publica.',
    privacy: 'Privacidad',
    photo: 'Foto del hallazgo (opcional)',
    photoHint: 'Máx. 5 MB · JPEG, PNG o WebP. No fotografíes personas, documentos ni matrículas. Solo la verá el propietario.',
    photoError: 'La foto debe ser JPEG, PNG o WebP y no superar 5 MB.',
    photoRemove: 'Quitar foto',
    send: 'Enviar aviso al propietario',
    sending: 'Enviando…',
    sentTitle: 'Aviso enviado. Gracias.',
    sentText: 'El propietario recibirá tu mensaje. Si has dejado un contacto, podrá responderte para acordar la devolución.',
    loading: 'Cargando identificador…',
    footer: 'VuelveQR no es un GPS ni un localizador. Nunca te pedirá contraseñas, datos bancarios ni pagos.',
    noConsent: 'Confirma que aceptas enviar el aviso.',
    home: 'Ir a Tarjeta Viva',
    language: 'Idioma',
    createTitle: '¿También quieres que te devuelvan lo tuyo?',
    createText: 'Crea tu etiqueta VuelveQR gratis y pega el QR en tu maleta, llaves o mochila.',
    createCta: 'Crear mi etiqueta gratis',
  },
  en: {
    eyebrow: 'VuelveQR · Found item',
    intro: 'If you have found this item, you can send a private message to its owner. The owner receives it by email and a copy in their private management page. If you leave a contact, they can reply; the site does not show your email or phone number.',
    returnInfo: 'Keep the item safe and arrange the return directly with the owner. You can also hand it in at the nearest lost-property desk or to transport staff.',
    message: 'Message to the owner *',
    messagePlaceholder: 'I found this item in…',
    name: 'Your name (optional)',
    contact: 'Your contact (optional)',
    contactPlaceholder: 'Email or phone if you would like a reply',
    consent: 'I confirm I found this item and agree to send the notice to its owner. My message is not published.',
    privacy: 'Privacy',
    photo: 'Photo of the found item (optional)',
    photoHint: 'Max. 5 MB · JPEG, PNG or WebP. Do not photograph people, documents or licence plates. Only the owner will see it.',
    photoError: 'The photo must be JPEG, PNG or WebP and no larger than 5 MB.',
    photoRemove: 'Remove photo',
    send: 'Send private message',
    sending: 'Sending…',
    sentTitle: 'Message sent. Thank you.',
    sentText: 'The owner will receive your message. If you left a contact, they can reply to arrange the return.',
    loading: 'Loading identifier…',
    footer: 'VuelveQR is not a GPS tracker. It will never ask for passwords, bank details or payments.',
    noConsent: 'Please confirm that you agree to send the notice.',
    home: 'Go to Tarjeta Viva',
    language: 'Language',
    createTitle: 'Would you also like your lost items returned?',
    createText: 'Create a free VuelveQR label and put the QR on your suitcase, keys or backpack.',
    createCta: 'Create my free label',
  },
};

function localizeError(message, lang) {
  if (lang !== 'en') return message;
  if (/demasiado corto/i.test(message)) return 'The message is too short.';
  if (/no encontrado|desactivado/i.test(message)) return 'This identifier is not active or does not exist.';
  if (/demasiados avisos/i.test(message)) return 'Too many messages. Please try again later.';
  if (/consentimiento/i.test(message)) return 'Please confirm that you agree to send the notice.';
  if (/mensaje no válido/i.test(message)) return 'Please check the message.';
  if (/foto/i.test(message)) return 'Please check the photo.';
  return 'The message could not be sent. Please try again.';
}

export default function VuelveQRPublic() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [error, setError] = useState('');
  const [lang, setLang] = useState(() => (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('en') ? 'en' : 'es'));
  const [form, setForm] = useState({ message: '', finder_name: '', finder_contact: '', consent: false, website: '' });
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const t = TEXT[lang];
  const kindLabel = lang === 'en' ? (KIND_EN[item?.kind] || item?.kind) : item?.kind;

  useEffect(() => {
    getVuelveQRPublic(id).then(setItem).catch((err) => setError(localizeError(err.message, lang)));
  }, [id]);

  useEffect(() => {
    if (item) document.title = `${item.label} · VuelveQR`;
  }, [item, lang]);

  useEffect(() => () => { if (photoPreview) URL.revokeObjectURL(photoPreview); }, [photoPreview]);

  function update(field, value) { setForm((current) => ({ ...current, [field]: value })); }

  function choosePhoto(event) {
    const file = event.target.files && event.target.files[0];
    setError('');
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError(t.photoError);
      event.target.value = '';
      return;
    }
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  function removePhoto() {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(null);
    setPhotoPreview('');
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!form.consent) { setError(t.noConsent); return; }
    setLoading(true);
    try {
      await sendVuelveQRMessage(id, { message: form.message, finder_name: form.finder_name, finder_contact: form.finder_contact, consent: true, website: form.website }, photoFile);
      setSent(true);
    } catch (err) { setError(localizeError(err.message, lang)); }
    finally { setLoading(false); }
  }

  if (error && !item) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20"><p className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p><Link className="mt-5 inline-block text-sm underline" to="/">{t.home}</Link></div></Layout>;
  if (!item) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20 text-sm text-ink/60">{t.loading}</div></Layout>;

  return (
    <Layout compact>
      <section className="mx-auto max-w-xl px-5 py-14 sm:px-8 lg:py-20">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-clay">{t.eyebrow}</p>
          <div className="flex items-center gap-1 rounded-full border border-ink/10 bg-white/55 p-1" role="group" aria-label={t.language}>
            <button type="button" onClick={() => setLang('es')} aria-pressed={lang === 'es'} className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${lang === 'es' ? 'bg-ink text-paper' : 'text-ink/55'}`}>ES</button>
            <button type="button" onClick={() => setLang('en')} aria-pressed={lang === 'en'} className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${lang === 'en' ? 'bg-ink text-paper' : 'text-ink/55'}`}>EN</button>
          </div>
        </div>
        <h1 className="font-display text-4xl leading-tight tracking-[-0.03em]">{item.label}</h1>
        <p className="mt-2 text-sm text-ink/60">{kindLabel}</p>
        <p className="mt-5 text-sm leading-7 text-ink/65">{t.intro}</p>
        <p className="mt-3 rounded-xl border border-clay/20 bg-amber-50/60 p-4 text-xs leading-6 text-ink/65">{t.returnInfo}</p>

        {sent ? (
          <div className="mt-6 rounded-2xl border border-moss/30 bg-moss/10 p-5 text-sm leading-7 text-ink/70">
            <p className="font-semibold text-ink">{t.sentTitle}</p>
            <p>{t.sentText}</p>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl bg-white/55 p-5 ring-1 ring-ink/10">
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="vq-message">{t.message}</label><textarea id="vq-message" required minLength={5} maxLength={1000} rows={4} value={form.message} onChange={(e) => update('message', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder={t.messagePlaceholder}></textarea></div>
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="vq-finder-name">{t.name}</label><input id="vq-finder-name" maxLength={120} value={form.finder_name} onChange={(e) => update('finder_name', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" /></div>
            <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="vq-finder-contact">{t.contact}</label><input id="vq-finder-contact" maxLength={160} value={form.finder_contact} onChange={(e) => update('finder_contact', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder={t.contactPlaceholder} /></div>
            <div className="rounded-xl border border-ink/10 bg-paper/60 p-4">
              <label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="vq-photo">{t.photo}</label>
              <input id="vq-photo" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={choosePhoto} className="block w-full text-xs text-ink/65 file:mr-3 file:rounded-lg file:border-0 file:bg-ink file:px-3 file:py-2 file:text-xs file:font-bold file:text-paper" />
              <p className="mt-2 text-[10px] leading-4 text-ink/50">{t.photoHint}</p>
              {photoPreview && <div className="mt-3 flex items-center gap-3"><img src={photoPreview} alt={t.photo} className="h-20 w-20 rounded-lg object-cover ring-1 ring-ink/10" /><button type="button" onClick={removePhoto} className="text-xs font-semibold underline underline-offset-4">{t.photoRemove}</button></div>}
            </div>
            <div className="hidden" aria-hidden="true"><label>No rellenar<input tabIndex={-1} value={form.website} onChange={(e) => update('website', e.target.value)} /></label></div>
            <label className="flex items-start gap-3 rounded-xl border border-ink/10 bg-paper/60 p-4 text-xs leading-5 text-ink/65"><input type="checkbox" checked={form.consent} onChange={(e) => update('consent', e.target.checked)} className="mt-0.5 accent-[#c96f4a]" /><span>{t.consent} <Link className="underline underline-offset-4" to="/privacidad">{t.privacy}</Link>.</span></label>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}
            <button disabled={loading} className="w-full rounded-xl bg-ink px-5 py-4 text-sm font-bold text-paper transition hover:bg-clay disabled:opacity-60">{loading ? t.sending : t.send}</button>
          </form>
        )}
        <div className="mt-8 rounded-2xl border border-clay/25 bg-[#fff8eb] p-5">
          <p className="font-display text-xl leading-tight tracking-[-0.02em]">{t.createTitle}</p>
          <p className="mt-2 text-xs leading-5 text-ink/60">{t.createText}</p>
          <Link to={`/vuelveqr?utm_source=vuelveqr&utm_medium=found-page&utm_campaign=vuelveqr-2026q4&utm_content=${encodeURIComponent(id)}`} className="mt-4 inline-block rounded-xl bg-ink px-4 py-2.5 text-xs font-bold text-paper transition hover:bg-clay">{t.createCta}</Link>
        </div>
        <p className="mt-6 text-xs leading-5 text-ink/45">{t.footer}</p>
      </section>
    </Layout>
  );
}
