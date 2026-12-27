// Trame des rues : données pures. Chaque voie : axe ('z' : elle suit z, 'x' : elle suit x), c (axe), a..b (étendue), l (emprise totale), ch (chaussée, 0 = piétonne), sol.
export const RUES = [
  { id: 'av-halles', axe: 'z', c: -214, a: -212, b: 224, l: 16, ch: 9, sol: 'asphalt' },
  { id: 'rue-ouest', axe: 'z', c: -112, a: -212, b: 224, l: 12, ch: 6.4, sol: 'asphalt' },
  { id: 'rue-horloge', axe: 'z', c: 0, a: -212, b: -40, l: 12, ch: 6, sol: 'pave' },
  { id: 'av-lac', axe: 'z', c: 0, a: 110, b: 236, l: 18, ch: 9, sol: 'asphalt' },
  { id: 'rue-est', axe: 'z', c: 112, a: -212, b: 224, l: 14, ch: 7.4, sol: 'asphalt' },
  { id: 'av-depot', axe: 'z', c: 214, a: -212, b: 224, l: 16, ch: 9, sol: 'asphalt' },
  { id: 'quai', axe: 'x', c: 214, a: -288, b: 292, l: 20, ch: 10, sol: 'asphalt' },
  { id: 'boulevard', axe: 'x', c: 122, a: -288, b: 292, l: 24, ch: 15, sol: 'asphalt' },
  { id: 'rue-republique', axe: 'x', c: 0, a: -222, b: 222, l: 14, ch: 7.4, sol: 'pave' },
  { id: 'rue-haute', axe: 'x', c: -112, a: -222, b: 222, l: 12, ch: 6.4, sol: 'asphalt' },
  { id: 'cimes', axe: 'x', c: -205, a: -288, b: 292, l: 14, ch: 8.4, sol: 'asphalt' },
  // ruelles piétonnes
  { id: 'tanneurs', axe: 'x', c: 39, a: -106, b: -38, l: 6, ch: 0, sol: 'pave' }, { id: 'orfevres', axe: 'x', c: 39, a: 38, b: 105, l: 6, ch: 0, sol: 'pave' },
  { id: 'chats', axe: 'x', c: -39, a: -106, b: -38, l: 6, ch: 0, sol: 'pave' }, { id: 'lavoir', axe: 'x', c: -39, a: 38, b: 105, l: 6, ch: 0, sol: 'pave' },
  { id: 'escalier-ouest', axe: 'z', c: -43, a: -106, b: -40, l: 6, ch: 0, sol: 'pave', pas: 1 }, { id: 'escalier-est', axe: 'z', c: 43, a: -106, b: -40, l: 6, ch: 0, sol: 'pave', pas: 1 },
  { id: 'ruelle-poste', axe: 'z', c: -43, a: 40, b: 110, l: 6, ch: 0, sol: 'pave' }, { id: 'ruelle-verre', axe: 'z', c: 43, a: 40, b: 110, l: 6, ch: 0, sol: 'pave' },
];
/** Pâtés de maisons pour le plan de l'ordre de mission (tracé SVG) : tout ce qui n'est ni une rue ni la place. Bandes horizontales, entre deux bords de rue. */
export const PATES = (() => {
  const V = [...RUES.map(r => r.axe === 'z' ? [r.c - r.l / 2, r.c + r.l / 2, r.a, r.b] : [r.a, r.b, r.c - r.l / 2, r.c + r.l / 2]), [-38, 38, -38, 38], [-9, 9, 30, 112]], Z = [...new Set([-292, 204, ...V.flatMap(v => [v[2], v[3]])])].filter(z => z <= 204).sort((a, b) => a - b); let d = '';
  for (let i = 0; i + 1 < Z.length; i++) { let x = -288; for (const v of [...V.filter(v => v[2] <= Z[i] && v[3] >= Z[i + 1]), [292, 292]].sort((a, b) => a[0] - b[0])) { if (v[0] > x) d += `M${x} ${Z[i]}H${v[0]}V${Z[i + 1]}H${x}Z`; x = Math.max(x, v[1]); } }
  return d;
})();
/** Les deux trams du décor roulent, sauf quand une mission a besoin de la voie (le tram de la cible, le camion). */
export const SERVICE = { roule: true };
