// Squelette commun (pose de repos : bras à 50°, regard vers -z, main droite en +x). Partagé entre la cuisson hors ligne et le jeu.
// Repos = rotations identité : la matrice d'un os vaut T(pos) R(q) T(-repos).
const N = [], add = (name, p) => { N.push({ name, p }); return N.length - 1; };
const side = (n, s) => { const f = (k, x, y, z) => add(k + n, [x * s, y, z]); f('clav', .03, 1.455, .0); f('uarm', .185, 1.44, .015); f('farm', .371, 1.218, .015); f('hand', .528, 1.017, -.037); f('fingA', .5841, .945, -.0557); f('fingB', .6107, .9109, -.0646); f('thumb', .5436, .9886, -.0682); };
const leg = (n, s) => { const f = (k, x, y, z) => add(k + n, [x * s, y, z]); f('thigh', .095, .93, 0); f('shin', .115, .50, -.01); f('foot', .125, .085, .02); f('toe', .135, .03, -.105); };
add('hips', [0, .98, 0]); add('spine', [0, 1.10, .005]); add('chest', [0, 1.26, .01]); add('neck', [0, 1.50, .015]); add('head', [0, 1.60, 0]);
side('R', 1); side('L', -1); leg('R', 1); leg('L', -1);
add('weapon', [0, 1, -1.2]); add('mask', [0, 1.66, -.10]);
/** Manteau : 6 chaînes de 2 segments autour des hanches (angle depuis l'avant, sens +x). */
export const COAT = { n: 6, ang: [.42, 1.57, 2.72, -2.72, -1.57, -.42], y0: .98, y1: .68, y2: .36, r0: [.165, .13], r1: [.21, .18], r2: [.265, .235] };
for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) { const r = k ? COAT.r1 : COAT.r0, a = COAT.ang[i]; add('coat' + k + i, [Math.sin(a) * r[0], k ? COAT.y1 : COAT.y0, -Math.cos(a) * r[1]]); }
export const BONES = N, B = Object.fromEntries(N.map((b, i) => [b.name, i])), REST = Float32Array.from(N.flatMap(b => b.p)), NB = N.length;
/** Os symétrique (droite -> gauche). */
export const flipBone = i => i >= 5 && i <= 11 ? i + 7 : i >= 19 && i <= 22 ? i + 4 : i;
