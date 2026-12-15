const BASE = 'https://soluciones.pruebapublica.com/';

export default function SolucionesLink({ content = 'public', className = '' }) {
  const href = `${BASE}?utm_source=tarjeta-viva&utm_medium=public-page&utm_campaign=soluciones-return-2026&utm_content=${encodeURIComponent(content)}`;
  return <a href={href} target="_blank" rel="noopener noreferrer" className={className}>Hecho con Tarjeta Viva · Soluciones ↗</a>;
}
