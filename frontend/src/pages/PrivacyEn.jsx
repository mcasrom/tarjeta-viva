import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';

export default function PrivacyEn() {
  useEffect(() => { document.documentElement.lang = 'en'; document.title = 'Privacy · Tarjeta Viva'; return () => { document.documentElement.lang = 'es'; }; }, []);
  return (
    <Layout>
      <article className="mx-auto max-w-3xl px-5 py-12 sm:px-8 lg:py-20">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-clay">Legal</p>
        <h1 className="font-display text-4xl leading-tight tracking-[-0.03em] sm:text-5xl">Privacy.</h1>
        <div className="mt-8 space-y-7 text-sm leading-7 text-ink/70">
          <section><h2 className="font-display text-xl text-ink">Who processes the data</h2><p className="mt-2">Tarjeta Viva is commercialised by MJ Martinez. Data controller: María José Martínez (MJ Martinez), owner of the commercial activity for these services. Technology development and maintenance: Miguel Castillo, technical collaborator acting as data processor under the controller's instructions. Contact: <a className="underline underline-offset-4" href="mailto:info@pruebapublica.com">info@pruebapublica.com</a>.</p></section>
          <section><h2 className="font-display text-xl text-ink">What is collected</h2><p className="mt-2">The card data you enter (name, company, role, contact details, links) is public by design. VuelveQR stores the item label, type, owner email, private note and the messages sent by finders. Finder messages are sent to the owner by email and kept in the owner's management page. The finder may attach an optional photo: it is stored with the message, sent to the owner and only visible from their management page; it is not published. The public page does not show the owner email or phone.</p></section>
          <section><h2 className="font-display text-xl text-ink">Purpose and legal basis</h2><p className="mt-2">To create and show the card or identifier, send private alerts and let the owner manage the service. The legal basis is consent and the performance of the requested service. No advertising profiles are created.</p></section>
          <section><h2 className="font-display text-xl text-ink">Storage and access</h2><p className="mt-2">The card remains until removal is requested. VuelveQR alerts are kept in management until the identifier is deleted. Hosting is in the EU (Hetzner); delivery may pass through Cloudflare. No analytics cookies are used. Inactivity policy: if a QR shows no use for 11 months, an informative email is sent (if an email exists); at 24 months, a second notice. QR codes are not rotated or deleted automatically for inactivity at this stage; identifiers are never reused for other users.</p></section>
          <section><h2 className="font-display text-xl text-ink">Special Cards</h2><p className="mt-2">If you publish a greeting, the title, message, re-encoded image, links and optional video are stored to show them on the public page. Metadata is removed from images. The management link can withdraw it; after withdrawal the page, PDF and QR stop working and it enters a 14-day recoverable trash; after that it is permanently deleted, without prejudice to backups. The optional recovery email is not published, is used to send the management link and QR on publication (if provided) and to resend links if they are lost. If no email is provided, the only way to manage or withdraw the card is the management link; without it, it cannot be recovered from the website. There are no accounts or analytics cookies. The address remains stable while published, with no technical guarantee of indefinite preservation.</p></section>
          <section><h2 className="font-display text-xl text-ink">Abuse prevention</h2><p className="mt-2">Daily counters by type of use and hashed email keys are stored to limit mass creation, spam and abusive email. They are not published or used for profiling. Recovery and activation requests are limited per email and email delivery has a daily cap. This data is kept only for security and removed or anonymised when no longer needed.</p></section>
          <section><h2 className="font-display text-xl text-ink">Rights</h2><p className="mt-2">You can request access, rectification, erasure, objection or portability by writing to the contact address. You can also complain to the Spanish Data Protection Agency.</p></section>
          <p className="text-xs text-ink/45">Last updated: 18 December 2026. This is a courtesy English version; the Spanish text is the reference.</p>
        </div>
        <p className="mt-8 text-sm"><Link className="underline underline-offset-4" to="/en/vuelveqr">Back to VuelveQR</Link></p>
      </article>
    </Layout>
  );
}
