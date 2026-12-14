import Layout from '../components/Layout';
import { formatBuildDate } from '../lib/build';

export default function Terms() {
  return (
    <Layout>
      <article className="mx-auto max-w-3xl px-5 py-12 sm:px-8 lg:py-20">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-clay">Legal</p>
        <h1 className="font-display text-4xl leading-tight tracking-[-0.03em] sm:text-5xl">Términos de uso.</h1>
        <div className="mt-8 space-y-7 text-sm leading-7 text-ink/70">
          <section><h2 className="font-display text-xl text-ink">Titular y desarrollo</h2><p className="mt-2">Tarjeta Viva es comercializada por MJ Martinez. El desarrollo tecnológico, la infraestructura y el mantenimiento corresponden a soluciones propias.</p></section>
          <section><h2 className="font-display text-xl text-ink">Qué es Tarjeta Viva</h2><p className="mt-2">Una herramienta para crear una tarjeta digital pública con un enlace y un QR. No es una red social, no es un servicio de identidad y no verifica la exactitud de los datos que introduce el usuario.</p></section>
          <section><h2 className="font-display text-xl text-ink">Responsabilidad del usuario</h2><p className="mt-2">Debes introducir únicamente datos propios o para los que tengas autorización. No se permite usar la tarjeta para suplantar identidades, acosar, publicar datos de terceros sin base legal o realizar actividades ilícitas. La tarjeta es pública: revisa qué datos incluyes antes de crearla.</p></section>
          <section><h2 className="font-display text-xl text-ink">Disponibilidad</h2><p className="mt-2">El servicio se ofrece tal cual, sin garantía de disponibilidad permanente. Puede cambiar, suspenderse o retirarse una tarjeta por mantenimiento, abuso o requerimiento legal.</p></section>
          <section><h2 className="font-display text-xl text-ink">Contenido y licencia</h2><p className="mt-2">El código de la herramienta es AGPL-3.0. Los datos y textos que introduces siguen siendo tuyos; al publicarlos autorizas su visualización en la tarjeta pública. No se adquiere ningún derecho sobre la marca o el diseño de Tarjeta Viva.</p></section>
          <section id="tarjetas-especiales"><h2 className="font-display text-xl text-ink">Tarjetas Especiales</h2><p className="mt-2">Las felicitaciones son páginas públicas creadas por el usuario. Debe tener derecho a usar los textos, imágenes y enlaces que publique. La imagen se reencodea y no se admiten archivos ejecutables ni SVG. El enlace de gestión permite retirar la felicitación; al retirarla, la página y el QR dejan de funcionar. La dirección permanece estable mientras esté publicada, sin garantía de conservación indefinida. El email de recuperación es opcional y solo se usa para reenviar los enlaces de gestión. No se permite publicar contenido ilícito, suplantar identidades o usar imágenes de terceros sin autorización.</p></section>
          <section id="eventos"><h2 className="font-display text-xl text-ink">Eventos y QR</h2><p className="mt-2">La función de eventos crea una página informativa con fecha de caducidad. El QR no es una entrada, no verifica la identidad del asistente y no constituye un control de acceso. Un QR impreso o compartido puede seguir abriéndose hasta que el evento se archive o se elimine. El organizador es responsable del contenido, de su uso y de los datos que publique. Para control de asistencia o cobro de entradas hace falta un sistema adicional.</p></section>
          <section><h2 className="font-display text-xl text-ink">VuelveQR Plus</h2><p className="mt-2">Plus está en preparación y todavía no se cobra. La lista de espera no contrata nada ni garantiza precio o disponibilidad. Cuando se active, las condiciones y el precio se mostrarán antes de cualquier pago.</p></section>
          <section><h2 className="font-display text-xl text-ink">VuelveQR</h2><p className="mt-2">VuelveQR es un sistema de identificación y aviso, no un GPS ni un localizador. El propietario debe activar el identificador por email y usarlo solo en objetos propios o autorizados. Quien encuentra un objeto puede enviar un aviso; el servicio no garantiza la recuperación ni la identidad de quien avisa. No se permite usar VuelveQR para acosar, suplantar, vigilar a terceros o enviar mensajes abusivos. Los identificadores pueden editarse, desactivarse, reactivarse o eliminarse. También pueden renovarse: al renovar el QR, todas las etiquetas impresas anteriormente dejan de funcionar y es necesario imprimir las nuevas; los avisos recibidos se conservan. La recuperación de la gestión se solicita por email y rota los enlaces de acceso. No compartas esos enlaces.</p></section>
          <section><h2 className="font-display text-xl text-ink">Contacto</h2><p className="mt-2">Para incidencias, retirada de tarjetas o cuestiones legales: <a className="underline decoration-clay/40 underline-offset-4" href="mailto:info@pruebapublica.com">info@pruebapublica.com</a>.</p></section>
          <p className="text-xs text-ink/45">Última actualización: {formatBuildDate()}.</p>
        </div>
      </article>
    </Layout>
  );
}
