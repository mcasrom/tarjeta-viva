import { Link } from 'react-router-dom';
import Layout from '../components/Layout';

export default function SpecialPricing() {
  return (
    <Layout>
      <section className="mx-auto max-w-5xl px-5 py-14 sm:px-8 lg:py-20">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-clay-dark">Tarjeta Viva Especiales · Precios</p>
        <h1 className="max-w-3xl font-display text-5xl leading-[0.98] tracking-[-0.04em] sm:text-6xl">Tarjetas Especiales. Precios previstos, sin cobro todavía.</h1>
        <p className="mt-5 max-w-2xl text-[15px] leading-7 text-ink/70">Crear, publicar y compartir una felicitación o un recuerdo es gratis ahora. Las modalidades de pago son una previsión: no hay cobro activo ni botón de pago.</p>

        <div className="mt-5 max-w-3xl rounded-2xl border border-clay/25 bg-amber-50/60 p-5 text-xs leading-6 text-ink/70">
          <p><strong className="text-ink">Estado real:</strong> no hay cobros activos ni contratación automática. La licencia de uso comercial está en tramitación (previsión: mediados de enero de 2027). Los precios de esta página son una previsión, no una oferta contractual, hasta que se publiquen las condiciones definitivas.</p>
          <p className="mt-2"><strong className="text-ink">Generosidad en lo básico:</strong> crear la tarjeta, verla, compartirla y descargar su QR no se cobra. Tampoco se cobra por visitas ni por descargar la tarjeta. Los planes de pago, cuando existan, añadirán personalización y producción, no restricciones artificiales.</p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          <article className="rounded-2xl border border-moss/25 bg-moss/10 p-6 sm:p-7">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-moss">Básica · Gratis</p>
            <p className="mt-4 font-display text-4xl">0 €</p>
            <p className="mt-2 text-sm leading-6 text-ink/60">Para crear y compartir una tarjeta especial sin coste.</p>
            <ul className="mt-6 space-y-2 text-sm text-ink/75">
              <li>Diseños sencillos con marca Tarjeta Viva</li>
              <li>Mensaje, firma, imagen y álbum de hasta 6 fotos</li>
              <li>QR y página pública sin registro para quien la recibe</li>
              <li>Edición con enlace privado y papelera de 14 días</li>
              <li>Sin cobro por visitas ni por compartir</li>
            </ul>
            <Link to="/felicitaciones" className="mt-7 block rounded-xl bg-ink px-5 py-3 text-center text-sm font-bold text-paper transition hover:bg-clay">Crear tarjeta gratis</Link>
          </article>

          <article className="rounded-2xl border border-clay/35 bg-[#fff8eb] p-6 sm:p-7">
            <div className="flex items-center justify-between gap-3"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-clay-dark">Especial</p><span className="rounded-full border border-clay/30 px-2.5 py-1 text-[9px] uppercase tracking-[0.12em] text-clay-dark">Previsto</span></div>
            <p className="mt-4 font-display text-4xl">1,49 € <span className="font-sans text-xs font-normal text-ink/45">previsto</span></p>
            <p className="mt-2 text-sm leading-6 text-ink/60">Diseños premium y personalización.</p>
            <ul className="mt-6 space-y-2 text-sm text-ink/75">
              <li>Diseños premium cuando estén disponibles</li>
              <li>Personalización de la tarjeta</li>
              <li>Sin cobro activo: precio y alcance son una previsión</li>
            </ul>
            <a href="mailto:info@pruebapublica.com?subject=Tarjeta%20Viva%20Especiales%20Especial" className="mt-7 block rounded-xl border border-ink/20 px-5 py-3 text-center text-sm font-bold hover:border-clay hover:text-clay">Avísame cuando esté</a>
          </article>

          <article className="rounded-2xl border border-ink/15 bg-white/55 p-6 sm:p-7">
            <div className="flex items-center justify-between gap-3"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-clay-dark">Personalizada</p><span className="rounded-full border border-ink/15 px-2.5 py-1 text-[9px] uppercase tracking-[0.12em] text-ink/55">Previsto</span></div>
            <p className="mt-4 font-display text-4xl">3,90 € <span className="font-sans text-xs font-normal text-ink/45">previsto</span></p>
            <p className="mt-2 text-sm leading-6 text-ink/60">Diseño especial, fotografía y composición personalizada.</p>
            <ul className="mt-6 space-y-2 text-sm text-ink/75">
              <li>Diseño especial y composición a medida</li>
              <li>Fotografía y acabados personalizados</li>
              <li>Precio previsto, sin cobro y no contractual</li>
            </ul>
            <a href="mailto:info@pruebapublica.com?subject=Tarjeta%20Viva%20Especiales%20Personalizada" className="mt-7 block rounded-xl border border-ink/20 px-5 py-3 text-center text-sm font-bold hover:border-clay hover:text-clay">Hablar de una personalizada</a>
          </article>
        </div>

        <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs">
          <Link to="/precios" className="font-semibold underline underline-offset-4">Precios de Tarjeta Viva</Link>
          <Link to="/vuelveqr#plus" className="underline underline-offset-4">Planes de VuelveQR</Link>
          <Link to="/felicitaciones" className="underline underline-offset-4">Crear una tarjeta</Link>
          <Link to="/terminos" className="underline underline-offset-4">Términos</Link>
          <Link to="/privacidad" className="underline underline-offset-4">Privacidad</Link>
        </div>
      </section>
    </Layout>
  );
}
