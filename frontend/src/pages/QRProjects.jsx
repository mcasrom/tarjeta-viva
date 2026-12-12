import { Link } from 'react-router-dom';
import Layout from '../components/Layout';

const uses = [
  ['Portfolio', 'Un enlace estable para tus trabajos, servicios y contacto.'],
  ['Evento o feria', 'El QR del programa, la ubicación y las novedades.'],
  ['Producto', 'Instrucciones, garantía, vídeo o enlace de compra.'],
  ['Proyecto personal', 'Una página mínima para una idea, una causa o una creación.'],
  ['Asociación', 'Información, contacto y enlaces para socios o visitantes.'],
  ['Proyecto académico', 'Presenta el trabajo sin montar una web completa.'],
];

export default function QRProjects() {
  return (
    <Layout>
      <section className="mx-auto max-w-5xl px-5 py-14 sm:px-8 lg:py-20">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-clay-dark">Tarjeta Viva · QR para proyectos</p>
        <h1 className="max-w-3xl font-display text-5xl leading-[0.98] tracking-[-0.04em] sm:text-6xl">Un QR para tu proyecto. No hace falta ser una empresa.</h1>
        <p className="mt-5 max-w-2xl text-[15px] leading-7 text-ink/70">Crea una página mínima con un nombre, una descripción y tus enlaces. Descarga el QR y úsalo en un portfolio, un evento, un producto o cualquier proyecto personal. La página se puede editar; el QR no cambia.</p>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link to="/" className="rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper transition hover:bg-clay">Crear QR de proyecto</Link>
          <Link to="/ejemplo" className="text-sm font-semibold underline decoration-clay/40 underline-offset-4 hover:text-clay">Ver un ejemplo</Link>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {uses.map(([title, text]) => (
            <article key={title} className="rounded-2xl border border-ink/10 bg-white/55 p-5">
              <h2 className="font-display text-2xl leading-tight tracking-[-0.03em]">{title}</h2>
              <p className="mt-2 text-xs leading-5 text-ink/65">{text}</p>
            </article>
          ))}
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <article className="rounded-2xl bg-ink p-6 text-paper sm:p-8">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-clay-dark">Qué incluye</p>
            <ul className="mt-5 space-y-3 text-sm text-paper/80">
              <li>Página pública mínima con tu proyecto y enlaces.</li>
              <li>URL estable y QR PNG/SVG.</li>
              <li>Edición privada sin cambiar el QR.</li>
              <li>Estadísticas agregadas de visitas y escaneos.</li>
              <li>Sin cuenta obligatoria y sin instalaciones.</li>
            </ul>
            <Link to="/" className="mt-7 inline-block rounded-xl bg-paper px-5 py-3 text-sm font-bold text-ink transition hover:bg-clay hover:text-paper">Empezar gratis</Link>
          </article>
          <article className="rounded-2xl border border-ink/10 bg-white/55 p-6 sm:p-8">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-clay-dark">Qué no es</p>
            <ul className="mt-5 space-y-3 text-sm text-ink/70">
              <li>No es un acortador de URL: el QR lleva a tu página de Tarjeta Viva.</li>
              <li>No es una web corporativa ni un CMS.</li>
              <li>No necesitas un negocio ni un dominio propio.</li>
              <li>No se venden datos ni se perfilan visitantes.</li>
              <li>La tarjeta gratuita se mantiene; el QR no cambia.</li>
            </ul>
            <p className="mt-6 text-xs leading-5 text-ink/55">Si más adelante quieres una ficha comercial completa, puedes pasar a Negocio Visible.</p>
          </article>
        </div>
        <div className="mt-10 rounded-2xl border border-clay/25 bg-amber-50/60 p-5 text-sm leading-6 text-ink/70 sm:p-6">
          <p><strong className="text-ink">Para negocios.</strong> Si lo que necesitas es una ficha con horarios, servicios y contacto comercial, usa <a className="font-semibold underline underline-offset-4" href="https://negocio.pruebapublica.com/?utm_source=tarjeta-viva&amp;utm_medium=qr-proyectos&amp;utm_campaign=negocio-visible">Negocio Visible</a>. El QR y la ficha pueden complementarse sin duplicar trabajo.</p>
        </div>
      </section>
    </Layout>
  );
}
