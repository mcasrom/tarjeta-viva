import { Link, useLocation } from 'react-router-dom';
import InstallPWA from './InstallPWA';
import { APP_VERSION, formatBuildDate } from '../lib/build';

const ES = {
  subtitle: 'Identificación y acceso con QR',
  solutions: 'Soluciones', myCards: 'Mis tarjetas', recover: 'Recuperar', pricing: 'Precios', create: 'Crear tarjeta',
  modes: [['/', 'Tarjeta'], ['/felicitaciones', 'Especiales'], ['/qr', 'Proyectos'], ['/eventos', 'Eventos']], utility: 'Utilidad',
  footer: 'Tarjeta Viva · identificación y acceso con QR', createYours: 'Crear la tuya', privacy: 'Privacidad', qr: 'QR proyectos', vuelveqr: 'VuelveQR', events: 'Eventos', terms: 'Términos',
  legal: 'Comercializa: MJ Martinez · Desarrollo: soluciones propias',
};
const EN = {
  subtitle: 'QR identification and access',
  solutions: 'Solutions', myCards: 'My cards', recover: 'Recover', pricing: 'Pricing', create: 'Create card',
  modes: [['/', 'Card'], ['/felicitaciones', 'Special'], ['/qr', 'Projects'], ['/eventos', 'Events']], utility: 'Utility',
  footer: 'Tarjeta Viva · digital cards with QR', createYours: 'Create yours', privacy: 'Privacy', qr: 'QR projects', vuelveqr: 'VuelveQR', events: 'Events', terms: 'Terms',
  legal: 'Commercialised by MJ Martinez · Built by the author',
};

export default function Layout({ children, compact = false }) {
  const { pathname } = useLocation();
  const en = pathname === '/en' || pathname.startsWith('/en/');
  const t = en ? EN : ES;
  const locale = en ? 'en-GB' : 'es-ES';
  const vq = en ? '/en/vuelveqr' : '/vuelveqr';
  const privacy = en ? '/en/privacidad' : '/privacidad';
  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-ink/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-5 py-5 sm:gap-4 sm:px-8">
          <Link to="/" className="group flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-full border border-ink/30 text-sm font-semibold tracking-tight transition group-hover:border-clay sm:size-10 sm:text-base">TV</span>
            <span>
              <span className="block font-display text-xl leading-none tracking-tight sm:text-2xl">Tarjeta Viva</span>
              <span className="mt-1 block text-[10px] uppercase tracking-[0.2em] text-ink/70 sm:text-[11px]">{t.subtitle}</span>
            </span>
          </Link>
          <div className="flex items-center gap-4">
            <a href="https://soluciones.pruebapublica.com/?utm_source=tarjeta-viva&amp;utm_medium=header&amp;utm_campaign=catalogo-2026q4" className="hidden text-xs text-ink/70 underline decoration-clay/25 underline-offset-4 hover:text-clay sm:inline">{t.solutions}</a>
            <Link to="/mis-tarjetas" className="hidden text-xs font-semibold text-ink underline decoration-clay/40 underline-offset-4 hover:text-clay sm:inline">{t.myCards}</Link>
            <Link to="/recuperar" className="hidden text-xs font-semibold text-ink underline decoration-clay/40 underline-offset-4 hover:text-clay sm:inline">{t.recover}</Link>
            <Link to="/precios" className="text-xs text-ink/70 underline decoration-clay/25 underline-offset-4 hover:text-clay">{t.pricing}</Link>
            <Link to="/" className="rounded-full border border-ink/20 px-4 py-2 text-xs font-semibold transition hover:border-clay hover:text-clay">{t.create}</Link>
          </div>
        </div>
      </header>
      <nav aria-label="Modalidades de Tarjeta Viva" className="border-b border-ink/10 bg-white/25">
          <div className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-5 py-2 text-xs sm:px-8">
            {t.modes.map(([to, label]) => {
              const active = (to === '/' && pathname === '/') || (to === '/felicitaciones' && (pathname.startsWith('/felicitaciones') || pathname.startsWith('/felicitacion/'))) || (to === '/qr' && pathname === '/qr') || (to === '/eventos' && (pathname === '/eventos' || pathname.startsWith('/evento') || pathname.startsWith('/e/') || pathname.startsWith('/editar-evento')));
              return <Link key={to} to={to} aria-current={active ? 'page' : undefined} className={`shrink-0 rounded-full px-3 py-1.5 font-semibold transition ${active ? 'bg-ink text-paper' : 'text-ink/65 hover:bg-ink/5 hover:text-clay-dark'}`}>{label}</Link>;
            })}
            <span className="mx-2 h-4 w-px shrink-0 bg-ink/10" aria-hidden="true" />
            <span className="shrink-0 text-[9px] font-bold uppercase tracking-[0.14em] text-ink/35">{t.utility}</span>
            <Link to={vq} aria-current={pathname.startsWith('/vuelveqr') ? 'page' : undefined} className={`shrink-0 rounded-full px-3 py-1.5 font-semibold transition ${pathname.startsWith('/vuelveqr') ? 'bg-moss/15 text-moss' : 'text-ink/65 hover:bg-moss/10 hover:text-moss'}`}>VuelveQR</Link>
          </div>
      </nav>
      <main>{children}</main>
      {!compact ? (
        <footer className="mx-auto flex max-w-6xl flex-wrap gap-x-5 gap-y-2 px-5 py-10 text-sm text-ink/75 sm:px-8">
          <span>{t.footer}</span>
          <Link className="underline decoration-clay/40 underline-offset-4 hover:text-clay" to="/">{t.createYours}</Link>
          <Link className="underline decoration-clay/40 underline-offset-4 hover:text-clay" to={privacy}>{t.privacy}</Link>
          <Link className="underline decoration-clay/40 underline-offset-4 hover:text-clay" to="/qr">{t.qr}</Link>
          <Link className="underline decoration-clay/40 underline-offset-4 hover:text-clay" to="/felicitaciones">Especiales</Link>
          <Link className="underline decoration-clay/40 underline-offset-4 hover:text-clay" to={vq}>{t.vuelveqr}</Link>
          <Link className="underline decoration-clay/40 underline-offset-4 hover:text-clay" to="/precios">{t.pricing}</Link>
          <a className="underline decoration-clay/40 underline-offset-4 hover:text-clay" href="https://soluciones.pruebapublica.com/?utm_source=tarjeta-viva&amp;utm_medium=footer&amp;utm_campaign=catalogo-2026q4">{t.solutions}</a>
          <Link className="underline decoration-clay/40 underline-offset-4 hover:text-clay" to="/eventos">{t.events}</Link>
          <Link className="underline decoration-clay/40 underline-offset-4 hover:text-clay" to="/mis-tarjetas">{t.myCards}</Link>
          <Link className="underline decoration-clay/40 underline-offset-4 hover:text-clay" to="/recuperar">{t.recover}</Link>
          <Link className="underline decoration-clay/40 underline-offset-4 hover:text-clay" to="/terminos">{t.terms}</Link>
          <span>v{APP_VERSION} · {formatBuildDate(locale)} · AGPL-3.0 · {t.legal}</span>
          <InstallPWA lang={en ? 'en' : 'es'} />
        </footer>
      ) : (
        <footer className="mx-auto flex max-w-6xl flex-wrap gap-x-5 gap-y-2 px-5 py-7 text-[13px] text-ink/75 sm:px-8">
          <Link className="underline decoration-clay/30 underline-offset-4 hover:text-clay" to={privacy}>{t.privacy}</Link>
          <Link className="underline decoration-clay/30 underline-offset-4 hover:text-clay" to="/qr">{t.qr}</Link>
          <Link className="underline decoration-clay/30 underline-offset-4 hover:text-clay" to={vq}>{t.vuelveqr}</Link>
          <Link className="underline decoration-clay/30 underline-offset-4 hover:text-clay" to="/precios">{t.pricing}</Link>
          <a className="underline decoration-clay/30 underline-offset-4 hover:text-clay" href="https://soluciones.pruebapublica.com/?utm_source=tarjeta-viva&amp;utm_medium=footer&amp;utm_campaign=catalogo-2026q4">{t.solutions}</a>
          <Link className="underline decoration-clay/30 underline-offset-4 hover:text-clay" to="/eventos">{t.events}</Link>
          <Link className="underline decoration-clay/30 underline-offset-4 hover:text-clay" to="/mis-tarjetas">{t.myCards}</Link>
          <Link className="underline decoration-clay/30 underline-offset-4 hover:text-clay" to="/recuperar">{t.recover}</Link>
          <Link className="underline decoration-clay/30 underline-offset-4 hover:text-clay" to="/terminos">{t.terms}</Link>
          <span>v{APP_VERSION} · {formatBuildDate(locale)} · AGPL-3.0 · {t.legal}</span>
          <InstallPWA lang={en ? 'en' : 'es'} />
        </footer>
      )}
    </div>
  );
}
