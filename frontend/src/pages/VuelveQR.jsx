import { useState } from 'react';
import { Link } from 'react-router-dom';
import { createVuelveQR, joinVuelveQRPlus } from '../lib/api';
import Layout from '../components/Layout';

const kinds = ['Maleta', 'Mochila', 'Bolso', 'Cartera', 'Llaves', 'Equipo', 'Material deportivo', 'Material escolar', 'Equipamiento profesional', 'Material de asociaciones', 'Otro'];

const benefits = [
  'App opcional',
  'Sin publicar tus datos personales',
  'Etiquetas y pulseras A4 listas para imprimir',
  'Avisos privados por correo electrónico',
];

const steps = [
  { number: '01', title: 'Identifica', text: 'Crea el identificador, ponle nombre y asócialo a tu correo.' },
  { number: '02', title: 'Imprime y coloca', text: 'Activa el enlace, abre el imprimible y elige formato: etiqueta de equipaje, pulsera para el asa, sticker, tarjeta interior o Pack Navidad. Imprime en A4 al 100 %, recorta por la línea discontinua y colócalo en el objeto. También puedes guardarlo como PDF.' },
  { number: '03', title: 'Recibe avisos', text: 'Recibirás un email con el mensaje y una copia en tu gestión. Si deja un contacto, podrás responderle.' },
];

const faqs = [
  ['¿Es un localizador GPS?', 'No. VuelveQR no tiene GPS ni transmite la ubicación del objeto. Sirve para que quien lo encuentre pueda avisarte.'],
  ['¿Qué ve quien encuentra el objeto?', 'Solo el nombre del objeto, su tipo y un formulario para enviarte un aviso. No ve tu email ni tu teléfono.'],
  ['¿Qué recibo cuando alguien lo encuentra?', 'Un correo con el mensaje y, si la persona quiere, un nombre o un medio de contacto. El aviso también queda en tu enlace de gestión. Puedes responder usando el contacto que haya dejado la persona.'],
  ['¿Puedo imprimir varias etiquetas o pulseras?', 'Sí. Cada formato imprime varias unidades con el mismo QR: etiqueta de equipaje (6), pulsera de equipaje (7 tiras con 2 QR cada una), sticker (12), tarjeta interior (4) y Pack Navidad (6).'],
  ['¿Cómo controlo el identificador?', 'Desde el enlace privado de gestión puedes editar el nombre y la nota, desactivarlo, reactivarlo o eliminarlo. Si lo desactivas, el QR deja de mostrar la página pública.'],
  ['¿Puedo anular una etiqueta concreta?', 'No por separado: todas las etiquetas de un VuelveQR comparten el mismo QR. Para invalidarlas todas, renueva el QR y reimprime las nuevas.'],
  ['¿Qué pasa si renuevo el QR?', 'El QR anterior deja de funcionar en todas las etiquetas impresas. Los avisos recibidos se conservan, pero hay que imprimir etiquetas nuevas.'],
  ['¿Cómo recupero la gestión?', 'En /vuelveqr/recuperar puedes pedir por email enlaces nuevos. Los enlaces de gestión anteriores dejan de funcionar.'],
  ['¿Qué datos no debo poner en el nombre del objeto?', 'No incluyas teléfono, email, dirección ni datos de terceros. El nombre y el tipo son públicos; la nota privada no se publica.'],
  ['¿Cómo compruebo que el QR es de VuelveQR?', 'Debe abrir tarjetas.pruebapublica.com/v/… y mostrar el objeto. Si abre otra web o pide datos, no lo uses.'],
  ['¿Puede el hallador enviar una foto?', 'Sí, es opcional. La foto se guarda con el aviso, se envía al propietario y solo se ve desde su gestión. No se publica y no demuestra por sí sola la propiedad del objeto.'],
  ['¿VuelveQR es otra Tarjeta Viva?', 'No. Comparte el acceso y la gestión por email, pero es un identificador independiente con su propio QR, etiquetas y página pública.'],
  ['¿Cómo imprimo la etiqueta?', 'Crea y activa el identificador, abre la página de impresión y elige formato (etiqueta de equipaje, pulsera de equipaje, sticker, tarjeta interior o Pack Navidad). Pulsa Imprimir / Guardar PDF, imprime en A4 al 100 % sin «ajustar a página» (mejor en papel adhesivo), recorta por la línea discontinua y colócala en el objeto. Para uso exterior, plastifica o usa una funda y comprueba que el QR se lee.'],
  ['¿Cómo imprimo y coloco la pulsera de equipaje?', 'Elige el formato Pulsera de equipaje, imprime en A4 al 100 % y recorta las 7 tiras por la línea discontinua. Pasa la tira por el asa y une las dos mitades por el reverso con cinta de doble cara, sin pegar sobre el asa y sin dejar colas sueltas. Para probar, usa papel adhesivo y cúbrela con forro transparente; el papel normal no aguanta bien lluvia, roce ni cinta de equipaje. Para algo más duradero, prueba poliéster, polipropileno imprimible o Tyvek compatible con tu impresora, comprobando antes que el QR se lee. Si plastificas, evita que el brillo tape el código. No incluyas nombre, teléfono ni dirección y lleva otro QR dentro de la maleta. La pulsera es un imprimible: no incluye material ni pulsera física; no es un localizador GPS ni garantiza la recuperación.'],
  ['¿Qué diferencia hay entre Gratis y Plus?', 'Gratis incluye crear y activar identificadores, avisos privados, gestión y los imprimibles (etiqueta de equipaje, pulsera de equipaje, sticker, tarjeta interior y Pack Navidad). Plus (9 €/año previsto, todavía no contratable) añadirá más identificadores activos por cuenta, PDF directo con formatos personalizados y estadísticas agregadas cuando estén disponibles; estas funciones están en preparación. No hay cobro activo; te avisaré antes de abrirlo.'],
];

export default function VuelveQR() {
  const [form, setForm] = useState({ label: '', kind: 'Maleta', owner_name: '', owner_email: '', note: '', consent: false });
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [plus, setPlus] = useState({ email: '', interest: 'plus', consent: false });
  const [plusStatus, setPlusStatus] = useState('');
  const [plusError, setPlusError] = useState('');
  const [plusLoading, setPlusLoading] = useState(false);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function joinPlus(event) {
    event.preventDefault();
    setPlusError(''); setPlusStatus('');
    if (!plus.consent) { setPlusError('Confirma que aceptas que te avise.'); return; }
    setPlusLoading(true);
    try {
      await joinVuelveQRPlus({ email: plus.email, interest: plus.interest });
      setPlusStatus('Te avisaré cuando abra Plus. No se ha activado ningún cobro.');
      setPlus((current) => ({ ...current, email: '', consent: false }));
    } catch (err) { setPlusError(err.message); }
    finally { setPlusLoading(false); }
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!form.consent) { setError('Confirma que aceptas las condiciones y la privacidad.'); return; }
    setLoading(true);
    try {
      const payload = await createVuelveQR({ ...form, consent: undefined });
      setSent(payload.data?.id || true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Layout>
      <section className="mx-auto max-w-6xl px-5 pb-16 pt-12 sm:px-8 lg:pt-16">
        <div className="max-w-3xl">
          <div className="mb-7 flex flex-wrap items-start justify-between gap-4"><img src="/vuelveqr-logo.png" alt="VuelveQR" width="900" height="450" className="w-60 sm:w-72" /><Link to="/en/vuelveqr" className="rounded-full border border-ink/15 bg-white/55 px-3 py-1.5 text-[10px] font-bold text-ink/60 hover:border-clay">English</Link></div>
          <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-clay">Dentro de Tarjeta Viva</p>
          <h1 className="font-display text-5xl leading-[0.98] tracking-[-0.04em]">Si alguien encuentra tus cosas, puede avisarte.</h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-ink/65">Identifica maletas, mochilas, llaves, material deportivo, escolar o de asociaciones con un QR único. Quien encuentre tus pertenencias podrá enviarte un aviso sin conocer tu teléfono ni tu correo electrónico.</p>
          <ul className="mt-5 grid gap-2 text-xs text-ink/70 sm:grid-cols-2">
            {benefits.map((benefit) => <li key={benefit} className="flex items-start gap-2"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-clay" />{benefit}</li>)}
          </ul>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            <a href="#crear" className="rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper transition hover:bg-clay">Rellenar el formulario</a>
            <a href="#como-funciona" className="text-sm font-semibold underline decoration-clay/40 underline-offset-4 hover:text-clay">Ver cómo funciona</a>
          </div>
          <p className="mt-3 text-xs font-semibold text-ink/55">Gratis ahora · Plus 9 €/año previsto · sin cobro activo (licencia en tramitación, previsión mediados de enero de 2027)</p>
        </div>

        <div id="crear" className="mt-12 grid scroll-mt-24 gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
          <figure className="hidden max-w-[420px] lg:block">
            <picture>
              <source type="image/avif" srcSet="/vuelveqr-tag-es-480.avif 480w, /vuelveqr-tag-es-720.avif 720w" sizes="(min-width: 1024px) 420px, 0px" />
              <source type="image/webp" srcSet="/vuelveqr-tag-es-480.webp 480w, /vuelveqr-tag-es-720.webp 720w" sizes="(min-width: 1024px) 420px, 0px" />
              <img src="/vuelveqr-tag-es-480.jpg" srcSet="/vuelveqr-tag-es-480.jpg 480w, /vuelveqr-tag-es-720.jpg 720w" sizes="(min-width: 1024px) 420px, 0px" alt="Etiqueta ilustrativa de VuelveQR para equipaje, con un QR de ejemplo" width="480" height="640" loading="lazy" decoding="async" className="w-full rounded-2xl border border-ink/10 shadow-[0_18px_45px_rgba(16,42,47,.12)]" />
            </picture>
            <figcaption className="mt-3 text-[10px] leading-4 text-ink/45">Ilustración de una etiqueta VuelveQR.</figcaption>
          </figure>
          <div className="max-w-xl">
          {sent ? (
            <div className="rounded-2xl border border-moss/30 bg-moss/10 p-5 text-sm leading-7 text-ink/70">
              <p className="font-semibold text-ink">Identificador creado.</p>
              <p>Te he enviado un enlace para activarlo al email indicado. Hasta que lo actives, el QR no estará operativo.</p>
              <p className="mt-2">Si no llega en unos minutos, revisa spam o vuelve a crear el identificador.</p>
              <Link to="/" className="mt-4 inline-block text-xs font-semibold underline underline-offset-4">Volver a Tarjeta Viva</Link>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4 rounded-2xl bg-white/55 p-5 ring-1 ring-ink/10 sm:p-6">
              <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="vq-label">Qué quieres identificar *</label><input id="vq-label" required minLength={2} maxLength={120} value={form.label} onChange={(e) => update('label', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="Maleta negra de cabina" /><p className="mt-1 text-[10px] leading-4 text-clay-dark">No incluyas teléfono, email ni dirección: el nombre es público.</p></div>
              <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="vq-kind">Tipo</label><select id="vq-kind" value={form.kind} onChange={(e) => update('kind', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay">{kinds.map((kind) => <option key={kind} value={kind}>{kind}</option>)}</select></div>
              <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="vq-name">Tu nombre (opcional)</label><input id="vq-name" maxLength={120} value={form.owner_name} onChange={(e) => update('owner_name', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="No se publica" /></div>
              <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="vq-note">Nota privada (opcional)</label><input id="vq-note" maxLength={160} value={form.note} onChange={(e) => update('note', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="Ej. Maleta Australia · viaje de diciembre" /><p className="mt-1 text-[10px] leading-4 text-ink/50">Solo la ves tú en la gestión. No se publica.</p></div>
              <div><label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-ink/60" htmlFor="vq-email">Email para recibir avisos *</label><input id="vq-email" type="email" required maxLength={160} value={form.owner_email} onChange={(e) => update('owner_email', e.target.value)} className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-clay" placeholder="tu@email.com" /></div>
              <label className="flex items-start gap-3 rounded-xl border border-ink/10 bg-paper/60 p-4 text-xs leading-5 text-ink/65"><input type="checkbox" checked={form.consent} onChange={(e) => update('consent', e.target.checked)} className="mt-0.5 accent-[#c96f4a]" /><span>Acepto que se guarde este identificador y que los avisos se envíen a mi email. No se publica mi dirección. <Link className="underline underline-offset-4" to="/privacidad">Privacidad</Link>.</span></label>
              {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}
              <button disabled={loading} className="w-full rounded-xl bg-ink px-5 py-4 text-sm font-bold text-paper transition hover:bg-clay disabled:opacity-60">{loading ? 'Creando…' : 'Crear mi VuelveQR'}</button>
              <p className="text-center text-[10px] leading-4 text-ink/60">El QR no contiene tu email ni tu teléfono. No hay GPS ni seguimiento.</p>
              <p className="text-center text-[10px] leading-4 text-ink/55">Cuando alguien envíe un aviso, recibirás un email y una copia en tu gestión. Si deja un contacto, podrás responderle.</p>
            </form>
          )}
          </div>
        </div>

        <p className="mt-6 text-xs leading-5 text-ink/45">¿Ya tienes un VuelveQR y perdiste el enlace? <Link className="underline underline-offset-4" to="/vuelveqr/recuperar">Recuperar la gestión por email</Link>. Los enlaces nuevos invalidan los anteriores.</p>

        <section id="como-funciona" className="mt-16 scroll-mt-24 border-t border-ink/10 pt-10">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-clay">Cómo funciona</p>
          <h2 className="mt-2 font-display text-3xl leading-none tracking-[-0.03em] sm:text-4xl">Tres pasos. Sin app obligatoria.</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {steps.map((step) => (
              <article key={step.number} className="rounded-2xl border border-ink/10 bg-white/45 p-5">
                <span className="text-[10px] font-bold tracking-[0.16em] text-clay">{step.number}</span>
                <h3 className="mt-3 font-display text-2xl leading-none">{step.title}</h3>
                <p className="mt-2 text-xs leading-6 text-ink/65">{step.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="lo-que-ve" className="mt-16 grid scroll-mt-24 items-center gap-8 border-t border-ink/10 pt-10 lg:grid-cols-[1fr_320px]">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-clay">La otra cara</p>
            <h2 className="mt-2 font-display text-3xl leading-none tracking-[-0.03em] sm:text-4xl">Qué ve quien lo encuentra.</h2>
            <p className="mt-4 max-w-xl text-sm leading-7 text-ink/65">La persona que encuentra el objeto solo necesita escanear el QR. No ve tu identidad, tu email ni tu teléfono. Puede enviarte un aviso privado y, si quiere, dejar un medio de contacto.</p>
            <p className="mt-4 max-w-xl text-xs leading-6 text-ink/55">La simulación muestra el aspecto del aviso. No es un localizador ni un sistema de seguimiento.</p>
          </div>
          <div className="mx-auto w-full max-w-[280px] rounded-[2rem] bg-ink p-2 shadow-[0_20px_50px_rgba(16,42,47,.18)]">
            <div className="rounded-[1.55rem] bg-paper p-5">
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-clay">Objeto encontrado</p>
              <h3 className="mt-4 font-display text-2xl leading-none tracking-[-0.02em]">¿Has encontrado este objeto?</h3>
              <p className="mt-3 text-xs leading-6 text-ink/65">Este objeto tiene propietario. Puedes enviarle un aviso privado sin ver sus datos personales.</p>
              <div className="mt-4 rounded-xl bg-ink px-3 py-3 text-center text-xs font-bold text-paper">Avisar al propietario</div>
              <p className="mt-3 text-center text-[9px] leading-4 text-ink/45">No necesitas registrarte.</p>
            </div>
          </div>
        </section>

        <section id="privacidad" className="mt-16 scroll-mt-24 rounded-2xl border border-moss/25 bg-moss/10 p-5 sm:p-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-moss">Privacidad</p>
          <h2 className="mt-2 font-display text-2xl leading-none">Tu privacidad importa.</h2>
          <div className="mt-4 grid gap-3 text-xs leading-6 text-ink/65 sm:grid-cols-3">
            <p><strong className="text-ink">No hay GPS.</strong> El QR no transmite la ubicación del objeto.</p>
            <p><strong className="text-ink">Tu email no se publica.</strong> Solo lo usas para recibir los avisos.</p>
            <p><strong className="text-ink">Tú decides.</strong> Puedes desactivar o eliminar el identificador cuando quieras.</p>
          </div>
        </section>

        <section id="plus" className="mt-16 scroll-mt-24 border-t border-ink/10 pt-10">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-clay">Planes · generosidad primero</p>
          <h2 className="mt-2 font-display text-3xl leading-none tracking-[-0.03em] sm:text-4xl">Gratis ahora. Plus, previsto.</h2>
          <p className="mt-3 max-w-3xl text-xs leading-6 text-ink/65">Mientras la licencia comercial está en tramitación (previsión: mediados de enero de 2027), crear y activar identificadores, recibir avisos, escanear y descargar etiquetas es gratis y sin cupo comercial activo. <strong className="text-ink">No se cobra por escanear, por recibir un aviso ni por recuperar un objeto.</strong> No hay cobro automático ni botón de pago.</p>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <article className="rounded-2xl border border-moss/25 bg-moss/10 p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-moss">Gratis</p>
              <p className="mt-3 font-display text-2xl leading-none">Lo esencial, sin trampas.</p>
              <ul className="mt-4 space-y-2 text-xs leading-5 text-ink/65">
                <li>Crear y activar identificadores.</li>
                <li>Avisos privados ilimitados, gestión, renovación y recuperación.</li>
                <li>Imprimibles: etiqueta de equipaje, pulsera de equipaje, sticker, tarjeta interior y Pack Navidad.</li>
                <li>Sin cobro por escaneo, aviso ni recuperación.</li>
                <li>La modalidad gratuita seguirá siendo útil; los QR impresos actuales tendrán transición y aviso antes de cualquier cambio.</li>
              </ul>
            </article>
            <article className="rounded-2xl border border-clay/30 bg-amber-50/60 p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-clay-dark">Plus · 9 €/año previsto</p>
              <p className="mt-3 font-display text-2xl leading-none">Más capacidad y gestión.</p>
              <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.12em] text-clay-dark">Precio previsto · sin cobro activo · no contractual</p>
              <ul className="mt-4 space-y-2 text-xs leading-5 text-ink/65">
                <li>Más identificadores activos por cuenta (previsión: hasta 10).</li>
                <li>Etiquetas personalizadas y PDF directo cuando estén disponibles.</li>
                <li>Estadísticas agregadas cuando estén disponibles (en preparación).</li>
                <li>El plan gratuito seguirá cubriendo el uso personal.</li>
              </ul>
            </article>
            <article className="rounded-2xl border border-ink/10 bg-white/55 p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink/55">Más adelante · Familiar/Grupos y packs</p>
              <p className="mt-3 font-display text-2xl leading-none">Sin anunciar precios cerrados.</p>
              <ul className="mt-4 space-y-2 text-xs leading-5 text-ink/65">
                <li>Familiar/Grupos (previsión 14,90 €/año hasta 25 objetos) y packs de activaciones o etiquetas solo se anunciarán cuando estén desarrollados y con condiciones cerradas.</li>
                <li>No se venderán packs que canibalicen Plus ni alojamiento perpetuo por un pago único.</li>
                <li>La licencia comercial y las condiciones finales se publicarán antes de abrir pagos.</li>
              </ul>
            </article>
          </div>
          <div className="mt-6 rounded-2xl border border-clay/25 bg-white/55 p-5 sm:p-6">
            <p className="text-sm font-semibold text-ink">Avísame cuando abra Plus</p>
            <p className="mt-1 text-xs leading-5 text-ink/55">Todavía no hay cobros. Déjame tu email y el formato que te interesa; te aviso cuando esté listo.</p>
            {plusStatus ? <p className="mt-4 rounded-lg bg-moss/10 px-3 py-2 text-xs text-ink/70">{plusStatus}</p> : (
              <form onSubmit={joinPlus} className="mt-4 grid gap-3 sm:grid-cols-[1.3fr_.8fr_auto] sm:items-end">
                <div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/50" htmlFor="plus-email">Email</label><input id="plus-email" type="email" required maxLength={160} value={plus.email} onChange={(e) => setPlus((current) => ({ ...current, email: e.target.value }))} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay" placeholder="tu@email.com" /></div>
                <div><label className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-ink/50" htmlFor="plus-interest">Me interesa</label><select id="plus-interest" value={plus.interest} onChange={(e) => setPlus((current) => ({ ...current, interest: e.target.value }))} className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs outline-none focus:border-clay"><option value="plus">Plus digital</option><option value="pack">Pack o Familiar (más adelante)</option><option value="both">Ambos</option></select></div>
                <button disabled={plusLoading} className="rounded-lg bg-ink px-4 py-2.5 text-xs font-bold text-paper hover:bg-clay disabled:opacity-60">{plusLoading ? 'Enviando…' : 'Avísame'}</button>
                <label className="flex items-start gap-2 text-[10px] leading-4 text-ink/55 sm:col-span-3"><input type="checkbox" checked={plus.consent} onChange={(e) => setPlus((current) => ({ ...current, consent: e.target.checked }))} className="mt-0.5 accent-[#c96f4a]" /><span>Acepto que me avises sobre Plus y futuros packs o planes. <Link className="underline underline-offset-4" to="/privacidad">Privacidad</Link>.</span></label>
                {plusError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800 sm:col-span-3">{plusError}</p>}
              </form>
            )}
          </div>
        </section>

        <section id="preguntas" className="mt-16 scroll-mt-24 border-t border-ink/10 pt-10">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-clay">Preguntas frecuentes</p>
          <h2 className="mt-2 font-display text-3xl leading-none tracking-[-0.03em] sm:text-4xl">Lo que conviene saber.</h2>
          <div className="mt-6 max-w-3xl divide-y divide-ink/10 border-y border-ink/10">
            {faqs.map(([question, answer]) => (
              <details key={question} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  {question}
                  <span className="text-clay transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-2xl text-xs leading-6 text-ink/65">{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </section>
    </Layout>
  );
}
