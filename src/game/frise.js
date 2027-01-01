// La frise de la carrière : ce que la sauvegarde sait du chemin parcouru. Aucun affichage ici (src/ui/frise.js dessine).
import { ACTES, CHAPTERS, ENDINGS, LORE } from '../story/story.js';
/** Ordre de haut en bas : toutes les traces en vie, on tire, on pose. */
export const VOIES = ['stable', 'tirer', 'poser'];
/** La frise s'ouvre avec la première fin. */
export const friseOuverte = save => (save?.fins?.length ?? 0) > 0;
/**
 * [{ de, a, ouvert, fini, chapitres: [{ c, ouvert, fini, tuees, abattues, boucles: [boucle|null], bandes: [{ item, trouve }] }], fins: [{ id, voie, vue }] }]
 * tuees : traces abattues dans le chapitre (la course la plus propre de chaque boucle, comme pour la fin), null tant qu'il n'est pas fini. abattues : le plus grand nombre jamais abattu ; les deux voies peuvent donc être vues. Une fin vue vaut un acte fini, même si sa dernière boucle n'a pas laissé de temps (arme posée).
 */
export function frise(save) {
  const vues = save?.fins ?? [], uc = save?.unlocked?.[0] ?? 0, seen = save?.seen ?? [];
  return ACTES.map((A, k) => {
    const fins = VOIES.map(voie => { const id = voie + (k ? '2' : ''); return { id, voie, vue: vues.includes(id), titre: ENDINGS[id].title }; }), fini = fins.some(f => f.vue);
    return { de: A.de, a: A.a, ouvert: uc >= A.de || fini, fini, fins, chapitres: CHAPTERS.slice(A.de, A.a + 1).map((C, i) => {
      const c = A.de + i, b = C.loops.map((_, l) => save?.chapters?.[c]?.loops?.[l] ?? null), done = fini || c < uc;
      return { c, ouvert: done || c <= uc, fini: done, boucles: b, tuees: done ? b.reduce((n, x) => n + (x?.ghostKills ?? 0), 0) : null, abattues: b.reduce((n, x, l) => n + Math.max(x?.ghostKills ?? 0, save?.chapters?.[c]?.abattues?.[l] ?? 0), 0), bandes: LORE.filter(x => x.chapter === c + 1).map(item => ({ item, trouve: seen.includes(item.id) })) };
    }) };
  });
}
/** Boucles d'un chapitre où une trace a été abattue à chaque course gagnée : à refaire sans en toucher une. Numéros de 1 à 4. */
export const aRefaire = c => c.boucles.flatMap((b, k) => b?.ghostKills > 0 ? [k + 1] : []);
/** « la boucle 3 », « les boucles 2 et 4 ». */
export const enBoucles = L => (L.length > 1 ? 'les boucles ' : 'la boucle ') + (L.length > 1 ? L.slice(0, -1).join(', ') + ' et ' + L.at(-1) : L[0]);
/** L'acte a-t-il déjà une fin ? Sa dernière boucle est alors finie, même sans temps. */
export const acteFini = (save, acte) => (save?.fins ?? []).some(f => f.endsWith('2') === !!acte);
/** Ce qu'il reste à voir, en nombres. */
export const compteFrise = save => ({ fins: save?.fins?.length ?? 0, surFins: Object.keys(ENDINGS).length, bandes: LORE.filter(x => save?.seen?.includes(x.id)).length, surBandes: LORE.length });
/** Carrière finie : ce qui reste vraiment, et où. chapitre : le premier où il manque un enregistrement, sinon null (la dernière boucle se rejoue). */
export function reste(save) {
  const n = compteFrise(save), f = n.surFins - n.fins, b = n.surBandes - n.bandes; if (f > 0) return { texte: f > 1 ? `Il reste ${f} fins à voir` : 'Il reste une fin à voir', chapitre: null };
  const x = LORE.find(x => !save?.seen?.includes(x.id)); return x ? { texte: `Toutes les fins vues. Il reste ${b} enregistrement${b > 1 ? 's' : ''} à trouver`, chapitre: x.chapter - 1 } : { texte: 'Tout est trouvé. Rejoue la dernière boucle', chapitre: null };
}
