// Relief de la ville : le sol bâti ne dépend que de la latitude (z), pour que les rues est-ouest soient de niveau et que la ville monte vers le nord.
// height() est le terrain naturel, juste sous les chaussées ; il se creuse sous le métro, plonge dans le lac et se dresse en falaises au bord de la carte.
const PROFIL = [[-292, 34], [-205, 24.5], [-118, 14], [-60, 8], [62, 8], [118.5, 5.4], [125.5, 5.4], [200, 2], [236, 2]]; // [z, y], du nord au sud ; de niveau sous les voies du tram
export const QUAI = 238, OUEST = -288, EST = 292, NORD = -292;
/** Altitude du sol bâti. */
export function sol(z) { if (z <= PROFIL[0][0]) return PROFIL[0][1]; for (let i = 1; i < PROFIL.length; i++) if (z <= PROFIL[i][0]) { const a = PROFIL[i - 1], b = PROFIL[i]; return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]); } return 2; }
export const RUPTURES = PROFIL.map(p => p[0]);
/** Fosse du métro : [x0, z0, x1, z1, fond]. */
export const METRO = [-194, 109, -56, 135, -7.4];
const lisse = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const bosse = (x, z) => Math.sin(x * .061 + 1.3) * Math.cos(z * .053 - .4) + .5 * Math.sin(x * .147 - z * .11) + .28 * Math.sin(x * .31 + z * .27 + 2);
export function height(x, z) {
  let y = sol(z) - .42; if (x > METRO[0] && x < METRO[2] && z > METRO[1] && z < METRO[3]) return METRO[4] - .4;
  const d = Math.max(OUEST - x, x - EST, NORD - z); // dehors : falaise boisée
  if (d > 0) { const sud = lisse(300, 226, z); y += (lisse(0, 9, d) * (15 + 5 * bosse(x, z)) + Math.max(0, d - 6) * (1.5 + .35 * bosse(x * .7, z * .7))) * sud; }
  if (z > QUAI) y = Math.max(-9, y - 2.4 - (z - QUAI) * .5) - (d > 0 ? 0 : 1.6);
  return y;
}
export const pathDistance = () => 1e9;
export const occupied = (x, z, r = 0) => x > OUEST - r && x < EST + r && z > NORD - r && z < QUAI + r;
