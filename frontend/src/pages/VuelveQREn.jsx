import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { createVuelveQR } from '../lib/api';
import Layout from '../components/Layout';

const kinds = ['Suitcase', 'Backpack', 'Bag', 'Wallet', 'Keys', 'Equipment', 'Other'];
const faqs = [
  ['Is this a GPS tracker?', 'No. VuelveQR has no GPS and does not transmit the location of the item. It only lets the finder contact the owner privately.'],
  ['What does the finder see?', 'Only the item name, its type and a form to send a private message. They never see your email or phone number.'],
  ['What does the owner receive?', 'An email with the message and a copy in the private management page. If the finder leaves a contact, the owner can reply directly.'],
  ['Can I print several labels or wristbands?', 'Yes. Each format prints several units with the same QR: luggage tags (6), luggage wristbands (7 strips with 2 QRs each), stickers (12), inner cards (4) and Christmas labels (6).'],
  ['How do I print and attach the wristband?', 'Choose the Luggage wristband format, print on A4 at 100% without fitting to page, and cut the 7 strips along the dashed line. Pass the strip through the handle and join the two halves on the reverse with double-sided tape, without sticking it to the handle and without loose tails. For testing, use adhesive paper and a clear cover; plain paper does not withstand rain, rubbing or luggage handling well. For a tougher option, test polyester, printable polypropylene or Tyvek compatible with your printer, checking first that the QR scans. If you laminate it, make sure glare does not cover the code. Do not add your name, phone number or address, and keep another QR inside the suitcase. The wristband is a printable: no physical wristband or material is included. It is not a GPS tracker and does not guarantee recovery.'],
  ['What happens if I disable or delete it?', 'All printed labels stop opening the public page. Deleting is permanent. You can also renew the QR to invalidate every previous label.'],
  ['What should I not put in the item name?', 'Do not include a phone number, email address, home address or third-party data. The name and type are public; the private note is not published.'],
  ['How do I check that the QR is from VuelveQR?', 'It must open tarjetas.pruebapublica.com/v/… and show the item. If it opens another site or asks for data, do not use it.'],
  ['Can the finder send a photo?', 'Yes, optionally. The photo is stored with the alert, sent to the owner and only visible from their management page. It is not published and does not by itself prove ownership.'],
  ['Is VuelveQR another Tarjeta Viva?', 'No. It shares email access and the management panel, but it is a separate identifier with its own QR, labels and public page.'],
];
function enError(message) {
  if (/demasiados/i.test(message)) return 'Too many requests. Please try again later.';
  if (/email/i.test(message)) return 'Please check the email address.';
  if (/no encontrado|desactivado/i.test(message)) return 'This identifier is not active.';
  return 'The operation could not be completed. Please try again.';
}

export default function VuelveQREn() {
  const [form, setForm] = useState({ label: '', kind: 'Suitcase', owner_name: '', owner_email: '', note: '', consent: false });
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  useEffect(() => { document.documentElement.lang = 'en'; document.title = 'VuelveQR: identify luggage and belongings with a private QR'; return () => { document.documentElement.lang = 'es'; }; }, []);
  function update(field, value) { setForm((current) => ({ ...current, [field]: value })); }
  async function submit(event) {
    event.preventDefault(); setError('');
    if (!form.consent) { setError('Please confirm that you accept the privacy terms.'); return; }
    setLoading(true);
    try { await createVuelveQR({ ...form, consent: undefined }); setSent(true); }
    catch (err) { setError(enError(err.message)); }
    finally { setLoading(false); }
  }
  return (
    <Layout>
      <section className="mx-auto max-w-6xl px-5 pb-16 pt-12 sm:px-8 lg:pt-16">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <img src="/vuelveqr-logo.png" alt="VuelveQR" width="900" height="450" className="w-60 sm:w-72" />
          <Link to="/vuelveqr" className="rounded-full border border-ink/15 bg-white/55 px-3 py-1.5 text-[10px] font-bold text-ink/60 hover:border-clay">Español</Link>
        </div>
        <p className="mb-3 mt-7 text-[10px] font-bold uppercase tracking-[0.2em] text-clay">Inside Tarjeta Viva</p>
        <h1 className="font-display text-5xl leading-[0.98] tracking-[-0.04em]">If you lose something, give it a way back.</h1>
        <p className="mt-5 max-w-2xl text-sm leading-7 text-ink/65">Identify luggage, backpacks, bags and keys with a unique QR. If someone finds your belongings, they can send you a private message without seeing your email or phone number.</p>
        <ul className="mt-5 grid gap-2 text-xs text-ink/70 sm:grid-cols-2">
          <li>Optional app</li><li>Your email is never published</li><li>Downloadable, printable labels and wristbands</li><li>Private email alerts</li>
        </ul>
        <div className="mt-7 flex flex-wrap gap-x-5 gap-y-3"><a href="#create" className="rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper hover:bg-clay">Fill in the form</a><a href="#how" className="text-sm font-semibold underline decoration-clay/40 underline-offset-4 hover:text-clay">How it works</a></div>
        <p className="mt-3 text-xs font-semibold text-ink/55">Free now · Plus €9/year planned · not charged yet; commercial licence in preparation (expected mid-January 2027)</p>
        <p className="mt-6 text-xs leading-5 text-ink/45">Already have a VuelveQR and lost the management link? <Link className="underline underline-offset-4" to="/vuelveqr/recuperar">Recover access by email</Link>. New links invalidate previous ones.</p>

        <div id="create" className="mt-12 grid scroll-mt-24 gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
          <figure className="hidden max-w-[420px] lg:block">
            <picture>
              <source type="image/avif" srcSet="/vuelveqr-tag-en-480.avif 480w, /vuelveqr-tag-en-720.avif 720w" sizes="(min-width: 1024px) 420px, 0px" />
              <source type="image/webp" srcSet="/vuelveqr-tag-en-480.webp 480w, /vuelveqr-tag-en-720.webp 720w" sizes="(min-width: 1024px) 420px, 0px" />
              <img src="/vuelveqr-tag-en-480.jpg" srcSet="/vuelveqr-tag-en-480.jpg 480w, /vuelveqr-tag-en-720.jpg 720w" sizes="(min-width: 1024px) 420px, 0px" alt="Illustrative VuelveQR luggage tag with a sample QR code" width="480" height="640" loading="lazy" decoding="async" className="w-full rounded-2xl border border-ink/10 shadow-[0_18px_45px_rgba(16,42,47,.12)]" />
            </picture>
            <figcaption className="mt-3 text-[10px] leading-4 text-ink/45">Illustrative VuelveQR luggage tag.</figcaption>
          </figure>
          <div className="max-w-xl">
          {sent ? <div className="rounded-2xl border border-moss/30 bg-moss/10 p-5 text-sm leading-7 text-ink/70"><p className="font-semibold text-ink">Identifier created.</p><p>I have sent an activation link to your email. The QR will not work until you activate it.</p><p className="mt-2">If it does not arrive in a few minutes, check spam or create it again.</p><Link to="/" className="mt-4 inline-block text-xs font-semibold underline underline-offset-4">Back to Tarjeta Viva</Link></div> : (
            <form onSubmit={submit} className="space-y-4 rounded-2xl bg-white/55 p-5 ring-1 ring-ink/10 sm:p-6">
              <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="vqe-label">What do you want to identify? *</label><input id="vqe-label" required minLength={2} maxLength={120} value={form.label} onChange={(e) => update('label', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="Black cabin suitcase" /><p className="mt-1 text-[10px] leading-4 text-clay-dark">Do not include a phone number, email address or home address: the item name is public.</p></div>
              <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="vqe-kind">Type</label><select id="vqe-kind" value={form.kind} onChange={(e) => update('kind', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay">{kinds.map((kind) => <option key={kind} value={kind}>{kind}</option>)}</select></div>
              <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="vqe-name">Your name (optional)</label><input id="vqe-name" maxLength={120} value={form.owner_name} onChange={(e) => update('owner_name', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="Not published" /></div>
              <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="vqe-note">Private note (optional)</label><input id="vqe-note" maxLength={160} value={form.note} onChange={(e) => update('note', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="e.g. Australia trip, December" /><p className="mt-1 text-[10px] leading-4 text-ink/50">Only you see this in management. It is not published.</p></div>
              <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="vqe-email">Email for alerts *</label><input id="vqe-email" type="email" required maxLength={160} value={form.owner_email} onChange={(e) => update('owner_email', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="you@email.com" /></div>
              <label className="flex items-start gap-3 rounded-xl border border-ink/10 bg-paper/60 p-4 text-xs leading-5 text-ink/65"><input type="checkbox" checked={form.consent} onChange={(e) => update('consent', e.target.checked)} className="mt-0.5 accent-[#c96f4a]" /><span>I agree to store this identifier and receive alerts at my email. My address is not published. <Link className="underline underline-offset-4" to="/en/privacidad">Privacy</Link>.</span></label>
              {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}
              <button disabled={loading} className="w-full rounded-xl bg-ink px-5 py-4 text-sm font-bold text-paper hover:bg-clay disabled:opacity-60">{loading ? 'Creating…' : 'Create my VuelveQR'}</button>
              <p className="text-center text-[10px] leading-4 text-ink/60">The QR contains no email or phone number. There is no GPS or tracking.</p>
              <p className="text-center text-[10px] leading-4 text-ink/55">When someone sends an alert, you will receive an email and a copy in your management page. If they leave a contact, you can reply.</p>
            </form>
          )}
          </div>
        </div>
        <section id="how" className="mt-16 scroll-mt-24 border-t border-ink/10 pt-10"><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-clay">How it works</p><h2 className="mt-2 font-display text-3xl leading-none tracking-[-0.03em] sm:text-4xl">Three steps. No app required.</h2><div className="mt-6 grid gap-4 sm:grid-cols-3"><article className="rounded-2xl border border-ink/10 bg-white/45 p-5"><span className="text-[10px] font-bold tracking-[0.16em] text-clay">01</span><h3 className="mt-3 font-display text-2xl leading-none">Identify</h3><p className="mt-2 text-xs leading-6 text-ink/65">Create the identifier, name it and link it to your email.</p></article><article className="rounded-2xl border border-ink/10 bg-white/45 p-5"><span className="text-[10px] font-bold tracking-[0.16em] text-clay">02</span><h3 className="mt-3 font-display text-2xl leading-none">Place it</h3><p className="mt-2 text-xs leading-6 text-ink/65">Activate it and print luggage tags, wristbands, stickers or inner cards.</p></article><article className="rounded-2xl border border-ink/10 bg-white/45 p-5"><span className="text-[10px] font-bold tracking-[0.16em] text-clay">03</span><h3 className="mt-3 font-display text-2xl leading-none">Get notified</h3><p className="mt-2 text-xs leading-6 text-ink/65">If someone finds it, they can send a private message to your email.</p></article></div></section>
        <section id="privacy" className="mt-16 rounded-2xl border border-moss/25 bg-moss/10 p-5 sm:p-6"><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-moss">Privacy</p><h2 className="mt-2 font-display text-2xl leading-none">Your privacy matters.</h2><div className="mt-4 grid gap-3 text-xs leading-6 text-ink/65 sm:grid-cols-3"><p><strong className="text-ink">No GPS.</strong> The QR does not transmit the item location.</p><p><strong className="text-ink">Your email is private.</strong> It is only used to receive alerts.</p><p><strong className="text-ink">You stay in control.</strong> Disable or delete the identifier whenever you want.</p></div></section>
        <section id="faq" className="mt-16 border-t border-ink/10 pt-10"><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-clay">FAQ</p><h2 className="mt-2 font-display text-3xl leading-none tracking-[-0.03em] sm:text-4xl">What you should know.</h2><div className="mt-6 max-w-3xl divide-y divide-ink/10 border-y border-ink/10">{faqs.map(([q,a]) => <details key={q} className="group py-4"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">{q}<span className="text-clay transition group-open:rotate-45">+</span></summary><p className="mt-3 max-w-2xl text-xs leading-6 text-ink/65">{a}</p></details>)}</div></section>
      </section>
    </Layout>
  );
}
