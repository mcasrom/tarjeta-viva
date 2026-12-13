import { Link } from 'react-router-dom';
import InstallPWA from './InstallPWA';
import { APP_VERSION, formatBuildDate } from '../lib/build';

export default function Layout({ children, compact = false }) {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-ink/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Link to="/" className="group flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-full border border-ink/30 text-sm font-semibold tracking-tight transition group-hover:border-clay sm:size-10 sm:text-base">
              TV
            </span>
            <span>
              <span className="block font-display text-xl leading-none tracking-tight sm:text-2xl">Tarjeta Viva</span>
              <span className="mt-1 block text-[10px] uppercase tracking-[0.2em] text-ink/70 sm:text-[11px]">Tu identidad, en un gesto</span>
            </span>
          </Link>
          <div className="flex items-center gap-4">
            <a href="https://soluciones.pruebapublica.com/?utm_source=tarjeta-viva&amp;utm_medium=header&amp;utm_campaign=catalogo-2026q4" className="hidden text-xs text-ink/70 underline decoration-clay/25 underline-offset-4 hover:text-clay sm:inline">Soluciones</a>
            <Link to="/mis-tarjetas" className="hidden text-xs font-semibold text-ink underline decoration-clay/40 underline-offset-4 hover:text-clay sm:inline">Mis tarjetas</Link>
            <Link to="/recuperar" className="text-xs font-semibold text-ink underline decoration-clay/40 underline-offset-4 hover:text-clay">Recuperar</Link>
            <Link to="/precios" className="text-xs text-ink/70 underline decoration-clay/25 underline-offset-4 hover:text-clay">Precios</Link>
            <Link to="/" className="rounded-full border border-ink/20 px-4 py-2 text-xs font-semibold transition hover:border-clay hover:text-clay">
              Crear tarjeta
            </Link>
          </div>
        </div>
      </header>
      <main>{children}</main>
      {!compact ? (
        <footer className="mx-auto flex max-w-6xl flex-wrap gap-x-5 gap-y-2 px-5 py-10 text-sm text-ink/75 sm:px-8">
          <span>Tarjeta Viva · tarjetas digitales con QR</span>
          <Link className="underline decoration-clay/40 underline-offset-4 hover:text-clay" to="/">Crear la tuya</Link>
          <Link className="underline decoration-clay/40 underline-offset-4 hover:text-clay" to="/privacidad">Privacidad</Link>
          <Link className="underline decoration-clay/40 underline-offset-4 hover:text-clay" to="/qr">QR proyectos</Link>
          <Link className="underline decoration-clay/40 underline-offset-4 hover:text-clay" to="/vuelveqr">VuelveQR</Link>
          <Link className="underline decoration-clay/40 underline-offset-4 hover:text-clay" to="/precios">Precios</Link>
          <a className="underline decoration-clay/40 underline-offset-4 hover:text-clay" href="https://soluciones.pruebapublica.com/?utm_source=tarjeta-viva&amp;utm_medium=footer&amp;utm_campaign=catalogo-2026q4">Soluciones</a>
          <Link className="underline decoration-clay/40 underline-offset-4 hover:text-clay" to="/eventos">Eventos</Link>
          <Link className="underline decoration-clay/40 underline-offset-4 hover:text-clay" to="/mis-tarjetas">Mis tarjetas</Link>
          <Link className="underline decoration-clay/40 underline-offset-4 hover:text-clay" to="/recuperar">Recuperar</Link>
          <Link className="underline decoration-clay/40 underline-offset-4 hover:text-clay" to="/terminos">Términos</Link>
          <span>v{APP_VERSION} · {formatBuildDate()} · AGPL-3.0 · Comercializa: MJ Martinez · Desarrollo: soluciones propias</span>
          <InstallPWA />
        </footer>
      ) : (
        <footer className="mx-auto flex max-w-6xl flex-wrap gap-x-5 gap-y-2 px-5 py-7 text-[13px] text-ink/75 sm:px-8">
          <Link className="underline decoration-clay/30 underline-offset-4 hover:text-clay" to="/privacidad">Privacidad</Link>
          <Link className="underline decoration-clay/30 underline-offset-4 hover:text-clay" to="/qr">QR proyectos</Link>
          <Link className="underline decoration-clay/30 underline-offset-4 hover:text-clay" to="/vuelveqr">VuelveQR</Link>
          <Link className="underline decoration-clay/30 underline-offset-4 hover:text-clay" to="/precios">Precios</Link>
          <a className="underline decoration-clay/30 underline-offset-4 hover:text-clay" href="https://soluciones.pruebapublica.com/?utm_source=tarjeta-viva&amp;utm_medium=footer&amp;utm_campaign=catalogo-2026q4">Soluciones</a>
          <Link className="underline decoration-clay/30 underline-offset-4 hover:text-clay" to="/eventos">Eventos</Link>
          <Link className="underline decoration-clay/30 underline-offset-4 hover:text-clay" to="/mis-tarjetas">Mis tarjetas</Link>
          <Link className="underline decoration-clay/30 underline-offset-4 hover:text-clay" to="/recuperar">Recuperar</Link>
          <Link className="underline decoration-clay/30 underline-offset-4 hover:text-clay" to="/terminos">Términos</Link>
          <span>v{APP_VERSION} · {formatBuildDate()} · AGPL-3.0 · Comercializa: MJ Martinez · Desarrollo: soluciones propias</span>
          <InstallPWA />
        </footer>
      )}
    </div>
  );
}
