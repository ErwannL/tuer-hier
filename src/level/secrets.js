// Quinze secrets à l'Institut, douze ailleurs (caches.js) : où ils sont, à quelles époques, ce qu'ils disent. L'histoire reste celle de story.js : la cible, c'est toi avant l'inscription ;
// les textes le laissent deviner sans le dire. Identifiants gardés dans `save.seen` (préfixe « sec- »), à côté des enregistreurs.
import * as THREE from 'three';
import { Kit, pol, RAD } from './builder.js'; import { FORMES } from './props/trouvailles.js';
import { GAL, CH } from './secrets-lieux.js'; import { OBJETS, auSol } from './caches.js';
const N = 'nuit', C = 'crepuscule', Z = 'zenith', H = 'neige', A = 'aube', TOUT = [N, C, Z, H, A];
const P = (R, a, y) => { const [x, z] = pol(R, a); return [x, y, z]; }, G = (R, a, h) => { const [x, z] = pol(R, a); return [GAL.cx + x, GAL.y + h, GAL.cz + z]; };
const K = (x, y, z) => { const [cx, cz] = pol(41, CH.a), a = -CH.a * RAD, c = Math.cos(a), s = Math.sin(a); return [cx + c * x + s * z, 20.02 + y, cz - s * x + c * z]; };
export const SECRETS = [
  { id: 'sec-registre', forme: 'carnet', eres: TOUT, at: P(5.9, 180, 20.8), yaw: 3, titre: 'Registre du Noyau', texte: '23 h 41 est déjà écrit à la page de demain. Et à celle d’après.' },
  { id: 'sec-badge', forme: 'badge', eres: [Z, H], at: [P(5.9, 180, 20.8)[0] + .45, 20.8, 5.75], yaw: .4, titre: 'Badge zéro', texte: 'Accès à toutes les portes. À la place du nom : volontaire 0.' },
  { id: 'sec-carnet', forme: 'carnet', eres: TOUT, at: K(-1.5, .775, -1.42), yaw: .8, titre: 'Carnet de la chambre 0', texte: 'Jour 1. On me demande de porter le masque. Je ne vois pas pourquoi je dirais non.' },
  { id: 'sec-photo', forme: 'papier', eres: [N, C], at: K(-3, .02, 1.2), yaw: 1.2, titre: 'Photo grattée', texte: 'Deux hommes sur la terrasse. Nils sourit. L’autre visage a été gratté, avec soin.' },
  { id: 'sec-masque', forme: 'masque', eres: [A], at: K(2.35, .58, -1.7), yaw: .5, titre: 'Masque neuf', texte: 'Encore dans son papier. Tu l’essaies sans réfléchir. Il est à ta taille.' },
  { id: 'sec-veilleur', forme: 'carnet', eres: TOUT, at: G(59.08, 16.85, .8), yaw: .3, titre: 'Cahier du veilleur', texte: '22 h 10, un homme court sur la voûte. 22 h 10, le même, un peu devant.' },
  { id: 'sec-thermos', forme: 'thermos', eres: [C, H], at: G(61.15, 27.9, .71), yaw: 0, titre: 'Thermos marqué N', texte: 'Encore chaud. Nils jure qu’il n’est jamais descendu sous le barrage.' },
  { id: 'sec-billet', forme: 'papier', eres: [H, A], at: [-.6, 1.4, 189.6], yaw: .5, titre: 'Billet de bateau', texte: 'Un aller simple, payé par l’Institut. Personne n’a demandé le retour.' },
  { id: 'sec-couteau', forme: 'couteau', eres: [Z, H], at: [-181.4, null, 44.6], yaw: 2, titre: 'Couteau de la cabane', texte: 'Un trait par semaine dans le rondin. Quelqu’un comptait aussi dehors.' },
  { id: 'sec-jumelles', forme: 'jumelles', eres: [N, C, Z], at: [40.2, 54.62, -161.6], yaw: 2.9, titre: 'Jumelles de la crête', texte: 'Réglées sur la terrasse. Tu n’as pas besoin d’y toucher : elles sont à ta vue.' },
  { id: 'sec-craie', forme: 'craie', eres: TOUT, at: null, yaw: 0, titre: 'Bout de craie', texte: 'Des flèches au mur, tracées de la main gauche. Elles mènent toutes au centre.' },
  { id: 'sec-vol', forme: 'papier', eres: TOUT, at: [146.6, 16.86, 107.6], yaw: .9, titre: 'Plan de vol', texte: 'Un passager, sans nom. Pour le poids, on a écrit le tien, au kilo près.' },
  { id: 'sec-montre', forme: 'montre', eres: [N, C], at: [104, null, 4], yaw: 0, titre: 'Montre arrêtée', texte: '23 h 41. Elle repart quand tu la prends, et s’arrête quand tu l’écoutes.' },
  { id: 'sec-brassard', forme: 'papier', eres: [N, C, Z], at: [-62, null, 88], yaw: 2, titre: 'Fiche de soins', texte: 'Paume gauche recousue. Patient calme. Il a demandé l’heure trois fois.' },
  { id: 'sec-lettre', forme: 'papier', eres: [Z, H, A], at: P(39, 57, 35.34), yaw: 1, titre: 'Lettre jamais postée', texte: 'Si je ne me souviens de rien, dites-moi que j’ai dit oui.' },
  ...OBJETS,
];

// ---------- objets : une forme par genre (props/trouvailles.js), quelques matières du site ----------
const E0 = { era: 'aube', decay: 0, seed: 3, H: () => 0 };
function objet(s, M, g) { const k = new Kit(E0); k.zone('secret'); k.inside(() => FORMES[s.forme](k, s)); const o = new THREE.Group(); for (const b of k.buckets.values()) { const m = new THREE.Mesh(b.geometry(), M[b.mat]); m.receiveShadow = b.mat !== 'decal'; m.renderOrder = b.mat === 'decal' ? 1 : 0; m.name = s.id; o.add(m); } o.name = s.id; g.add(o); return o; }

/** Objets posés dans le niveau. poser(ère, trouvés) ; prendre(id) ; update(caméra) : on ne dessine que ce qui est proche. */
export function createSecrets(group, M, H0) {
  const g = new THREE.Group(); g.name = 'secrets'; group.add(g); const ring = new THREE.TorusGeometry(.17, .006, 4, 28).rotateX(Math.PI / 2); { const n = ring.attributes.position.count, c = new Float32Array(n * 4); for (let i = 0; i < n; i++) c.set([.42, .84, 1, 1], i * 4); ring.setAttribute('color', new THREE.BufferAttribute(c, 4)); }
  const L = SECRETS.map(s => { const m = objet(s, M, g), h = new THREE.Mesh(ring, M.led), p = [...lieu(s, H0(s))]; m.position.set(...p); m.rotation.y = s.yaw; m.scale.setScalar(1.15); h.position.set(p[0], p[1] + .012, p[2]); h.name = s.id; m.visible = h.visible = false; g.add(h); return { ...s, pos: p, m, h, la: false }; });
  return { liste: L, poser(era, trouves) { for (const s of L) s.la = s.eres.includes(era) && !trouves.includes(s.id); }, prendre(id) { const s = L.find(s => s.id === id); if (s) s.la = s.m.visible = s.h.visible = false; },
    update(x, y, z, t) { for (const s of L) { const d = s.la ? (s.pos[0] - x) ** 2 + (s.pos[1] - y) ** 2 + (s.pos[2] - z) ** 2 : 1e9; s.m.visible = d < 1200; s.h.visible = d < 900; if (s.h.visible) s.h.scale.setScalar(1 + .12 * Math.sin(t * 2.2 + s.pos[0])); } },
    dispose() { for (const s of L) for (const m of s.m.children) m.geometry.dispose(); ring.dispose(); } };
}
/** Position au sol ; H0 : hauteur du terrain, pour ceux qui sont posés dehors. */
export function lieu(s, H0) { if (s.p) return [s.p[0], auSol(s.site, H0)(s.p[0], s.p[2]) + s.p[1], s.p[2]]; const [x, y, z] = s.at ?? CRAIE; return [x, y ?? H0(x, z), z]; }
const CRAIE = [-88, 14.05, -106];
