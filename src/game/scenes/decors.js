// Accessoires des scènes de l'acte II, dans le repère [x, y, z, ry]. Mêmes matières que le niveau, aucune lampe de plus.
import { C } from '../../level/parts.js'; import { camion } from '../../level/props/vehicules.js'; import { malle } from '../../level/props/objets.js'; import { bancPublic } from '../../sites/ville/mobilier.js'; import { FORMES } from '../missions/objets.js'; import { photo as tirage, colis as colisKraft } from '../../level/props/papiers.js';
import { table, lampe, mug, formulaire, formulaireSigne, feuilleBlanche, stylo, chaiseFine, radio } from '../../level/props/bureautique.js'; import { atelier, fenetre, seuil, zero, ondulee, miroir, fond, pas, sac } from './plateaux.js';
/** 0417 au pochoir, `h` de haut, lu face à +z, base à y = 0. fond : teinte de la portière, repeinte autour du numéro (l'ancienne marque reste dessous). */
const chiffres = (k, h) => k.imprime('numero0417', 0, h / 2, 0, h * 2.93, h, { debout: true, off: .0012 });
/** f(k) sans l'autocollant `nom` : le pochoir 0417 prend la place du logo, jamais par-dessus. */
function sans(k, nom, f) { const d = k.decal; k.decal = (n, ...a) => n === nom ? undefined : d.call(k, n, ...a); try { f(k); } finally { delete k.decal; } }
export const DECORS = {
  banc: k => bancPublic(k, 0, 0, 0, 0), tram: FORMES.tram, tramPortes: FORMES.tramPortes, parapluie: FORMES.parapluie, bache: FORMES.bache,
  /** Une photo : du soleil, un camion, une femme. On ne voit pas mieux que ça. */
  photo(k) { tirage(k); },
  /** Paquet de papier brun, ficelle, un timbre du désert. */
  colis(k) { colisKraft(k); },
  /** Le camion : portière 0417, phares éteints. Avant vers +z. */
  camion(k) { camion(k, { col: [.36, .33, .20], charge: 1, fin: 1, num: '0417' }); },
  camionPhares(k) { camion(k, { col: [.36, .33, .20], charge: 1, fin: 1, num: '0417', phares: 1 }); },
  /** Pancarte de l'essai : 13 h 41 ne s'écrit pas en sept segments d'ici, le numéro suffit. */
  caisse(k) { sans(k, 'noyau', () => malle(k, 0, 0, 0, .8, .45, .5, 0, [.34, .30, .2])); k.at(0, .30, .252, 0, () => chiffres(k, .105)); k.imprime('etiqCaisse', .235, .13, .252, .15, undefined, { debout: true, off: .001 }); },
  /** Le bureau de Varga et sa lampe (abat-jour vers le visiteur). */
  bureau(k) { table(k); k.at(-.72, .765, .2, 0, () => lampe(k, { gain: 1 })); },
  bureauNu: k => table(k), // la caméra est à la place de la lampe
  chaise: k => chaiseFine(k, { q: 2 }), formulaire: k => formulaire(k), formulaireSigne, feuilleBlanche, stylo,
  /** Tasse de la cantine ; cafeBanc : la même, sans sa cuillère. */
  cafe: k => mug(k, { cuil: 1, marque: 1 }), cafeBanc: k => mug(k),
  /** L'atelier de Nils, le poste seul, la radio de la fréquence zéro sur sa caisse. */
  atelier, poste: k => radio(k), zero(k) { malle(k, 0, 0, 0, .9, .52, .55, 0, [.30, .26, .16]); zero(k); },
  /** Un seuil de la ville ; la baraque d'Irène et sa pièce éclairée. */
  seuil, fenetre,
  /** Baraquement de tôle autour d'une table : fond et deux retours, pour cacher le bord du monde derrière un gros plan. */
  tole(k) { const c = [.44, .39, .30]; ondulee(k, -1.85, 3.1, 0, 3.1, 0, { col: c, g: 4, pas: 6 }); for (const [x, s] of [[-1.85, -1], [3.1, 1]]) { k.at(x, 0, 2.4, -s * Math.PI / 2, () => ondulee(k, -2.4, 2.4, 0, 3.1, 0, { col: c, g: 6 + s, pas: 5, vis: 6 })); k.box('steel', x - s * .02, 0, .02, .11, 3.1, .11, { col: C.dark }); } for (const x of [0, 1.6]) k.box('steel', x, 0, .035, .06, 3.1, .04, { col: C.dark }); k.box('steel', .625, 2.2, .04, 4.95, .06, .05, { col: C.dark }); },
  /** Cadre sans tain : ce qu'on voit dedans est joué pour de vrai derrière. */
  miroir, fond, pas, sac,
};
