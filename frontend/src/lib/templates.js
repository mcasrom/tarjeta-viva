export const PALETTES = {
  minimal: { bg: '#fffdf8', text: '#1e292d', accent: '#123c46', soft: '#f1eadf' },
  editorial: { bg: '#f7f2e8', text: '#123c46', accent: '#d99532', soft: '#eadfce' },
  nocturna: { bg: '#0b2b33', text: '#fffdf8', accent: '#f0b65b', soft: '#173c44' },
  pro: { bg: '#111f24', text: '#fffdf8', accent: '#f0b65b', soft: '#223b42' },
};

export function palette(id) {
  return PALETTES[id] || PALETTES.minimal;
}
