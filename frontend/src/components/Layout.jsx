import { Link } from 'react-router-dom';

export default function Layout({ children, compact = false }) {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-ink/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Link to="/" className="group flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-full border border-ink/30 text-sm font-semibold tracking-tight transition group-hover:border-clay">
              TV
            </span>
            <span>
              <span className="block font-display text-xl leading-none tracking-tight">Tarjeta Viva</span>
              <span className="mt-1 block text-[10px] uppercase tracking-[0.2em] text-ink/50">Tu identidad, en un gesto</span>
            </span>
          </Link>
          <Link to="/" className="rounded-full border border-ink/20 px-4 py-2 text-xs font-semibold transition hover:border-clay hover:text-clay">
            Crear tarjeta
          </Link>
        </div>
      </header>
      <main>{children}</main>
      {!compact && (
        <footer className="mx-auto max-w-6xl px-5 py-10 text-xs text-ink/50 sm:px-8">
          Tarjeta Viva · tarjetas digitales con QR · <Link className="underline decoration-clay/40 underline-offset-4 hover:text-clay" to="/">Crear la tuya</Link>
        </footer>
      )}
    </div>
  );
}
