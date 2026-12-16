export default function SpecialPreview({ title, message, signature, imageUrl, modality, template, attachmentName = '' }) {
  const label = { personal: 'Personal', institutional: 'Institucional', commercial: 'Comercial' }[modality] || 'Personal';
  const colors = template || { background: '#0b2f2a', secondary: '#17463b', accent: '#d2ad68', text: '#fff8ef', soft: '#f4e8d3' };
  const eyebrow = template?.eyebrow || 'Felicitación';
  return (
    <div className="relative overflow-hidden rounded-[2rem] border p-6 shadow-[0_24px_60px_rgba(11,47,42,.25)] sm:p-8" style={{ backgroundColor: colors.background, borderColor: colors.accent, color: colors.text }}>
      <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-[#d2ad68]/15 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-16 h-52 w-52 rounded-full bg-[#8a2f2f]/25 blur-3xl" />
      <div className="relative rounded-[1.5rem] border p-5 sm:p-7" style={{ borderColor: `${colors.accent}66` }}>
        <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-[0.22em]" style={{ color: colors.accent }}>
          <span>{eyebrow}</span><span>{label}</span>
        </div>
        {imageUrl && <img src={imageUrl} alt="" className="mt-5 h-36 w-full rounded-xl bg-black/10 object-contain" />}
        <h2 className="mt-5 font-display text-3xl leading-[1.02] tracking-[-0.035em] sm:text-4xl">{title || 'Tu felicitación'}</h2>
        <p className="mt-4 whitespace-pre-line text-sm leading-7" style={{ color: `${colors.soft}d9` }}>{message || 'Escribe un mensaje cálido para compartir.'}</p>
        {signature && <p className="mt-4 whitespace-pre-line font-display text-xl italic" style={{ color: colors.accent }}>{signature}</p>}
        {attachmentName && <p className="mt-4 break-all rounded-lg border px-3 py-2 text-[10px]" style={{ borderColor: `${colors.accent}55`, color: colors.soft }}>Documento adjunto: {attachmentName}</p>}
        <div className="mt-6 flex items-center justify-between border-t pt-4 text-[9px] uppercase tracking-[0.18em]" style={{ borderColor: `${colors.accent}55`, color: colors.accent }}>
          <span>Tarjeta Viva</span><span>QR al abrir</span>
        </div>
      </div>
    </div>
  );
}
