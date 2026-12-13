import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getVuelveQRPublic } from '../lib/api';
import Layout from '../components/Layout';

const printStyles = `
@page { size: A4; margin: 9mm; }
.vq-print-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 7mm; }
.vq-label { height: 82mm; border: 1px dashed #b7b0a4; border-radius: 3mm; padding: 5mm; display: flex; flex-direction: column; align-items: center; text-align: center; background: #fffdf8; }
.vq-label .vq-top { font: 800 8px Arial, sans-serif; letter-spacing: .16em; text-transform: uppercase; color: #9a4e2f; }
.vq-label .vq-name { margin-top: 2mm; font-family: Georgia, serif; font-size: 19px; line-height: 1; color: #102a2f; }
.vq-label .vq-kind { margin-top: 1mm; font: 9px Arial, sans-serif; color: #52605e; }
.vq-label img { width: 38mm; height: 38mm; margin: 2mm auto 1mm; display: block; }
.vq-label .vq-scan { font: 800 8px Arial, sans-serif; letter-spacing: .13em; text-transform: uppercase; color: #9a4e2f; }
.vq-label .vq-privacy { margin-top: 1mm; font: 8px/1.35 Arial, sans-serif; color: #52605e; }
.vq-label .vq-domain { margin-top: auto; font: 8px Arial, sans-serif; color: #52605e; }
@media print { .no-print { display: none !important; } body { background: #fff !important; } .site-header, .site-footer { display: none !important; } .vq-print-grid { gap: 6mm; } }
`;

export default function VuelveQRPrint() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getVuelveQRPublic(id).then(setItem).catch((err) => setError(err.message));
  }, [id]);

  if (error) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20"><p className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p><Link className="mt-5 inline-block text-sm underline" to="/">Volver</Link></div></Layout>;
  if (!item) return <Layout compact><div className="mx-auto max-w-xl px-5 py-20 text-sm text-ink/60">Cargando identificador…</div></Layout>;

  return (
    <Layout compact>
      <style>{printStyles}</style>
      <section className="mx-auto max-w-4xl px-5 py-10 sm:px-8">
        <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-4">
          <div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-clay">VuelveQR · Imprimible</p><h1 className="font-display text-3xl">{item.label}</h1></div>
          <button type="button" onClick={() => window.print()} className="rounded-xl bg-ink px-5 py-3 text-sm font-bold text-paper hover:bg-clay">Imprimir / Guardar PDF</button>
        </div>
        <div className="vq-print-grid">
          {Array.from({ length: 6 }).map((_, index) => (
            <article className="vq-label" key={index}>
              <span className="vq-top">VuelveQR · Objeto identificado</span>
              <strong className="vq-name">{item.label}</strong>
              <span className="vq-kind">{item.kind}</span>
              <img src={item.qr_url} alt={`QR de ${item.label}`} />
              <span className="vq-scan">Si me encuentras, escanea este código</span>
              <span className="vq-privacy">No necesitas conocer mis datos personales para avisarme.</span>
              <span className="vq-domain">tarjetas.pruebapublica.com/v/{item.id}</span>
            </article>
          ))}
        </div>
        <p className="no-print mt-5 text-xs text-ink/45">Imprime en A4. Recorta por la línea discontinua. Usa una funda o plastifica el identificador si va en el exterior.</p>
      </section>
    </Layout>
  );
}
