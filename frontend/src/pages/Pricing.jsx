import { Link } from 'react-router-dom';
import Layout from '../components/Layout';

export default function Pricing() {
  return (
    <Layout>
      <section className="mx-auto max-w-5xl px-5 py-14 sm:px-8 lg:py-20">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-clay-dark">Precios</p>
        <h1 className="max-w-3xl font-display text-5xl leading-[0.98] tracking-[-0.04em] sm:text-6xl">Primero la tarjeta. Después, lo que necesites.</h1>
        <p className="mt-5 max-w-2xl text-[15px] leading-7 text-ink/70">Sin cuenta obligatoria y sin cuotas para empezar. Los pagos de Pro y de Tarjeta Viva Especiales estarán disponibles más adelante; no cobro nada hasta que esté probado.</p>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <article className="rounded-2xl border border-ink/15 bg-white/55 p-6 sm:p-8">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-moss">Gratis</p>
            <p className="mt-4 font-display text-5xl">0 €</p>
            <p className="mt-2 text-sm leading-6 text-ink/60">Para empezar y compartir tu tarjeta.</p>
            <ul className="mt-7 space-y-3 text-sm text-ink/75">
              <li>Tarjeta viva con URL y QR</li>
              <li>Email, teléfono, web y redes</li>
              <li>Guardar contacto (vCard)</li>
              <li>Edición mediante enlace privado</li>
              <li>Visitas, escaneos QR y clics agregados</li>
              <li>QR PNG y SVG · versión imprimible</li>
            </ul>
            <Link to="/" className="mt-8 block rounded-xl bg-ink px-5 py-3 text-center text-sm font-bold text-paper transition hover:bg-clay">Crear gratis</Link>
          </article>

          <article className="rounded-2xl border border-clay/40 bg-ink p-6 text-paper sm:p-8">
            <div className="flex items-center justify-between gap-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-clay-dark">Pro</p>
              <span className="rounded-full border border-paper/20 px-3 py-1 text-[9px] uppercase tracking-[0.14em] text-paper/70">Próximamente</span>
            </div>
            <p className="mt-4 font-display text-5xl">9,90 € <span className="font-sans text-base font-normal text-paper/60">/ año</span></p><p className="mt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-paper/55">Precio previsto · sin cobro activo</p>
            <p className="mt-2 text-sm leading-6 text-paper/65">Para una identidad profesional más cuidada.</p>
            <ul className="mt-7 space-y-3 text-sm text-paper/80">
              <li>Plantilla Pro</li>
              <li>Sin marca Tarjeta Viva en la tarjeta pública</li>
              <li>Las funciones nuevas de identidad profesional</li>
            </ul>
            <a href="mailto:info@pruebapublica.com?subject=Tarjeta%20Viva%20Pro" className="mt-8 block rounded-xl border border-paper/25 px-5 py-3 text-center text-sm font-bold text-paper transition hover:border-clay hover:text-clay">Avísame cuando esté</a>
          </article>
        </div>

        <section id="especiales" className="mt-10 scroll-mt-24 rounded-2xl border border-clay/30 bg-[#fff8eb] p-6 sm:p-8">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-clay-dark">Tarjeta Viva Especiales · planes previstos</p>
          <h2 className="mt-2 font-display text-4xl leading-none tracking-[-0.03em]">Tarjetas Especiales sin registro para quien las recibe.</h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-ink/65">Ahora se puede crear gratis. Estos precios son una previsión: no hay cobro activo ni botón de pago.</p>
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            <article className="rounded-xl border border-ink/10 bg-white/60 p-4"><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-moss">Básica</p><p className="mt-2 font-display text-3xl">Gratis</p><p className="mt-2 text-xs leading-5 text-ink/60">Diseños sencillos y marca Tarjeta Viva.</p></article>
            <article className="rounded-xl border border-ink/10 bg-white/60 p-4"><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-clay-dark">Especial</p><p className="mt-2 font-display text-3xl">1,49 € <span className="font-sans text-xs font-normal text-ink/45">previsto</span></p><p className="mt-2 text-xs leading-5 text-ink/60">Diseños premium y personalización.</p></article>
            <article className="rounded-xl border border-ink/10 bg-white/60 p-4"><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-clay-dark">Personalizada</p><p className="mt-2 font-display text-3xl">3,90 € <span className="font-sans text-xs font-normal text-ink/45">previsto</span></p><p className="mt-2 text-xs leading-5 text-ink/60">Diseño especial, fotografía y composición personalizada.</p></article>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-4"><Link to="/felicitaciones" className="rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper transition hover:bg-clay">Crear felicitación gratis</Link><a href="mailto:info@pruebapublica.com?subject=Tarjeta%20Viva%20Especiales%20Personalizada" className="text-sm font-semibold underline decoration-clay/40 underline-offset-4 hover:text-clay">Hablar de una personalizada</a></div>
        </section>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-ink/10 bg-paper/60 p-5 text-xs leading-6 text-ink/65 sm:p-6"><h2 className="font-display text-2xl text-ink">Privacidad</h2><p className="mt-2">La tarjeta pública es pública por diseño: quien tenga el enlace o el QR puede ver los datos que hayas decidido publicar. Lleva <code>noindex</code> para no aparecer en buscadores salvo que actives la indexación. La edición va por un enlace privado con token.</p></div>
          <div className="rounded-2xl border border-ink/10 bg-paper/60 p-5 text-xs leading-6 text-ink/65 sm:p-6"><h2 className="font-display text-2xl text-ink">Qué se mide</h2><p className="mt-2">Visitas, escaneos QR y clics de contacto, siempre agregados. No se usan cookies publicitarias ni se identifica a quien abre la tarjeta. Las cifras sirven para saber si el enlace se usa, no para crear perfiles.</p></div>
        </div>

        <div className="mt-4 rounded-2xl border border-ink/10 bg-paper/60 p-5 text-xs leading-6 text-ink/65 sm:p-6">
          <p><strong className="text-ink">Honestidad:</strong> el pago aún no está habilitado. No hay un dominio dedicado para Tarjeta Viva: usamos el subdominio de Prueba Pública, que sí es propio. Tampoco hay cuentas de equipo ni CRM en esta versión.</p>
        </div>
      </section>
    </Layout>
  );
}
