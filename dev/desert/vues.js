// x, y (+h : au-dessus du sol), z, cap (°, positif à gauche), site (°), champ
export const VUES = {
  haut: [-300, 190, 330, -42, -28], coeurloin: [0, '+1.7', 120, 0, 4],
  /* tour du joueur (0.7) : hauteur d'yeux, 14 points avec les 8 départs (piste, cimetiere, canyon, relais, radar, hangars, forage, convoi) */
  cour: [0, 1.7, 22, 0, 4], coeurest: [30, 1.7, 14, 40, 3], gorge: [-134, '+1.7', 172, -35, 6], gorgenord: [-106, '+1.7', 130, 10, 6], tarmac: [165, '+1.7', -20, 20, 2], tourctl: [30, '+1.7', -130, -35, 5],
};
export const TOUR = 'piste,cimetiere,canyon,relais,radar,hangars,forage,convoi,cour,coeurest,gorge,gorgenord,tarmac,tourctl'.split(',');
