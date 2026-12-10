const TEMPLATES = [
  {
    id: 'minimal',
    name: 'Minimal',
    description: 'Claro, limpio y directo. Para una primera impresión sobria.',
    accent: '#123c46',
    background: '#fffdf8',
    text_color: '#1e292d',
    is_premium: false,
  },
  {
    id: 'editorial',
    name: 'Editorial',
    description: 'Tipografía con carácter y acento cálido. Para marca personal.',
    accent: '#d99532',
    background: '#f7f2e8',
    text_color: '#123c46',
    is_premium: false,
  },
  {
    id: 'nocturna',
    name: 'Nocturna',
    description: 'Fondo profundo y contraste alto. Para perfiles creativos o tech.',
    accent: '#f0b65b',
    background: '#0b2b33',
    text_color: '#fffdf8',
    is_premium: false,
  },
  {
    id: 'pro',
    name: 'Pro',
    description: 'Contraste editorial y acabado premium. Plantilla de demostración.',
    accent: '#f0b65b',
    background: '#111f24',
    text_color: '#fffdf8',
    is_premium: true,
  },
];

module.exports = { TEMPLATES };
