import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getVuelveQRPublic } from '../lib/api';
import Layout from '../components/Layout';

const KIND_EN = { Maleta: 'Suitcase', Mochila: 'Backpack', Bolso: 'Bag', Cartera: 'Wallet', Llaves: 'Keys', Equipo: 'Equipment', 'Material deportivo': 'Sports gear', 'Material escolar': 'School gear', 'Equipamiento profesional': 'Professional equipment', 'Material de asociaciones': 'Association equipment', Otro: 'Other' };

const FORMATS = {
  etiqueta: { label: 'Etiqueta de equipaje', count: 6, note: 'Pensada para colgar en una maleta o guardarla en una funda. Incluye una marca para pasar la cinta.' },
  pulsera: { label: 'Pulsera de equipaje', count: 7, note: 'Tiras de 25 × 270 mm para el asa de la maleta, con dos QR por tira. Pasa la tira por el asa y une las dos mitades por el reverso con cinta de doble cara, sin pegar sobre el asa.' },
  sticker: { label: 'Sticker', count: 12, note: 'Para pegar en una superficie lisa, una carpeta o el interior de una funda.' },
  tarjeta: { label: 'Tarjeta interior', count: 4, note: 'Para llevar dentro de una maleta, mochila o bolso.' },
  navidad: { label: 'Pack Navidad', count: 6, note: 'Diseño navideño para maletas, llaves y mochilas: 2 etiquetas de cada tipo con el mismo QR.' },
};

const NAVIDAD = ['Maleta', 'Maleta', 'Llaves', 'Llaves', 'Mochila', 'Mochila'];

const printStyles = `
@page { size: A4; margin: 9mm; }
.vq-print-grid { display: grid; gap: 7mm; }
.vq-format-etiqueta .vq-print-grid { grid-template-columns: 1fr 1fr; }
.vq-format-pulsera .vq-print-grid { grid-template-columns: repeat(7, 25mm); gap: 2.5mm; align-items: start; }
.vq-format-sticker .vq-print-grid { grid-template-columns: repeat(3, 1fr); gap: 4mm; }
.vq-format-tarjeta .vq-print-grid { grid-template-columns: 1fr 1fr; gap: 6mm; }
.vq-label { position: relative; border: 1px dashed #b7b0a4; border-radius: 3mm; padding: 5mm; display: flex; flex-direction: column; align-items: center; text-align: center; background: #fffdf8; break-inside: avoid; }
.vq-format-etiqueta .vq-label { height: 82mm; }
.vq-format-pulsera .vq-label { width: 25mm; height: 270mm; padding: 2mm 1mm; border-radius: 2mm; }
.vq-format-sticker .vq-label { height: 55mm; padding: 3mm; }
.vq-format-tarjeta .vq-label { height: 112mm; justify-content: center; padding: 6mm; }
.vq-label .vq-top { font: 800 8px Arial, sans-serif; letter-spacing: .16em; text-transform: uppercase; color: #9a4e2f; }
.vq-label .vq-name { margin-top: 2mm; font-family: Georgia, serif; font-size: 19px; line-height: 1; color: #102a2f; }
.vq-label .vq-kind { margin-top: 1mm; font: 9px Arial, sans-serif; color: #52605e; }
.vq-label img { width: 38mm; height: 38mm; margin: 2mm auto 1mm; display: block; }
.vq-label .vq-scan-en { font: 800 8px Arial, sans-serif; letter-spacing: .13em; text-transform: uppercase; color: #9a4e2f; }
.vq-label .vq-scan-es { margin-top: .5mm; font: 7px/1.25 Arial, sans-serif; color: #52605e; }
.vq-label .vq-privacy-en { margin-top: 1.5mm; font: 8px/1.35 Arial, sans-serif; color: #52605e; }
.vq-label .vq-privacy-es { margin-top: .5mm; font: 7px/1.3 Arial, sans-serif; color: #52605e; }
.vq-label .vq-domain { margin-top: auto; font: 8px Arial, sans-serif; color: #52605e; }
.vq-slot { position: absolute; top: 1.5mm; left: 50%; width: 25mm; height: 3.2mm; transform: translateX(-50%); border: 1px dashed #b7b0a4; border-radius: 999px; display: grid; place-items: center; }
.vq-slot span { font: 700 4.5px Arial, sans-serif; letter-spacing: .08em; text-transform: uppercase; color: #9a9388; }
.vq-format-sticker .vq-label .vq-privacy-en,
.vq-format-sticker .vq-label .vq-privacy-es,
.vq-format-sticker .vq-label .vq-domain { display: none; }
.vq-format-sticker .vq-label .vq-scan-en { font-size: 6px; letter-spacing: .08em; }
.vq-format-sticker .vq-label .vq-scan-es { display: none; }
.vq-format-sticker .vq-label .vq-name { margin-top: 1mm; font-size: 14px; }
.vq-format-sticker .vq-label .vq-kind { font-size: 7px; }
.vq-format-sticker .vq-label img { width: 25mm; height: 25mm; margin: 1mm auto; }

.vq-band-half { width: 100%; flex: 1 1 0; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .8mm; overflow: hidden; }
.vq-band-top { transform: rotate(180deg); }
.vq-band-middle { flex: 0 0 10mm; height: 10mm; display: grid; place-items: center; border-top: 1px dotted #b7b0a4; border-bottom: 1px dotted #b7b0a4; }
.vq-band-middle span { font: 700 4.5px Arial, sans-serif; letter-spacing: .08em; text-transform: uppercase; color: #9a9388; }
.vq-band-title { font: 800 7px Arial, sans-serif; letter-spacing: .12em; text-transform: uppercase; color: #9a4e2f; }
.vq-band-ask { font: 700 7px/1.1 Georgia, serif; color: #102a2f; }
.vq-band-en { font: 700 5.5px/1.15 Arial, sans-serif; color: #9a4e2f; }
.vq-band-scan { font: 800 5px Arial, sans-serif; letter-spacing: .06em; text-transform: uppercase; color: #9a4e2f; }
.vq-band-note { font: 5px/1.2 Arial, sans-serif; color: #52605e; }
.vq-band-domain { font: 4.5px Arial, sans-serif; color: #52605e; }
.vq-format-pulsera .vq-band-half img { width: 20mm; height: 20mm; margin: 1mm auto; display: block; }

.vq-format-navidad .vq-print-grid { grid-template-columns: 1fr 1fr; gap: 5mm; }
.vq-format-navidad .vq-label { height: 78mm; border: 1.5px dashed #b23a2b; background: #fffaf2; }
.vq-format-navidad .vq-label .vq-top { color: #b23a2b; }
.vq-format-navidad .vq-label .vq-name { color: #7a1f16; }
.vq-format-navidad .vq-label .vq-navidad { position: absolute; top: 3mm; right: 4mm; font: 700 7px Arial, sans-serif; letter-spacing: .09em; text-transform: uppercase; color: #b23a2b; }
.vq-format-navidad .vq-label .vq-domain { color: #7a1f16; }
.vq-format-tarjeta .vq-label .vq-name { font-size: 24px; }
.vq-format-tarjeta .vq-label img { width: 50mm; height: 50mm; margin: 4mm auto; }
.vq-format-tarjeta .vq-label .vq-privacy-en,
.vq-format-tarjeta .vq-label .vq-privacy-es { max-width: 70mm; }
@media screen { .vq-format-pulsera { overflow-x: auto; padding-bottom: .5rem; } }
@media print { .no-print { display: none !important; } html, body { background: #fff !important; margin: 0 !important; } #root > div { background: #fff !important; min-height: 0 !important; } .site-header, .site-nav, .site-footer { display: none !important; } .vq-print-section { max-width: none !important; margin: 0 !important; padding: 0 !important; } .vq-format-pulsera { overflow: visible !important; } .vq-print-grid { gap: 6mm; } .vq-format-sticker .vq-print-grid { gap: 4mm; } }
`;

function BandImages({ item }) {
  return <img src={item.qr_url} alt={`QR de ${item.label}`} />;
}

export default function VuelveQRPrint() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [error, setError] = useState('');
  const [format, setFormat] = useState('etiqueta');

  useEffect(() => {
    getVuelveQRPublic(id).then(setItem).catch((err) => setError(err.message));
  }, [id]);

  if (error) return <Layout><div className="mx-auto max-w-xl px-5 py-20"><p className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p><Link className="mt-5 inline-block text-sm underline" to="/">Volver</Link></div></Layout>;
  if (!item) return <Layout><div className="mx-auto max-w-xl px-5 py-20 text-sm text-ink/60">Cargando identificador…</div></Layout>;

  const selected = FORMATS[format];
  const kindLabel = KIND_EN[item.kind] ? `${item.kind} · ${KIND_EN[item.kind]}` : item.kind;
  const wristbandContent = (top) => top ? (
    <>
      <span className="vq-band-title">VuelveQR</span>
      <strong className="vq-band-ask">¿Me has encontrado?</strong>
      <span className="vq-band-en">Found me? Scan me</span>
      <span className="vq-band-scan">Escanéame · Scan me</span>
      <BandImages item={item} />
      <span className="vq-band-note">Sin datos personales · No personal data</span>
      <span className="vq-band-domain">tarjetas.pruebapublica.com</span>
    </>
  ) : (
    <>
      <BandImages item={item} />
      <span className="vq-band-scan">Escanéame · Scan me</span>
      <strong className="vq-band-ask">¿Me has encontrado?</strong>
      <span className="vq-band-en">Found me? Scan me</span>
      <span className="vq-band-title">VuelveQR</span>
      <span className="vq-band-note">Sin datos personales · No personal data</span>
      <span className="vq-band-domain">tarjetas.pruebapublica.com</span>
    </>
  );

  return (
    <Layout>
      <style>{printStyles}</style>
      <section className="vq-print-section mx-auto max-w-4xl px-5 py-10 sm:px-8">
        <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-4">
          <div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-clay">VuelveQR · Imprimible</p><h1 className="font-display text-3xl">{item.label}</h1></div>
          <button type="button" onClick={() => window.print()} className="rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper hover:bg-clay">Imprimir / Guardar PDF</button>
        </div>

        <div className="no-print mb-5 flex flex-wrap gap-2" role="group" aria-label="Formato de impresión">
          {Object.entries(FORMATS).map(([key, option]) => (
            <button key={key} type="button" onClick={() => setFormat(key)} className={`rounded-xl border px-4 py-2 text-xs font-bold transition ${format === key ? 'border-ink bg-ink text-paper' : 'border-ink/15 bg-white/55 text-ink hover:border-clay'}`}>
              {option.label}
            </button>
          ))}
        </div>
        <p className="no-print mb-5 text-xs leading-5 text-ink/55">{selected.note} Se imprimen {selected.count} unidades con el mismo QR.</p>

        {format === 'pulsera' && (
          <div className="no-print mb-5 rounded-2xl border border-clay/25 bg-amber-50/60 p-4 text-xs leading-5 text-ink/70">
            <p className="font-semibold text-ink">Antes de imprimir la pulsera</p>
            <ul className="mt-2 list-disc space-y-1 pl-4">
              <li>Para probar: papel adhesivo y forro transparente. El papel normal no aguanta bien lluvia, roce ni cinta de equipaje.</li>
              <li>Para algo más duradero: poliéster, polipropileno imprimible o Tyvek compatible con tu impresora. Comprueba antes que el QR se lee bien.</li>
              <li>Imprime al 100 %, sin «ajustar a página». Si plastificas, evita que el brillo tape el QR.</li>
              <li>No pongas nombre, teléfono ni dirección. Ajusta la tira sin colas sueltas y lleva otro QR dentro de la maleta.</li>
              <li>La pulsera es un imprimible: no incluye material ni pulsera física. No es un localizador GPS ni garantiza la recuperación.</li>
            </ul>
          </div>
        )}

        <div className={`vq-format-${format}`}>
          <div className="vq-print-grid">
            {Array.from({ length: selected.count }).map((_, index) => (
              format === 'pulsera' ? (
                <article className="vq-label vq-band" key={index}>
                  <div className="vq-band-half vq-band-top">{wristbandContent(true)}</div>
                  <div className="vq-band-middle" aria-hidden="true"><span>pasa por el asa</span></div>
                  <div className="vq-band-half vq-band-bottom">{wristbandContent(false)}</div>
                </article>
              ) : (
                <article className="vq-label" key={index}>
                  {format === 'etiqueta' && <span className="vq-slot" aria-hidden="true"><span>pasa la cinta</span></span>}
                  {format === 'navidad' && <span className="vq-navidad">{NAVIDAD[index]}</span>}
                  <span className="vq-top">{format === 'navidad' ? 'VuelveQR · Feliz Navidad' : 'VuelveQR · Found item'}</span>
                  <strong className="vq-name">{item.label}</strong>
                  <span className="vq-kind">{kindLabel}</span>
                  <img src={item.qr_url} alt={`QR de ${item.label}`} />
                  <span className="vq-scan-en">If found, please scan this code</span>
                  <span className="vq-scan-es">Si me encuentras, escanea este código</span>
                  <span className="vq-privacy-en">No personal details are needed to notify the owner.</span>
                  <span className="vq-privacy-es">No necesitas conocer mis datos personales para avisarme.</span>
                  <span className="vq-domain">tarjetas.pruebapublica.com/v/{item.id}</span>
                </article>
              )
            ))}
          </div>
        </div>
        <p className="no-print mt-5 text-xs text-ink/45">Imprime en A4 al 100 %, sin «ajustar a página». Recorta por la línea discontinua. Para uso exterior, plastifica o usa una funda y comprueba que el QR se lee.</p>
      </section>
    </Layout>
  );
}
