// Ce qui cède sous un véhicule : données pures.
// tenue : impulsion (kg·m/s) qu'il faut pour arracher l'objet. Repères : camion de 7 t au pas 16 000, à 30 km/h 58 000 ; berline à 30 km/h 10 000, à 70 km/h 24 000 ; moto à 50 km/h 2 900.
// masse : kg emportés, c'est ce qui freine l'engin. mode :
//   'tombe'  poteau, panneau : cassé au pied, il bascule d'un bloc ;       'vole'   objet posé : projeté d'un bloc ;
//   'eclate' caisse, clôture, muret : part en morceaux (les siens s'il en a au moins quatre, sinon des gravats) ;
//   'pousse' voiture garée, benne : trop lourd pour voler, il est poussé et reste un obstacle ;   'arbre'  bascule autour de sa souche.
// mat : bruit et poussière ('metal' 'wood' 'concrete' 'rock' 'glass' 'plante' 'tissu').
export const GENRES = {
  chaise: { tenue: 40, masse: 6, mode: 'vole', mat: 'wood' }, table: { tenue: 120, masse: 22, mode: 'vole', mat: 'wood' }, banc: { tenue: 900, masse: 70, mode: 'eclate', mat: 'wood' },
  poubelle: { tenue: 120, masse: 18, mode: 'vole', mat: 'metal' }, cone: { tenue: 10, masse: 3, mode: 'vole', mat: 'tissu' }, bac: { tenue: 700, masse: 120, mode: 'eclate', mat: 'concrete' }, velo: { tenue: 60, masse: 15, mode: 'vole', mat: 'metal' },
  caisse: { tenue: 260, masse: 35, mode: 'eclate', mat: 'wood' }, palette: { tenue: 150, masse: 25, mode: 'eclate', mat: 'wood' }, carton: { tenue: 20, masse: 5, mode: 'vole', mat: 'tissu' }, sacs: { tenue: 900, masse: 160, mode: 'eclate', mat: 'tissu' },
  baril: { tenue: 220, masse: 40, mode: 'vole', mat: 'metal' }, coffret: { tenue: 900, masse: 60, mode: 'vole', mat: 'metal' }, etagere: { tenue: 350, masse: 60, mode: 'eclate', mat: 'metal' }, bureau: { tenue: 300, masse: 50, mode: 'eclate', mat: 'wood' },
  panneau: { tenue: 450, masse: 22, mode: 'tombe', mat: 'metal' }, potelet: { tenue: 1100, masse: 30, mode: 'tombe', mat: 'metal' }, borne: { tenue: 7000, masse: 260, mode: 'tombe', mat: 'concrete' }, boite: { tenue: 900, masse: 70, mode: 'tombe', mat: 'metal' },
  lampadaire: { tenue: 6000, masse: 190, mode: 'tombe', mat: 'metal' }, poteau: { tenue: 7000, masse: 260, mode: 'tombe', mat: 'wood' }, mat: { tenue: 5000, masse: 160, mode: 'tombe', mat: 'metal' },
  barriere: { tenue: 380, masse: 35, mode: 'vole', mat: 'metal' }, grillage: { tenue: 900, masse: 45, mode: 'eclate', mat: 'metal' }, portail: { tenue: 2600, masse: 130, mode: 'vole', mat: 'metal' }, cloture: { tenue: 700, masse: 45, mode: 'eclate', mat: 'wood' },
  gardecorps: { tenue: 1800, masse: 60, mode: 'eclate', mat: 'metal' }, glissiere: { tenue: 9000, masse: 150, mode: 'tombe', mat: 'metal' }, separateur: { tenue: 12000, masse: 1400, mode: 'pousse', mat: 'concrete' },
  muret: { tenue: 11000, masse: 700, mode: 'eclate', mat: 'concrete' }, mur: { tenue: 24000, masse: 1800, mode: 'eclate', mat: 'concrete' }, cloison: { tenue: 1800, masse: 120, mode: 'eclate', mat: 'wood' },
  vitrine: { tenue: 300, masse: 40, mode: 'eclate', mat: 'glass' }, abri: { tenue: 4500, masse: 320, mode: 'eclate', mat: 'glass' }, kiosque: { tenue: 8000, masse: 800, mode: 'eclate', mat: 'metal' }, cabane: { tenue: 9000, masse: 900, mode: 'eclate', mat: 'wood' }, tente: { tenue: 300, masse: 40, mode: 'vole', mat: 'tissu' },
  echafaudage: { tenue: 3000, masse: 260, mode: 'eclate', mat: 'metal' }, tuyau: { tenue: 4000, masse: 220, mode: 'vole', mat: 'metal' }, machine: { tenue: 9000, masse: 900, mode: 'pousse', mat: 'metal' }, generateur: { tenue: 5000, masse: 600, mode: 'pousse', mat: 'metal' },
  voiture: { tenue: 900, masse: 1050, mode: 'pousse', mat: 'metal' }, epave: { tenue: 900, masse: 850, mode: 'pousse', mat: 'metal' }, benne: { tenue: 4000, masse: 2200, mode: 'pousse', mat: 'metal' }, remorque: { tenue: 2500, masse: 1600, mode: 'pousse', mat: 'metal' }, bobine: { tenue: 700, masse: 180, mode: 'vole', mat: 'wood' },
  arbuste: { tenue: 500, masse: 60, mode: 'arbre', mat: 'plante' }, arbre: { tenue: 16000, masse: 700, mode: 'arbre', mat: 'wood' }, cactus: { tenue: 2600, masse: 260, mode: 'arbre', mat: 'plante' },
};
/** Part de la tenue au-dessous de laquelle une explosion n'arrache pas l'objet : force d'un fût au contact. */
export const SOUFFLE = 5200;
