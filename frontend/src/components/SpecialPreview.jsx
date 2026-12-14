export default function SpecialPreview({ title, message, imageUrl, modality }) {
  const label = { personal: 'Personal', institutional: 'Institucional', commercial: 'Comercial' }[modality] || 'Personal';
  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-[#d2ad68]/70 bg-[#0b2f2a] p-6 text-[#fff8ef] shadow-[0_24px_60px_rgba(11,47,42,.25)] sm:p-8">
      <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-[#d2ad68]/15 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-16 h-52 w-52 rounded-full bg-[#8a2f2f]/25 blur-3xl" />
      <div className="relative rounded-[1.5rem] border border-[#d2ad68]/40 p-5 sm:p-7">
        <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-[0.22em] text-[#d2ad68]">
          <span>Feliz Navidad</span><span>{label}</span>
        </div>
        {imageUrl && <img src={imageUrl} alt="" className="mt-5 h-36 w-full rounded-xl object-cover" />}
        <h2 className="mt-5 font-display text-3xl leading-[1.02] tracking-[-0.035em] sm:text-4xl">{title || 'Tu felicitación'}</h2>
        <p className="mt-4 whitespace-pre-line text-sm leading-7 text-[#f4e8d3]/85">{message || 'Escribe un mensaje cálido para compartir.'}</p>
        <div className="mt-6 flex items-center justify-between border-t border-[#d2ad68]/30 pt-4 text-[9px] uppercase tracking-[0.18em] text-[#d2ad68]">
          <span>Tarjeta Viva</span><span>QR al abrir</span>
        </div>
      </div>
    </div>
  );
}
