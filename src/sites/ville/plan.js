// Plan de la VILLE BASSE : données pures, lues aussi par le serveur (aucun import de three). Cœur du site (cible) autour de l'origine.
import { PATES } from './trame.js';
export const VILLE = {
  site: { id: 'ville', name: 'Ville basse', size: 640, waterY: 0, killY: -16, coeur: { r: 40 }, lac: { x: 0, z: 640, rx: 2000, rz: 402 }, pates: PATES },
  eras: {
    averse: { site: 'ville', name: 'J−1096, 22 h 15', label: 'L’averse', time: 'night', weather: 'storm', decay: .35 },
    soir: { site: 'ville', name: 'J−1461, 19 h 40', label: 'Heure dorée', time: 'dusk', weather: 'clear', decay: .1 },
  },
  /** Points d'insertion (pieds du joueur). Les identifiants sont figés : la carrière s'en sert. Les positions suivent le bâti. */
  spawns: {
    embarcadere: { name: 'Embarcadère', pos: [0, 2.03, 252], yaw: 0.0 },
    toits: { name: 'Toits du quartier haut', pos: [-151, 30.69, -96], yaw: -2.11 },
    metro: { name: 'Station de métro', pos: [-133, -6.93, 119], yaw: -1.57 },
    chantier: { name: 'Chantier de la grue', pos: [135, 15.16, -126], yaw: 2.36 },
    depot: { name: 'Dépôt des trams', pos: [156, 8.17, 58], yaw: 1.3 },
    clocher: { name: 'Clocher', pos: [-59.6, 47.65, -190.9], yaw: -1.57 },
    rocade: { name: 'Voie rapide', pos: [249, 17.72, -25], yaw: 1.68 },
    halles: { name: 'Halles', pos: [-190, 8.17, 44], yaw: -1.57 },
  },
  /** Ronde de la cible par époque (boucle fermée, à moins de 40 m de l'origine). */
  routes: {
    averse: [{ p: [0, 8.14, 12.4], wait: 3 }, { p: [9, 8.14, 9], wait: 1.5 }, { p: [13, 8.14, 0], wait: 3 }, { p: [9, 8.14, -9], wait: 1 }, { p: [0, 8.14, -13], wait: 3 }, { p: [-9, 8.14, -9], wait: 1.5 }, { p: [-13.4, 8.14, 0], wait: 2.5 }, { p: [-9, 8.14, 9], wait: 1 }],
    soir: [{ p: [-10, 8.14, -20.6], wait: 5 }, { p: [-14.3, 8.14, -13], wait: 1 }, { p: [-14.2, 8.14, 3], wait: 2 }, { p: [-11, 8.14, 14.2], wait: 0 }, { p: [-3, 8.14, 14.3], wait: 3 }, { p: [7, 8.14, 14.2], wait: 1.5 }, { p: [12.8, 8.14, 13.2], wait: 0 }, { p: [14.2, 8.14, 4], wait: 2 }, { p: [7, 8.14, -14], wait: 3 }],
  },
  /** Meilleur trajet connu (s). */
  par: { embarcadere: 26.3, toits: 21.7, metro: 22.8, chantier: 21.8, depot: 17.9, clocher: 23.1, rocade: 26.7, halles: 20.6 },
  /** Véhicules garés (données pures ; voir docs/CONTRATS.md). */
  vehicules: [
    { id: 'ville-1', type: 'berline', pos: [13, 2, 217.4], yaw: 1.57 },
    { id: 'ville-2', type: 'moto', pos: [250.4, 17.41, -17], yaw: 3.14 },
    { id: 'ville-3', type: '4x4', pos: [141, 8.14, 25], yaw: 0 },
    { id: 'ville-4', type: 'camion', pos: [-181, 8.16, 46.4], yaw: -1.57 },
    { id: 'ville-5', type: 'moto', pos: [-92, 5.6, 117], yaw: -1.57 },
    { id: 'ville-6', type: 'moto', pos: [-52, 24.13, -201.9], yaw: -1.57 },
    { id: 'ville-7', type: '4x4', pos: [128.6, 13.58, -114], yaw: 1.57 },
    { id: 'ville-8', type: 'berline', pos: [-141, 13.21, -110.4], yaw: -1.57 },
  ],
};
