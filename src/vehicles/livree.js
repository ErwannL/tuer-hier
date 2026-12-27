// Teintes, plaques, cadrans et dessins de carrosserie (joints de tôle, rivets, bandes) : peints dans un canevas au premier usage, jamais téléchargés.
import * as THREE from 'three';
import { TYPES } from './types.js';
/** Par type : [peinture, deuxième teinte, métallisé 0..1, bande 0..1]. L'orange vif reste réservé au danger. */
export const TEINTES = {
  berline: [[0x6e1f1a, 0xd8cfba, .1, 0], [0x24435a, 0xb8c2c4, .55, 0], [0xc3b797, 0x3c2f25, 0, 0], [0x2f4a3a, 0xc9c3ae, .35, 0], [0x8d9296, 0x2b2d30, .8, 0], [0x15171a, 0x8a8f92, .4, 0]],
  '4x4': [[0x5d6243, 0xd6cfb6, 0, 0], [0xb49a6b, 0xe3dbc6, 0, 1], [0x2e4b5c, 0xd9d5c8, 0, 1], [0x7a2a20, 0xddd6c2, 0, 1], [0x8f958f, 0x3a3d3b, .2, 0]],
  moto: [[0x7c1c1a, 0xd9cda8, .3, 1], [0x1b2a3a, 0xc7a65a, .5, 1], [0x2c3d2c, 0xd8d0b4, .1, 1], [0x17181a, 0xb9b9b4, .4, 1]],
  camion: [[0x39506a, 0xb9bfc0, 0, 0], [0x6a2b20, 0xc9bfa6, 0, 0], [0x596049, 0x3a3f33, 0, 0], [0xa9a18a, 0x4a4840, 0, 0]],
  motoneige: [[0x1c3f5e, 0xe2e4e2, .3, 1], [0x8a1f1c, 0xe8e3d4, .3, 1], [0xc9b13c, 0x1d1f22, 0, 1], [0x1a1c1f, 0x8fb8c4, .4, 1]],
};
/** Étendue des dessins : longueur et hauteur couvertes (m), la largeur est toujours 2,4 m. */
export const CADRE = { berline: [4.8, 1.55], '4x4': [4.8, 2.1], moto: [2.4, 1.3], camion: [7.2, 3], motoneige: [3.4, 1.4] };
/** Plaques : [y avant, y arrière, x arrière, largeur, hauteur]. */
export const PLAQUES = { berline: [.37, .63, 0, .5, .105], '4x4': [.56, .68, -.5, .5, .11], moto: [9, .70, 0, .17, .13], camion: [.63, .82, 0, .5, .11], motoneige: [9, 9, 0, 1, 1] };
/** Lampes : [x, y, z, rayon] ; av : phares, ar : feux rouges. */
export const LAMPES = {
  berline: { av: [[-.455, .56, -2.25, .1], [.455, .56, -2.25, .1], [-.625, .56, -2.23, .08], [.625, .56, -2.23, .08]], ar: [[-.52, .645, 2.27, .1], [.52, .645, 2.27, .1]], c: [0, .6, -2.2] },
  '4x4': { av: [[-.46, .86, -2.05, .12], [.46, .86, -2.05, .12]], ar: [[-.7, .86, 2.1, .08], [.7, .86, 2.1, .08]], c: [0, .86, -2.0] },
  moto: { av: [[0, .885, -.62, .11]], ar: [[0, .8, 1.0, .06]], c: [0, .885, -.6] },
  camion: { av: [[-.82, .92, -3.52, .12], [.82, .92, -3.52, .12]], ar: [[-.96, .86, 3.52, .09], [.96, .86, 3.52, .09]], c: [0, .95, -3.5] },
  motoneige: { av: [[-.125, .595, -1.31, .09], [.125, .595, -1.31, .09]], ar: [[0, .66, 1.42, .1]], c: [0, .6, -1.3] },
};
const W = 1024, HC = 384;
export const TRAITS = { // [z ou x, y ou z] en mètres ; cote : flancs, haut : dessus, face : avant (-1) ou arrière (1)
  berline: { cote: [[[.235, .87], [.215, .6], [.2, .28]], [[-.735, .88], [-.72, .5], [-.7, .28]], [[1.09, .87], [1.03, .74], [.885, .52], [.84, .28]], [[-.7, .28], [.84, .28]], [[.365, 1.39], [.235, .87]], [[1.66, .66], [1.84, .66], [1.84, .8], [1.66, .8], [1.66, .66]]], points: [[-.12, .69], [.76, .69]], haut: [[[-.67, -2.2], [-.7, -.86], [.7, -.86], [.67, -2.2]], [[-.66, 2.24], [-.69, 1.6], [.69, 1.6], [.66, 2.24]]], signe: 1, face: [[[-.33, .74], [.33, .74]]] },
  '4x4': { cote: [[[-.6, 1.12], [-.6, .56], [.44, .56], [.44, 1.9]], [[-.6, .56], [.44, .56]], [[.62, .96], [1.9, .96]], [[.62, 1.02], [1.9, 1.02]]], rivets: [[-.52, .4, .6, .08], [.55, 1.95, .6, .08], [.55, 1.95, 1.1, .1], [-1.9, -.7, 1.02, .1]], points: [[.3, .93]], haut: [[[-.58, -1.98], [-.62, -.78], [.62, -.78], [.58, -1.98]]], signe: 1, face: [[[-.66, .58], [-.66, 1.12]], [[.6, .58], [.6, 1.12]], [[-.66, .58], [.6, .58]]] },
  moto: { cote: [], haut: [], signe: 1, face: [] },
  camion: { cote: [[[-3.0, 1.6], [-3.0, .9]], [[-2.12, 1.6], [-2.12, 1.22]], [[-1.4, 1.2], [3.4, 1.2]]], rivets: [[-1.36, 3.36, 1.07, .19]], points: [[-1.96, 1.36]], haut: [], signe: -1, face: [[[-.8, .97], [-.8, 1.33], [.8, 1.33], [.8, .97], [-.8, .97]], [[-1, 1.52], [1, 1.52]]] },
  motoneige: { cote: [[[-1.4, .47], [-.9, .5], [-.14, .56]]], rivets: [[-1.1, -.2, .515, .16]], haut: [[[-.28, -1.1], [-.3, -.3]], [[.28, -1.1], [.3, -.3]]], signe: -1, face: [] },
};
const TX = {};
/** Dessins d'un type : { carre (R joints, G deuxième teinte ; flanc gauche, flanc droit, dessus), cadran (R clarté ; compteurs, plaques, face) }. */
export function dessins(type) {
  if (TX[type]) return TX[type]; const [L, H] = CADRE[type], D = TRAITS[type], T = TYPES[type], a = toile(W, W), b = toile(512, 512), g = a.g;
  g.fillStyle = '#f00'; g.fillRect(0, 0, W, W); g.lineJoin = g.lineCap = 'round';
  const uz = z => (z / L + .5) * W, ligne = (pts, X, Y, e, c) => { g.strokeStyle = c; g.lineWidth = e; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p), Y(p))); g.stroke(); };
  for (const [s, y0] of [[-1, 0], [1, HC]]) { // flanc gauche vu de gauche : l'avant est à gauche ; flanc droit en miroir pour que les lettres se lisent
    g.save(); g.beginPath(); g.rect(0, y0, W, HC); g.clip(); const X = p => s < 0 ? uz(p[0]) : W - uz(p[0]), Y = p => y0 + (1 - p[1] / H) * HC; bande(type, g, X, Y, L, H);
    g.globalCompositeOperation = 'source-over'; for (const [e, c] of [[6, 'rgba(178,0,0,.35)'], [2.6, 'rgba(0,0,0,1)']]) for (const P of D.cote) { g.globalCompositeOperation = 'multiply'; ligne(P, X, Y, e, c === 'rgba(0,0,0,1)' ? '#0ff' : '#c8ffff'); }
    for (const [z0, z1, y, pas] of D.rivets ?? []) for (let z = z0; z <= z1; z += pas) { g.fillStyle = '#78ffff'; g.beginPath(); g.arc(X([z]), Y([0, y]), 2.4, 0, 7); g.fill(); g.fillStyle = '#c8ffff'; g.beginPath(); g.arc(X([z]), Y([0, y]), 1.1, 0, 7); g.fill(); }
    for (const p of D.points ?? []) { g.fillStyle = '#50ffff'; g.beginPath(); g.arc(X(p), Y(p), 3.2, 0, 7); g.fill(); } g.restore();
  }
  { const X = p => (p[0] / 2.4 + .5) * 256 + 0, Z = p => uz(p[1]); g.save(); g.translate(0, 768); g.beginPath(); g.rect(0, 0, W, 256); g.clip(); g.globalCompositeOperation = 'multiply'; for (const [e, c] of [[5, '#c8ffff'], [2.4, '#0ff']]) for (const P of D.haut) ligne(P, Z, X, e, c); g.restore(); }
  const k = b.g; k.fillStyle = '#000'; k.fillRect(0, 0, 512, 512); cadrans(k, T); plaque(k, type); k.fillStyle = '#fff'; k.fillRect(256, 256, 256, 256); k.lineCap = 'round'; for (const [e, c] of [[4, '#c8c8c8'], [1.8, '#000']]) for (const P of D.face) { k.strokeStyle = c; k.lineWidth = e; k.beginPath(); P.forEach((p, i) => k[i ? 'lineTo' : 'moveTo'](256 + (p[0] / 2.4 + .5) * 256, 256 + (1 - p[1] / H) * 256)); k.stroke(); }
  return TX[type] = { carre: donnees(a, 2), cadran: donnees(b, 1), signe: D.signe };
}
function toile(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return { c, w, h, g: c.getContext('2d', { willReadFrequently: true }) }; }
function donnees({ g, w, h }, n) {
  const s = g.getImageData(0, 0, w, h).data, d = new Uint8Array(w * h * n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, o = ((h - 1 - y) * w + x) * n; d[o] = s[i]; if (n > 1) d[o + 1] = s[i + 1]; }
  const t = new THREE.DataTexture(d, w, h, n > 1 ? THREE.RGFormat : THREE.RedFormat); t.unpackAlignment = 1; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}
/** Deuxième teinte (canal vert) : bandes et noms, inventés. Fond rouge plein : on ajoute du vert. */
function bande(type, g, X, Y, L, H) {
  const px = HC / H, poly = (P, c = '#ff0') => { g.fillStyle = c; g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p), Y(p))); g.fill(); }, txt = (t, z, y, h, f, c = '#ff0', al = 'center') => { g.font = `${f} ${Math.round(h * px)}px Archivo, Arial, sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; g.save(); g.translate(X([z]), Y([0, y])); g.scale((W / L) / px, 1); g.fillText(t, 0, 0); g.restore(); };
  if (type === '4x4') { poly([[-2.1, .985], [2.1, .985], [2.1, 1.045], [-2.1, 1.045]]); poly([[-2.1, .955], [2.1, .955], [2.1, .97], [-2.1, .97]]); txt('MISTRAL', 1.3, .78, .1, 'italic 800'); }
  if (type === 'moto') { poly([[-.36, .885], [-.05, .868], [.14, .845], [.14, .832], [-.05, .85], [-.36, .865]]); g.fillStyle = '#f00'; txt('AUBRAC', -.13, .915, .042, 'italic 800'); txt('650', .36, .665, .07, '800', '#f00'); }
  if (type === 'camion') { txt('VERCORS', -2.56, 1.42, .1, 'italic 800'); txt('PTAC 7 T', -1.9, .93, .05, '600'); txt('TRANSPORTS DU LAC', 1, 1.305, .15, '800', 'rgb(255,190,0)'); }
  if (type === 'motoneige') { poly([[-1.42, .53], [-.9, .62], [-.1, .78], [-.1, .71], [-.9, .575], [-1.42, .5]]); poly([[-1.3, .5], [-.9, .555], [-.1, .69], [-.1, .672], [-.9, .54], [-1.3, .488]]); txt('NÉVÉ 600', -.58, .60, .075, 'italic 800'); }
}
/** Deux cadrans côte à côte : vitesse, régime. Aiguilles dans le nuanceur ; l'échelle va de -2,2 à 2,2 rad autour du haut. */
export const ECHELLE = T => Math.ceil(T.vmax * 3.6 / 20 + .5) * 20;
function cadrans(k, T) {
  const max = ECHELLE(T), tours = Math.ceil(T.regimes[1] / 1000 + .3); for (const [cx, n, pas, div, u] of [[128, max / 20, 20, 4, 'km/h'], [384, tours, 1, 5, 'tr/min ×1000']]) {
    k.save(); k.beginPath(); k.rect(cx - 128, 0, 256, 256); k.clip(); k.translate(cx, 128); k.fillStyle = '#0b0b0b'; k.fillRect(-128, -128, 256, 256); k.strokeStyle = '#e9e9e9'; k.fillStyle = '#efefef'; k.textAlign = 'center'; k.textBaseline = 'middle';
    for (let i = 0; i <= n * div; i++) { const a = -2.2 + 4.4 * i / (n * div), g = i % div === 0, s = Math.sin(a), c = -Math.cos(a); k.lineWidth = g ? 4.5 : 2; k.beginPath(); k.moveTo(s * 116, c * 116); k.lineTo(s * (g ? 96 : 106), c * (g ? 96 : 106)); k.stroke(); if (g && (n < 10 || (i / div) % 2 === 0)) { k.font = '700 23px Archivo, Arial, sans-serif'; k.fillText(String(i / div * pas), s * 76, c * 76); } }
    if (cx > 200) { k.strokeStyle = '#8a8a8a'; k.lineWidth = 7; k.beginPath(); k.arc(0, 0, 112, -Math.PI / 2 + 2.2 - 4.4 * (1 - T.regimes[1] / 1000 / tours) - .5, -Math.PI / 2 + 2.2); k.stroke(); } k.font = '600 15px Archivo, Arial, sans-serif'; k.fillStyle = '#9a9a9a'; k.fillText(u, 0, 52); if (cx < 200) { k.fillStyle = '#d8d8d8'; k.fillRect(-34, 78, 68, 18); k.fillStyle = '#111'; k.font = '700 16px monospace'; k.fillText('048213', 0, 88); } k.restore();
  }
}
function plaque(k, type) { const n = { berline: '2741 TH 05', '4x4': '608 HR 05', moto: '93 KD', camion: '7750 VL 05', motoneige: '' }[type], [, , , lw, lh] = PLAQUES[type]; k.save(); k.translate(0, 256); k.fillStyle = '#e2e2e2'; k.fillRect(0, 0, 256, 64); k.strokeStyle = '#1a1a1a'; k.lineWidth = 3; k.strokeRect(4, 4, 248, 56); k.fillStyle = '#121212'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.translate(128, 34); k.scale((256 / lw) / (64 / lh), 1); k.font = '700 46px Archivo, Arial, sans-serif'; const m = k.measureText(n).width * (256 / lw) / (64 / lh); if (m > 226) k.scale(226 / m, 1); k.fillText(n, 0, 0); k.restore(); }
