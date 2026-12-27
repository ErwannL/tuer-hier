// Repères des deux nouveaux sites, lus par les situations de l'acte II. Données pures : si le bâti bouge, c'est ici, et seulement ici, qu'on recale.
// [x, z] : posé sur le relief du site ; [x, y, z] : hauteur imposée (toit, quai, pont).
export const VILLE_R = {
  /** De l'embarcadère au banc de la place : avenue du Lac, trottoir sud du boulevard (pas sur la voie du tram), ruelle de la Verrerie. Il se retourne aux rangs `regards`. */
  soir: [[7, 200], [7, 176], [7, 152], [7, 132.4], [41, 132.4], [42.5, 98], [42.5, 66], [40, 36], [26, 26], [14.8, 15.6]], regards: [1, 2, 4, 6],
  banc: [14, 14],
  /** Tour en voiture par les grandes rues (boucle) ; feux : rangs où il s'arrête. Il part loin de la voie rapide : sinon on le tirait du point d'insertion. */
  circuit: [[1.6, -64], [1.6, -112], [112, -110.2], [214, -112], [214, -1.4], [160, -.7], [112, -.7], [30, -.7], [0, -26]], feux: [1, 2, 6],
  /** Le kiosque où Varga s'éloigne téléphoner. */
  abri: [-6, 12], cabine: [-6, 28],
  /** Perchoirs du tireur, sur les toits qui bordent la place. */
  toits: [[-40, 27.42, -26], [40, 27.42, -24], [40, 27.42, 24], [-40, 27.42, 24]],
  /** Voie du tram, sur le boulevard ; arrêts : rangs. */
  tram: [[138, 120.25], [46, 120.25], [4, 120.25], [-40, 120.25], [-92, 120.25]], arrets: [1, 2, 3],
  /** Le camion du Noyau : du quai à la route des Cimes, par la rue de l'Est. */
  camion: [[112, 214], [110.2, 122], [110.2, 0], [110.2, -112], [110.2, -203]], ronds: [2],
  /** Les deux hommes de la place. */
  vrai: [[-16, 10], [-4, 16], [10, 12]], faux: [[16, -10], [4, -16], [-10, -12]],
};
export const DESERT_R = {
  /** L'écho au volant : de la piste à la tour. */
  piste: [[-6, -316], [-15, -279], [-14, -264], [-12, -69], [-5, -62], [3, -34], [7, -26]],
  /** Citernes de gazole, sur sa ronde. */
  citernes: [[14, 20], [28, 6], [22, -18], [-4, -26], [-22, -8]], ronde: [[10, 16], [24, 4], [18, -14], [-2, -21], [-17, -6], [-12, 12]],
  /** Bâches tendues : le seul endroit où il est à l'ombre. */
  baches: [[24, 6], [0, -26], [-24, 4]],
  /** Le prototype : centre et rayon de la tour, hauteur du cœur. */
  tour: { x: 0, z: 0, y: 11, r: 11 }, essai: [[18, 14], [26, 0], [18, -14]],
  /** Fuite à moto devant la tempête. */
  moto: [[40, 52], [-51, 50], [-57, 31], [-68, -14], [-58, -34], [-56, -44], [-42, -68], [11, -67], [20, -60], [64, -12], [68, -10], [54, 13]], front: { de: [0, 345], vers: [0, -1], v: 5, t0: 5, fin: 268 },
  /** Mâts du radar : on s'y branche pour voir à travers le sable. */
  mats: [[154, -240], [112, -158], [46, -118]],
};
