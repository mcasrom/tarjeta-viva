import { Link } from 'react-router-dom';
import Layout from '../components/Layout';

export default function Pricing() {
  return (
    <Layout>
      <section className="mx-auto max-w-5xl px-5 py-14 sm:px-8 lg:py-20">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-clay-dark">Precios · Tarjeta Viva</p>
        <h1 className="max-w-3xl font-display text-5xl leading-[0.98] tracking-[-0.04em] sm:text-6xl">Primero la tarjeta. Después, lo que necesites.</h1>
        <p className="mt-5 max-w-2xl text-[15px] leading-7 text-ink/70">Sin cuenta obligatoria y sin cuotas para empezar. Crear tarjetas, descargar su QR y compartirlas es gratis; no cobro por escanear ni por recibir visitas. La creación básica seguirá siendo gratuita.</p>

        <div className="mt-5 max-w-3xl rounded-2xl border border-clay/25 bg-amber-50/60 p-5 text-xs leading-6 text-ink/70">
          <p><strong className="text-ink">Estado real:</strong> no hay cobros activos ni contratación automática. La licencia de uso comercial está en tramitación (previsión: mediados de enero de 2027). Los planes y precios de esta página son una previsión, no una oferta contractual, hasta que se publiquen las condiciones definitivas.</p>
          <p className="mt-2"><strong className="text-ink">Nuestra política: generosidad en lo básico.</strong> No se cobra por crear una tarjeta, descargar su QR, escanear ni recibir visitas o avisos. Los planes de pago, cuando existan, añadirán capacidad y gestión, no restricciones artificiales.</p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <article className="rounded-2xl border border-ink/15 bg-white/55 p-6 sm:p-8">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-moss">Gratis</p>
            <p className="mt-4 font-display text-5xl">0 €</p>
            <p className="mt-2 text-sm leading-6 text-ink/60">Para empezar y compartir tu tarjeta, sin trampas.</p>
            <ul className="mt-7 space-y-3 text-sm text-ink/75">
              <li>Tarjetas personales y profesionales, eventos y proyectos</li>
              <li>URL pública y QR PNG/SVG · versión imprimible</li>
              <li>Email, teléfono, web, redes y vCard</li>
              <li>Edición mediante enlace privado</li>
              <li>Visitas, escaneos QR y clics agregados</li>
              <li>Sin límite de escaneos ni cobro por compartir</li>
              <li>Sin caducidad mientras se mantenga el servicio gratuito</li>
            </ul>
            <Link to="/" className="mt-8 block rounded-xl bg-ink px-5 py-3 text-center text-sm font-bold text-paper transition hover:bg-clay">Crear gratis</Link>
          </article>

          <article className="rounded-2xl border border-clay/40 bg-ink p-6 text-paper sm:p-8">
            <div className="flex items-center justify-between gap-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-clay-dark">Pro</p>
              <span className="rounded-full border border-paper/20 px-3 py-1 text-[9px] uppercase tracking-[0.14em] text-paper/70">Próximamente</span>
            </div>
            <p className="mt-4 font-display text-5xl">9,90 € <span className="font-sans text-base font-normal text-paper/60">/ año</span></p>
            <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-paper/55">Precio previsto · sin cobro activo · no contractual</p>
            <p className="mt-2 text-sm leading-6 text-paper/65">Mejora de identidad profesional, no un límite de QR.</p>
            <ul className="mt-7 space-y-3 text-sm text-paper/80">
              <li>Plantilla Pro</li>
              <li>Sin marca Tarjeta Viva en la tarjeta pública</li>
              <li>Funciones nuevas de identidad profesional cuando estén listas</li>
              <li>No limita las tarjetas gratuitas ni los escaneos</li>
            </ul>
            <a href="mailto:info@pruebapublica.com?subject=Tarjeta%20Viva%20Pro" className="mt-8 block rounded-xl border border-paper/25 px-5 py-3 text-center text-sm font-bold text-paper transition hover:border-clay hover:text-clay">Avísame cuando esté</a>
          </article>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <section id="especiales" className="scroll-mt-24 rounded-2xl border border-clay/30 bg-[#fff8eb] p-6 sm:p-8">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-clay-dark">Tarjeta Viva Especiales</p>
            <h2 className="mt-2 font-display text-2xl leading-tight tracking-[-0.03em]">Tarjetas Especiales: precios previstos.</h2>
            <p className="mt-3 text-sm leading-6 text-ink/65">Crear y publicar una tarjeta especial es gratis ahora e incluye mensaje, firma, imagen y álbum de hasta 6 fotos. Las modalidades Especial y Personalizada son una previsión sin cobro activo; su detalle está en su propia página.</p>
            <div className="mt-5 flex flex-wrap items-center gap-4"><Link to="/felicitaciones/precios" className="rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper transition hover:bg-clay">Ver precios de Especiales</Link><Link to="/felicitaciones" className="text-sm font-semibold underline decoration-clay/40 underline-offset-4 hover:text-clay">Crear gratis</Link></div>
          </section>

          <section id="vuelveqr-planes" className="scroll-mt-24 rounded-2xl border border-moss/25 bg-moss/10 p-6 sm:p-8">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-moss">VuelveQR</p>
            <h2 className="mt-2 font-display text-2xl leading-tight tracking-[-0.03em]">Gratis ahora. Plus 9 €/año previsto.</h2>
            <p className="mt-3 text-sm leading-6 text-ink/65">En VuelveQR no se cobra por escanear, por recibir un aviso ni por recuperar un objeto. La modalidad gratuita seguirá siendo útil; Plus añadirá capacidad y gestión. Los planes están detallados en su propia página.</p>
            <div className="mt-5 flex flex-wrap items-center gap-4"><Link to="/vuelveqr#plus" className="rounded-xl border border-ink/20 px-5 py-3 text-sm font-bold hover:border-clay hover:text-clay">Ver planes de VuelveQR</Link><Link to="/vuelveqr" className="text-sm font-semibold underline decoration-clay/40 underline-offset-4 hover:text-clay">Probar VuelveQR</Link></div>
          </section>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-ink/10 bg-paper/60 p-5 text-xs leading-6 text-ink/65 sm:p-6"><h2 className="font-display text-2xl text-ink">Privacidad</h2><p className="mt-2">La tarjeta pública es pública por diseño: quien tenga el enlace o el QR puede ver los datos que hayas decidido publicar. Lleva <code>noindex</code> para no aparecer en buscadores salvo que actives la indexación. La edición va por un enlace privado con token.</p></div>
          <div className="rounded-2xl border border-ink/10 bg-paper/60 p-5 text-xs leading-6 text-ink/65 sm:p-6"><h2 className="font-display text-2xl text-ink">Qué se mide</h2><p className="mt-2">Visitas, escaneos QR y clics de contacto, siempre agregados. No se usan cookies publicitarias ni se identifica a quien abre la tarjeta. Las cifras sirven para saber si el enlace se usa, no para crear perfiles.</p></div>
        </div>

        <div className="mt-4 rounded-2xl border border-ink/10 bg-paper/60 p-5 text-xs leading-6 text-ink/65 sm:p-6">
          <p><strong className="text-ink">Honestidad y caveats:</strong> no hay pago automático ni suscripciones activas. La licencia comercial está en tramitación (previsión mediados de enero de 2027); hasta entonces los precios son previstos y no contractuales. No hay un dominio dedicado para Tarjeta Viva: usamos el subdominio de Prueba Pública, que sí es propio. Tampoco hay cuentas de equipo ni CRM en esta versión.</p>
        </div>
      </section>
    </Layout>
  );
}
