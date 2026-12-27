// Plan du SITE 12 (désert) : données pures, lues aussi par le serveur (aucun import de three). Cœur du site (cible) autour de l'origine.
export const DESERT = {
  site: { id: 'desert', name: 'Site 12', size: 800, grille: 480, waterY: -60, killY: -40, coeur: { r: 40 }, courbes: 6,
    rues: 'M40 -174L83 -163L125 -159L169 -160L214 -157L253 -140L281 -106L295 -64L302 -20L302 24L297 68L291 112L291 155L283 198L263 238L230 268L192 291L151 306L108 312L65 306L25 287L-14 268L-56 255L-100 256L-144 262L-188 268L-232 258L-269 236L-293 200L-300 156L-298 113L-293 69L-288 24L-288 -19L-290 -64L-293 -109L-288 -153L-269 -193L-232 -212L-186 -216L-143 -207L-100 -195L-58 -184L-14 -177L31 -175ZM70 311L58 281L49 246L44 212L41 178L39 145L34 112L23 80L11 46L10 44M122 -36L113 -34L100 -31L88 -27L77 -21L67 -16L55 -11L44 -7L42 -6M0 -128L13 -127L31 -125L48 -122L64 -118L79 -113L94 -107L112 -101L126 -97L128 -96M240 132L219 115L192 96L163 86L135 76L107 64L79 51L52 37L36 26M-160 -112L-145 -102L-127 -89L-111 -77L-94 -65L-79 -51L-65 -38L-47 -24L-40 -18M120 -162L143 -168L171 -173L195 -182L209 -203L212 -229L202 -253L182 -265L161 -249L160 -248M0 -112L0 -106L0 -98L0 -89L0 -80L0 -72L0 -62L0 -53L0 -46L0 -44M-68 58L-65 55L-60 51L-56 46L-51 41L-47 36L-42 31L-39 27L-38 26M0 -350L0 -112' },
  eras: {
    sables: { site: 'desert', name: 'J−5110, 13 h 30', label: 'Plein désert', time: 'noon', weather: 'sec', decay: .3 },
    tempete: { site: 'desert', name: 'J−5111, 18 h 50', label: 'Tempête de sable', time: 'dusk', weather: 'sable', decay: .22 },
  },
  /** Scène de fin (époque tempete) : cour ronde au sud de la tour prototype, murs courbes à l'ouest et au sud (abri du vent), fente dans l'axe du soleil couchant. pos : centre, au sol ; yaw : regard vers la tour (nord) ; r : rayon dégagé. */
  fin: { pos: [0, 0.05, 27], yaw: 0, r: 14 },
  /** Points d'insertion (pieds du joueur). Les identifiants sont figés : la carrière s'en sert. Les positions suivent le bâti. */
  spawns: {
    piste: { name: 'Bout de piste', pos: [0, 0.1, -329], yaw: 3.14 },
    cimetiere: { name: 'Cimetière d’avions', pos: [-245, 1.6, -130], yaw: -2.05 },
    canyon: { name: 'Fond du canyon', pos: [-186, -15.95, 190], yaw: -1.35 },
    relais: { name: 'Station-service', pos: [255, 2.1, 132], yaw: 1.08 },
    radar: { name: 'Butte du radar', pos: [152, 24.1, -221], yaw: 2.55 },
    hangars: { name: 'Hangars', pos: [226, 0.1, -62], yaw: 1.57 },
    forage: { name: 'Forage', pos: [-52, 3.1, 288], yaw: -0.2 },
    convoi: { name: 'Convoi en panne', pos: [74, 0.8, 302], yaw: 0.4 },
  },
  /** Ronde de la cible par époque (boucle fermée, à moins de 40 m de l'origine). */
  routes: {
    sables: [{ p: [3, 0.05, 14], wait: 4 }, { p: [14, 0.05, 10], wait: 0 }, { p: [21, 0.05, -2], wait: 3 }, { p: [13, 0.05, -13], wait: 0 }, { p: [0, 0.05, -17], wait: 4 }, { p: [13, 0.05, -13], wait: 0 }, { p: [21, 0.05, -2], wait: 1 }, { p: [14, 0.05, 10], wait: 0 }],
    tempete: [{ p: [0, 0.05, 22], wait: 3 }, { p: [15, 0.05, 13], wait: 0 }, { p: [21, 0.05, -4], wait: 2 }, { p: [9, 0.05, -17], wait: 1 }, { p: [-10, 0.05, -15], wait: 3 }, { p: [-19, 0.05, -8], wait: 0 }, { p: [-19, 0.05, 6], wait: 2 }, { p: [-10, 0.05, 11.5], wait: 0 }],
  },
  /** Meilleur trajet connu (s). */
  par: { piste: 32.3, cimetiere: 28, canyon: 27.5, relais: 29.4, radar: 31.3, hangars: 25.9, forage: 30.4, convoi: 31.7 },
  /** Véhicules garés (données pures ; voir docs/CONTRATS.md). */
  vehicules: [
    { id: 'desert-1', type: '4x4', pos: [4.6, 0.1, -321], yaw: 3.14 },
    { id: 'desert-2', type: 'moto', pos: [-239, 1.6, -124], yaw: -2.05 },
    { id: 'desert-3', type: 'moto', pos: [-180, -15.8, 187], yaw: -1.35 },
    { id: 'desert-4', type: 'berline', pos: [250, 2.05, 124.5], yaw: .32 },
    { id: 'desert-5', type: '4x4', pos: [166, 24.1, -250], yaw: -1.6 },
    { id: 'desert-6', type: '4x4', pos: [190, 0.1, -62], yaw: 1.57 },
    { id: 'desert-7', type: 'camion', pos: [-40, 3.1, 283], yaw: -0.75 },
    { id: 'desert-11', type: '4x4', pos: [-46, 3.1, 276.5], yaw: -0.8, eras: ['tempete'] },
    { id: 'desert-8', type: 'camion', pos: [84, 1.05, 311], yaw: 1.4 },
    { id: 'desert-9', type: 'moto', pos: [47, -0.1, 184], yaw: 0.1 },
    { id: 'desert-10', type: 'berline', pos: [-292, 3.35, 40], yaw: 0 },
  ],
};
