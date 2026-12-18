import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getVuelveQRPublic } from '../lib/api';
import Layout from '../components/Layout';

const KIND_EN = { Maleta: 'Suitcase', Mochila: 'Backpack', Bolso: 'Bag', Cartera: 'Wallet', Llaves: 'Keys', Equipo: 'Equipment', 'Material deportivo': 'Sports gear', 'Material escolar': 'School gear', 'Equipamiento profesional': 'Professional equipment', 'Material de asociaciones': 'Association equipment', Otro: 'Other' };

const FORMATS = {
  etiqueta: { label: 'Etiqueta de equipaje', count: 6, note: 'Pensada para colgar en una maleta o guardarla en una funda. Incluye una marca para pasar la cinta.' },
  sticker: { label: 'Sticker', count: 12, note: 'Para pegar en una superficie lisa, una carpeta o el interior de una funda.' },
  tarjeta: { label: 'Tarjeta interior', count: 4, note: 'Para llevar dentro de una maleta, mochila o bolso.' },
  navidad: { label: 'Pack Navidad', count: 6, note: 'Diseño navideño para maletas, llaves y mochilas: 2 etiquetas de cada tipo con el mismo QR.' },
};

const NAVIDAD = ['Maleta', 'Maleta', 'Llaves', 'Llaves', 'Mochila', 'Mochila'];

const printStyles = `
@page { size: A4; margin: 9mm; }
.vq-print-grid { display: grid; gap: 7mm; }
.vq-format-etiqueta .vq-print-grid { grid-template-columns: 1fr 1fr; }
.vq-format-sticker .vq-print-grid { grid-template-columns: repeat(3, 1fr); gap: 4mm; }
.vq-format-tarjeta .vq-print-grid { grid-template-columns: 1fr 1fr; gap: 6mm; }
.vq-label { position: relative; border: 1px dashed #b7b0a4; border-radius: 3mm; padding: 5mm; display: flex; flex-direction: column; align-items: center; text-align: center; background: #fffdf8; break-inside: avoid; }
.vq-format-etiqueta .vq-label { height: 82mm; }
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
.vq-slot { position: absolute; top: 4mm; left: 50%; width: 26mm; height: 5mm; transform: translateX(-50%); border: 1px dashed #b7b0a4; border-radius: 999px; display: grid; place-items: center; }
.vq-slot span { font: 700 5px Arial, sans-serif; letter-spacing: .1em; text-transform: uppercase; color: #9a9388; }
.vq-format-sticker .vq-label .vq-privacy-en,
.vq-format-sticker .vq-label .vq-privacy-es,
.vq-format-sticker .vq-label .vq-domain { display: none; }
.vq-format-sticker .vq-label .vq-scan-en { font-size: 6px; letter-spacing: .08em; }
.vq-format-sticker .vq-label .vq-scan-es { display: none; }
.vq-format-sticker .vq-label .vq-name { margin-top: 1mm; font-size: 14px; }
.vq-format-sticker .vq-label .vq-kind { font-size: 7px; }
.vq-format-sticker .vq-label img { width: 25mm; height: 25mm; margin: 1mm auto; }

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
@media print { .no-print { display: none !important; } body { background: #fff !important; } .site-header, .site-footer { display: none !important; } .vq-print-grid { gap: 6mm; } .vq-format-sticker .vq-print-grid { gap: 4mm; } }
`;

export default function VuelveQRPrint() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [error, setError] = useState('');
  const [format, setFormat] = useState('etiqueta');

  useEffect(() => {
    getVuelveQRPublic(id).then(setItem).catch((err) => setError(err.message));
  }, [id]);

  if (error) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20"><p className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p><Link className="mt-5 inline-block text-sm underline" to="/">Volver</Link></div></Layout>;
  if (!item) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20 text-sm text-ink/60">Cargando identificador…</div></Layout>;

  const selected = FORMATS[format];
  const kindLabel = KIND_EN[item.kind] ? `${item.kind} · ${KIND_EN[item.kind]}` : item.kind;

  return (
    <Layout compact>
      <style>{printStyles}</style>
      <section className="mx-auto max-w-4xl px-5 py-10 sm:px-8">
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

        <div className={`vq-format-${format}`}>
          <div className="vq-print-grid">
            {Array.from({ length: selected.count }).map((_, index) => (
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
            ))}
          </div>
        </div>
        <p className="no-print mt-5 text-xs text-ink/45">Imprime en A4. Recorta por la línea discontinua. Para uso exterior, plastifica o usa una funda.</p>
      </section>
    </Layout>
  );
}
