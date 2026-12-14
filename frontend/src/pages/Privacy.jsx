import Layout from '../components/Layout';
import { formatBuildDate } from '../lib/build';

export default function Privacy() {
  return (
    <Layout>
      <article className="mx-auto max-w-3xl px-5 py-12 sm:px-8 lg:py-20">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-clay">Legal</p>
        <h1 className="font-display text-4xl leading-tight tracking-[-0.03em] sm:text-5xl">Privacidad.</h1>
        <div className="mt-8 space-y-7 text-sm leading-7 text-ink/70">
          <section><h2 className="font-display text-xl text-ink">Quién trata los datos</h2><p className="mt-2">Tarjeta Viva es un producto comercializado por MJ Martinez. Desarrollo tecnológico: soluciones propias. Contacto: <a className="underline decoration-clay/40 underline-offset-4" href="mailto:info@pruebapublica.com">info@pruebapublica.com</a>.</p></section>
          <section><h2 className="font-display text-xl text-ink">Qué datos se recogen</h2><p className="mt-2">Nombre, empresa, cargo, teléfono, email, web y redes que introduces voluntariamente. La tarjeta es pública por diseño: todo lo que incluyas podrá verlo cualquiera que tenga el enlace o el QR. No crees una tarjeta con datos que no quieras publicar.</p></section>
          <section><h2 className="font-display text-xl text-ink">Para qué se usan</h2><p className="mt-2">Para crear y mostrar la tarjeta, generar su QR y mostrar al creador el número agregado de visitas. No se usan para publicidad ni se venden. La base jurídica es el consentimiento al crear la tarjeta y la ejecución del servicio solicitado.</p></section>
          <section><h2 className="font-display text-xl text-ink">Conservación y acceso</h2><p className="mt-2">La tarjeta permanece mientras no se solicite su retirada. Las visitas se cuentan de forma agregada; no se usan cookies de analítica. El alojamiento técnico está en Hetzner (UE) y la entrega web puede pasar por Cloudflare. Para solicitar la retirada o corregir datos, escribe al contacto indicando la URL de la tarjeta.</p></section>
          <section><h2 className="font-display text-xl text-ink">Lista de espera de VuelveQR Plus</h2><p className="mt-2">Si te apuntas a la lista de espera, guardo tu email, el formato que te interesa, la fecha y la versión del consentimiento. No se usa para otra cosa ni se comparte. Puedes pedir la baja escribiendo a info@pruebapublica.com.</p></section>
          <section><h2 className="font-display text-xl text-ink">Tarjetas Especiales</h2><p className="mt-2">Si publicas una felicitación, guardo el título, el mensaje, la imagen reencodeada, los enlaces y el vídeo opcional para mostrarlos en la página pública. La imagen se reencodea y se eliminan metadatos. El enlace de gestión permite retirarla; al retirarla, la página y el QR dejan de funcionar. El email de recuperación es opcional: no se publica y solo se usa para enviar los enlaces de gestión si se pierden. No hay cuentas ni cookies de analítica. La dirección es permanente mientras la felicitación permanezca publicada, sin garantía técnica de conservación indefinida.</p></section>
          <section><h2 className="font-display text-xl text-ink">VuelveQR</h2><p className="mt-2">VuelveQR guarda la etiqueta del objeto, el tipo, tu email de propietario y los avisos que envían quienes encuentran el objeto. La página pública muestra el nombre del objeto y el formulario de aviso, nunca tu email ni tu teléfono. Los avisos se envían por email y se conservan para que puedas consultarlos en tu enlace de gestión; puedes eliminarlos junto con el identificador. El hallador puede adjuntar una foto opcional: se guarda con el aviso, se envía al propietario y solo es visible desde su gestión; no se publica. No hay GPS ni seguimiento de ubicación. El contacto del hallador es voluntario y solo lo ves tú.</p></section>
          <section><h2 className="font-display text-xl text-ink">Prevención de abuso</h2><p className="mt-2">Para limitar creación masiva, spam y correos abusivos se guardan contadores diarios por tipo de uso y claves hash de email; no se publican ni se usan para perfilado. Las solicitudes de recuperación y activación se limitan por email y los correos tienen un cupo diario. Estos datos se conservan solo para seguridad y se eliminan o anonimizan cuando dejan de ser necesarios.</p></section>
          <section><h2 className="font-display text-xl text-ink">Tus derechos</h2><p className="mt-2">Puedes solicitar acceso, rectificación, supresión, oposición o portabilidad escribiendo al contacto. También puedes reclamar ante la Agencia Española de Protección de Datos.</p></section>
          <p className="text-xs text-ink/45">Última actualización: {formatBuildDate()}. Este texto describe el funcionamiento real del servicio; no sustituye una revisión jurídica específica.</p>
        </div>
      </article>
    </Layout>
  );
}
