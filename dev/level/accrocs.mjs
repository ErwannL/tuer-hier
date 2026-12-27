// Ce que ressent un humain qui frôle tout : des coureurs partent de milliers d'appuis tirés au sort (graine fixe), visent les murs de biais,
// glissent, sautent, montent les marches ; on note les freinages brutaux sans obstacle réel, les à-coups de caméra, les tremblements.
// node dev/level/accrocs.mjs <époque> [départs = 1500] [images/s = 60] [lignes = 25] [graine = 1]
//   accroc : perd plus de 40 % de sa vitesse alors qu'un corps relevé de 45 cm passerait ; coin : bute sur moins de 16 cm d'épaule ; à-coup : l'œil part à plus de 4 m/s hors pente (7 cm par image à 60 i/s) ;
//   tremble : beaucoup de chemin pour rien ; mur, grimpe à travers : passe de l'autre côté d'une paroi ; aspiré : collé au plafond.
import { banc } from './banc.mjs'; import { appuis } from './appuis.mjs'; import { rng } from '../../src/level/builder.js';
const [era = 'nuit', N = 1500, fps = 60, lignes = 25, graine = 1] = process.argv.slice(2).map((v, i) => i ? +v : v), b = await banc(era), { p, keys, hits, ph, T } = b, r = rng(graine * 977), P = appuis(era).filter(q => Math.hypot(q[0], q[2]) < 200), dt = 1 / fps;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), bags = new Map(), tot = {}, note = (type, pos, more) => { tot[type] = (tot[type] || 0) + 1; const k = type + [pos.x, pos.y, pos.z].map(v => Math.round(v / 2)).join(); const e = bags.get(k); if (e) e.n++; else bags.set(k, { type, n: 1, pos: pos.toArray().map(v => +v.toFixed(2)), more }); };
const v0 = V(), p0 = V(), d = V(), o = V(), e0 = V(), out = { t: 1, hit: false, normal: V(), surface: '' }, dirs = Array.from({ length: 12 }, (_, i) => V(Math.cos(i * .5236), 0, Math.sin(i * .5236))); let secs = 0, metres = 0, tue = 0;
const MODES = [['longe', 30], ['longe', 30], ['glisse', 12], ['saute', 14], ['droit', 14]], bag = MODES.flatMap(([m, n]) => Array(n).fill(m));
for (let u = 0; u < N; u++) {
  const s = r.p(P), mode = r.p(bag); b.pose([s[0] + r.s(.3), s[1] + .05, s[2] + r.s(.3)], r() * 6.283, r() * 60);
  // la paroi la plus proche : on la vise de biais, 8 à 50 degrés
  if (mode !== 'droit') { let best = null, bd = 9; o.set(p.pos.x, p.pos.y + 1, p.pos.z); for (const q of dirs) { const h = ph.raycast(o, q, bd); if (h && Math.abs(h.normal.y) < .3) { bd = h.distance; best = h.normal.clone(); } } if (best) { const a = r.r(.14, .87) * (r() < .5 ? 1 : -1), tx = -best.z * Math.sign(a), tz = best.x * Math.sign(a), c = Math.cos(a), si = Math.abs(Math.sin(a)); p.yaw = Math.atan2(-(tx * c - best.x * si), -(tz * c - best.z * si)); } }
  let m0 = null; keys.add('forward'); if (r() < .8) keys.add('sprint'); let win = [], t = 0, jump = r.r(.2, .8), dash = mode === 'droit' ? r.r(.3, 1.4) : 9;
  for (; t < 2.6 && p.alive; t += dt) {
    if (mode === 'glisse') { if (t > .6) keys.add('crouch'); if (t > 1.6) keys.delete('crouch'); } if ((mode === 'saute' || mode === 'droit') && (jump -= dt) < 0) { jump = r.r(.25, .9); hits.add('jump'); } if ((dash -= dt) < 0) { dash = 1.2; hits.add('dash'); }
    v0.copy(p.vel); p0.copy(p.pos); e0.copy(p.eye); const st = p.state, g0 = p.body.grounded, mk = p.mantleK; b.pas(dt); secs += dt; if (!p.alive) { tue++; break; }
    const st1 = p.state, calme = st !== 'mantle' && st1 !== 'mantle' && st !== 'dash' && st1 !== 'dash', s0 = Math.hypot(v0.x, v0.z), s1 = Math.hypot(p.vel.x, p.vel.z), pas = p.pos.distanceTo(p0); metres += Math.min(1, pas);
    if (calme && t > .1 && s0 > 4 && s1 < s0 * .6) { // freiné : y avait-il de quoi ?
      d.set(v0.x, 0, v0.z).multiplyScalar(.75 / s0); o.copy(p0); o.y += .45; const h = p.body.h - .45; const plein = ph.sweepCapsule(o, d, .37, Math.max(.8, h), out).hit; if (!plein) note('accroc', p.pos, `${s0.toFixed(1)}->${s1.toFixed(1)} ${st} ${p.body.wall ? 'mur ' + p.body.wallN.toArray().map(v => v.toFixed(2)) : 'sans mur'} ${mode}`); else { const n = out.normal.clone(), sx = -d.z / .75, sz = d.x / .75; let cote = false; for (const k of [-.16, .16]) { o.set(p0.x + sx * k, p0.y + .3, p0.z + sz * k); if (!ph.sweepCapsule(o, d, .37, Math.max(.8, h + .1), out).hit) cote = true; } if (cote) note('coin', p.pos, `${s0.toFixed(1)}->${s1.toFixed(1)} ${st} ${mode} n ${n.toArray().map(v => v.toFixed(2))}`); }
    }
    if (st !== 'mantle' && st1 === 'mantle') m0 = p0.clone(); if (st === 'mantle' && st1 !== 'mantle' && m0) { // rétablissement : monter puis avancer doit se faire à l'air libre
      o.set(m0.x, p.pos.y + .35, m0.z); d.subVectors(p.pos, m0).setY(0); const L = d.length(); if (L > .1 && ph.raycast(o, d.divideScalar(L), L)) note('grimpe à travers', p.pos, 'de ' + m0.toArray().map(v => v.toFixed(2))); m0 = null; }
    const de = p.eye.y - e0.y, att = (p.vel.y + v0.y) / 2 * dt; if (calme && g0 && p.body.grounded && t > .15 && Math.abs(de - att) > 4.2 / fps && !p.crouched && mode !== 'glisse' && !p.body.mover) note('à-coup', p.pos, `œil ${de.toFixed(3)} attendu ${att.toFixed(3)} marche ${p.body.stepDy.toFixed(2)}`);
    if (calme && pas > Math.max(s0, s1, v0.length(), p.vel.length()) * dt + .32 && !p.body.mover) note('saute-mouton', p.pos, `${pas.toFixed(2)} m en une image, ${st}->${st1}`);
    if (pas > .02) { for (const y of [.5, 1.1]) { o.set(p0.x, p0.y + y, p0.z); d.subVectors(p.pos, p0); const L = d.length(); d.divideScalar(L); const h = st1 !== 'mantle' && st !== 'mantle' && ph.raycast(o, d, L); if (h && !h.mover) { note('mur', p.pos, 'de ' + p0.toArray().map(v => v.toFixed(2)) + ' ' + st1); break; } } }
    if (!g0 && !p.body.grounded && v0.y > .5 && Math.abs(p.pos.y - p0.y) < .001 && p.vel.y > .5) note('aspiré', p.pos, '');
    win.push([p.pos.x, p.pos.y, p.pos.z]); if (win.length > fps * .5) win.shift(); if (win.length >= fps * .5 && Math.round(t * fps) % 6 === 0) { let L = 0; for (let i = 1; i < win.length; i++) L += Math.hypot(win[i][0] - win[i - 1][0], win[i][1] - win[i - 1][1], win[i][2] - win[i - 1][2]); const D = Math.hypot(win.at(-1)[0] - win[0][0], win.at(-1)[1] - win[0][1], win.at(-1)[2] - win[0][2]); if (L > .35 && D < L * .3 && p.body.grounded && mode !== 'saute' && mode !== 'droit') { note('tremble', p.pos, `${L.toFixed(2)} m pour ${D.toFixed(2)}`); win = []; } }
  }
  if (!ph.fits(p.pos.x, p.pos.y + .02, p.pos.z, .34, p.body.h - .02) && p.state !== 'mantle') note('enfoncé', p.pos, p.state);
}
console.log(`== ${era} ${fps} i/s : ${N} coureurs, ${secs | 0} s, ${metres | 0} m, ${tue} morts ; ` + Object.entries(tot).sort().map(([k, v]) => `${k} ${v}`).join(', ')); const L = [...bags.values()].sort((a, b) => b.n - a.n);
for (const t of Object.keys(tot).sort()) { console.log('--', t); for (const e of L.filter(e => e.type === t).slice(0, lignes)) console.log('  ', String(e.n).padStart(3), e.pos.join(' '), '|', e.more); }
process.exit(); // le canal de souffle.js garderait node éveillé
