import test from 'node:test'; import assert from 'node:assert/strict'; import { Governor, cardPower, densite, ladder, pickQuality, verdict } from './fluide.js';
const A = s => `ANGLE (${s} Direct3D11 vs_5_0 ps_5_0, D3D11)`, HD = 1920 * 1080, K4 = 3840 * 2160;
test('carte reconnue, qualité de départ', () => {
  for (const [n, p] of [['NVIDIA, NVIDIA GeForce RTX 4070 (0x2786)', 5], ['NVIDIA, NVIDIA GeForce RTX 3060 Laptop GPU (0x2520)', 4], ['NVIDIA, NVIDIA GeForce RTX 3050', 3], ['NVIDIA, NVIDIA GeForce RTX 5060', 4], ['NVIDIA, NVIDIA GeForce GTX 1650', 3], ['NVIDIA, NVIDIA GeForce GTX 1050 Ti', 2], ['NVIDIA, NVIDIA GeForce GTX 750', 1], ['NVIDIA, NVIDIA GeForce MX450', 2], ['AMD, AMD Radeon RX 6600 XT', 4], ['AMD, AMD Radeon RX 580 Series', 3], ['AMD, AMD Radeon RX 7800 XT', 5], ['AMD, AMD Radeon(TM) Graphics', 1], ['AMD, AMD Radeon 780M Graphics', 2], ['Intel, Intel(R) UHD Graphics 620', 1], ['Intel, Intel(R) Iris(R) Xe Graphics', 2], ['Intel, Intel(R) Arc(TM) A750 Graphics', 3], ['Microsoft, Microsoft Basic Render Driver', 0], ['Google, Vulkan 1.3.0 (SwiftShader Device)', 0]]) assert.equal(cardPower(A(n)), p, n);
  assert.equal(cardPower(''), -1); assert.equal(pickQuality(A('NVIDIA, NVIDIA GeForce RTX 3060'), HD), 'high'); assert.equal(pickQuality(A('NVIDIA, NVIDIA GeForce RTX 4080'), HD), 'ultra'); assert.equal(pickQuality(A('NVIDIA, NVIDIA GeForce RTX 3060'), K4), 'medium'); assert.equal(pickQuality(A('Intel, Intel(R) UHD Graphics'), HD), 'low'); assert.equal(pickQuality('', HD, 4), 'medium');
  assert.equal(verdict(16.7, 0, 'high'), 0); assert.equal(verdict(25, 0, 'high'), -1); assert.equal(verdict(16.7, 3, 'medium'), 1); assert.equal(verdict(16.7, 3, 'ultra'), 0); assert.equal(verdict(40, 30, 'high'), -2);
});
/** Fausse machine : carte à `gpu` ms au palier 0, chaque palier allège ; processeur à `cpu` ms ; écran à hz. */
function play(gpu, cpu, hz, s, { timer = false, load = () => 1, steps = 8 } = {}) {
  const g = new Governor(steps), moves = []; let t = 0, debt = 0; while (t < s) { const c = gpu * .87 ** g.level * load(t), ms = Math.max(c, cpu) * (1 + Math.random() * .04), v = 1000 / hz; debt += ms; const dt = Math.max(1, Math.ceil(debt / v - .2)) * v; debt = Math.max(0, debt - dt); t += dt / 1000; const m = g.feed(dt / 1000, timer ? c : 0); if (m) moves.push([+t.toFixed(1), m]); } return { g, moves };
}
test('régulateur : allège vite, ne pompe pas, respecte les écrans rapides', () => {
  assert.equal(play(10, 5, 60, 60).moves.length, 0, 'assez rapide : rien ne bouge'); assert.equal(play(10, 5, 144, 60).moves.length, 0, '100 i/s sur 144 Hz : rien ne bouge'); assert.equal(play(5, 5, 240, 30).moves.length, 0);
  const lent = play(28, 5, 60, 120); assert.ok(lent.moves[0][0] < 3 && lent.g.level >= 3, JSON.stringify(lent.moves)); assert.ok(lent.moves.filter(m => m[1] > 0).length <= 5, 'pas de va-et-vient ' + JSON.stringify(lent.moves));
  const chrono = play(28, 5, 60, 120, { timer: true }); assert.ok(chrono.moves.filter(m => m[1] > 0).length <= 1, 'avec le temps de carte, aucune remontée à l’aveugle ' + JSON.stringify(chrono.moves));
  const bref = play(12, 5, 60, 200, { load: t => t > 10 && t < 20 ? 2 : 1 }); assert.ok(bref.moves.some(m => m[1] < 0)); assert.equal(bref.g.level, 0, 'revient au plein après un passage lourd ' + JSON.stringify(bref.moves));
  const rapide = play(26, 5, 144, 120); assert.ok(rapide.g.level >= 2); assert.ok(rapide.moves.filter(m => m[1] > 0).length <= 2, JSON.stringify(rapide.moves));
});
test('régulateur : processeur trop lent, on n’abîme pas l’image pour rien', () => {
  const a = play(5, 26, 60, 60, { timer: true }); assert.equal(a.moves.length, 0); assert.equal(a.g.lower, true, 'propose une qualité plus basse entre deux courses');
  const b = play(5, 26, 60, 40); assert.ok(b.g.level <= 2, JSON.stringify(b.moves)); const c = play(200, 5, 60, 40); assert.equal(c.g.level, 7); assert.equal(c.g.lower, true);
});
test('paliers : sans doublon', () => { assert.equal(ladder({ vol: 14, ao: [1] }).length, 8); assert.deepEqual(ladder({ vol: 0, ao: null }).map(x => x.s), [1, .9, .82, .75, .64, .55]); const f = ladder({ vol: 14, ao: [1] }, true); assert.ok(f.every(x => x.s >= .66)); });
test('résolution : vraie 4K, jamais plus de 3840 de large, écran large compris', () => {
  const w = (c, l, h, d = 1, q = 'high') => Math.round(l * densite(c, q, l, h, d)); assert.equal(w('2160', 1920, 1080), 3840); assert.equal(w('2160', 3440, 1440), 3840); assert.equal(w('1080', 3840, 2160), 1920); assert.equal(w('1440', 1920, 1080, 2), 2560);
  assert.equal(w('auto', 1920, 1080, 1), 1920); assert.equal(w('auto', 1920, 1080, 2), 2880); assert.equal(w('auto', 1920, 1080, 2, 'ultra'), 3840); assert.equal(w('auto', 1920, 1080, 2, 'low'), 1920);
});
