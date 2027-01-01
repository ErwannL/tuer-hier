// Enrôlement : une épreuve courte par arme et par outil, sur l'esplanade du Hangar 7 (sol plat à y = 12, vérifié par relevé du relief).
// L : étapes à l'écran ; {action} devient la vraie touche, le vrai bouton ou le bouton tactile. limite : secondes pour être « apte ».
const Y = 12.05, SUD = 147.5;
/** Point de départ commun : le bout ouest de la bande sud, regard vers l'est. */
const DEPART = { pos: [88, Y, SUD], yaw: -Math.PI / 2 };
/** Une cible : [x, z], { p: [x, z], arme } qui n'accepte qu'une arme, ou { a, b, T } qui va et vient de a à b en T secondes.
 *  barres : portiques à passer en glissant ; blocs : [x, hauteur] où se hisser. */
export const EPREUVES = [
  { id: 'corps', nom: 'Courir et sauter', sigle: 'Bouger', dit: 'Avant l’arme, les jambes. Un agent arrêté est un agent mort.', limite: 60, armes: ['carabine'], depart: DEPART,
    L: ['Cours jusqu’au cercle', '{jump}, puis encore {jump} en l’air : double saut', '{dash} : un élan, même en l’air', 'À l’arrêt, {crouch} : tu t’accroupis'], but: [106, SUD] },
  { id: 'glisse', nom: 'Glissade', sigle: 'Dessous', dit: 'Une porte à moitié fermée, c’est une porte ouverte.', limite: 45, armes: ['carabine'], depart: DEPART,
    L: ['Cours vers la barrière, puis {crouch} : tu glisses dessous', 'Encore deux : relance ta course entre chaque', 'Rejoins le cercle'], barres: [[104, SUD], [117, SUD], [130, SUD]], but: [140, SUD] },
  { id: 'grimpe', nom: 'Escalade', sigle: 'Se hisser', dit: 'Trop haut pour sauter ? Saute quand même. Les mains feront le reste.', limite: 45, armes: ['carabine'], depart: DEPART,
    L: ['Cours vers le bloc et {jump} : garde {forward}, tu te hisses', 'Pareil sur le deuxième, puis le troisième', 'Rejoins le cercle, tout en haut'], blocs: [[100, 2], [103.2, 4], [106.4, 6]], but: [106.4, SUD, 18] },
  { id: 'mur', nom: 'Course sur les murs', sigle: 'Murs', dit: 'Un mur, c’est un sol qui s’est levé. Il faut juste arriver assez vite.', limite: 75, armes: ['carabine'], depart: { pos: [115, Y, 143.4], yaw: -1.47 },
    L: ['Cours le long du Hangar, tout près du mur', '{jump} en gardant {forward} : tu cours sur le mur, 8 mètres', 'Sur le mur, {jump} : tu sautes plus loin'] },
  { id: 'carabine', nom: 'Carabine K-9', sigle: 'Tir', dit: 'Ton arme de base. Elle monte quand tu gardes le doigt : tire court.', limite: 40, armes: ['carabine'], depart: DEPART,
    L: ['{aim} pour viser, {fire} pour tirer', 'Abats les six cibles', 'Chargeur vide : {reload}'], cibles: [[104, 145], [110, 150], [118, 147], [124, 144.5], [132, 150], [138, 147]], suite: false },
  { id: 'pistolet', nom: 'Pistolet Écho', sigle: 'Précision', dit: 'Il ne fait pas de bruit. À une condition : une balle, une tête.', limite: 40, armes: ['pistolet'], depart: DEPART, tete: 'Seule la tête compte',
    L: ['Vise la tête', 'Quatre cibles, quatre têtes'], cibles: [[100, 146], [104, 150], [109, 144.5], [114, 148]], suite: false },
  { id: 'rail', nom: 'Fusil à rail Minuit', sigle: 'Perforation', dit: 'Quatre balles, et chacune traverse. Ne tire pas sur une cible : tire sur une ligne.', limite: 60, armes: ['rail'], depart: DEPART, ligne: 'Aligne deux cibles : une seule balle pour les deux',
    L: ['{aim} : la lunette', 'Déplace-toi pour aligner deux cibles', 'Une balle, deux cibles, deux fois'], cibles: [[122, 145.5], [136, 144], [128, 150], [146, 151]], suite: false },
  { id: 'lame', nom: 'Lame', sigle: 'Contact', dit: 'Quand tu entends leur souffle, tu es à la bonne distance.', limite: 30, armes: ['lame'], depart: DEPART,
    L: ['Approche-toi, puis {melee}', 'Cinq cibles à la lame'], cibles: [[96, 146], [101, 150], [106, 145], [112, 149.5], [117, 146]], suite: false },
  { id: 'arsenal', nom: 'Changer d’arme', sigle: 'Arsenal', dit: 'Chaque porte a sa clé. Tu en portes quatre.', limite: 60, armes: ['carabine', 'pistolet', 'rail', 'lame'], depart: DEPART,
    L: ['{weapon1}, {weapon2}, {weapon3} ou {next} : change d’arme', 'Chaque cible veut son arme : c’est écrit dessus'], cibles: [{ p: [102, 146], arme: 'lame' }, { p: [112, 150], arme: 'pistolet' }, { p: [122, 145], arme: 'carabine' }, { p: [136, 149], arme: 'rail' }], suite: false },
  { id: 'stase', nom: 'Grenade stase', sigle: 'Stase', dit: 'Elle ne tue personne. Elle arrête le temps de ceux qui sont trop près.', limite: 75, armes: ['carabine', 'grenade'], depart: DEPART, fige: 'Trop vive : fige-la d’abord avec la stase',
    L: ['{grenade} : lance la stase au milieu de sa course', 'Abats-la tant qu’elle est figée', 'Deux cibles'], cibles: [{ a: [104, 144], b: [104, 151.5], T: 1.5 }, { a: [112, 151.5], b: [112, 144], T: 1.5 }], suite: false },
  { id: 'focus', nom: 'Focus', sigle: 'Focus', dit: 'Le monde ralentit, pas toi. Ça ne dure pas : choisis ton moment.', limite: 75, armes: ['carabine'], depart: DEPART, focus: 'Garde le focus actif pour la toucher',
    L: ['Garde {focus} : le monde ralentit', 'Abats trois cibles pendant le focus'], cibles: [{ a: [106, 144], b: [106, 151.5], T: 1.1 }, { a: [114, 151.5], b: [114, 144], T: 1 }, { a: [122, 144], b: [122, 151.5], T: 1.2 }], suite: false },
  { id: 'grappin', nom: 'Grappin', sigle: 'Hauteur', dit: 'Dix mètres de tôle. Les gardes prennent l’escalier. Pas toi.', limite: 60, armes: ['carabine'], depart: { pos: [112, Y, 150], yaw: 0 },
    L: ['{grapple} : prends le grappin en main', 'Vise le mur ou le toit du Hangar, puis {fire} : il t’y monte', 'Rejoins le cercle sur le toit'], but: [112, 135, 22.4] },
  { id: 'volant', nom: 'Véhicules', sigle: 'Conduite', dit: 'Le 4x4 est à toi. Le décor cède, les murs non.', limite: 75, armes: ['pistolet'], depart: DEPART, engin: ['4x4', [92, Y, 145], -Math.PI / 2],
    L: ['{vehicle} : monte dans le 4x4', 'Passe les trois portes', '{vehicle} : descends'], portes: [[112, SUD], [130, 146], [146, 149]] },
  { id: 'moto', nom: 'Moto', sigle: 'Deux roues', dit: 'Plus rapide que tout. Et rien autour de toi.', limite: 60, armes: ['pistolet'], depart: DEPART, engin: ['moto', [92, Y, 146], -Math.PI / 2],
    L: ['{vehicle} : monte sur la moto', 'Slalome entre les quatre portes', '{vehicle} : descends'], portes: [[108, 145], [121, 150], [134, 145], [146, 149]] },
  { id: 'examen', nom: 'Examen d’aptitude', sigle: 'Examen', dit: 'Tout ensemble, et contre la montre. Après ça, je signe.', limite: 60, armes: ['carabine', 'pistolet', 'rail', 'lame', 'grenade'], depart: DEPART,
    L: ['Abats les trois cibles de la piste', 'Monte sur le toit du Hangar : {grapple}, puis {fire}', 'La dernière est là-haut, à la lame : {melee}'], cibles: [[108, 145], [118, 150], [128, 146.5]], toit: [124, 130, 22.4] },
];
export const epreuve = id => EPREUVES.find(e => e.id === id) ?? null;
/** Épreuves dont l'outil a changé depuis : l'ancien « apte » ne vaut plus, il faut la repasser une fois. Changer un outil : ajouter ici { id: numéro } et augmenter le numéro. */
export const REVU = { grappin: 2 };
export const cleanRevu = (x, a) => { const o = {}; for (const id in REVU) o[id] = x?.[id] === REVU[id] ? REVU[id] : x?.[id] === 0 || a?.[id] > 0 ? 0 : REVU[id]; return o; };
/** Vrai si cette épreuve avait été réussie avec l'ancien outil. */
export const arepasser = (a, id) => a?.revu?.[id] === 0;
/** Meilleurs temps gardés dans la sauvegarde : { id: secondes }. */
export const cleanAptes = x => { const o = {}; for (const e of EPREUVES) { const t = x?.[e.id]; if (Number.isFinite(t) && t > 0 && t < 600) o[e.id] = Math.round(t * 100) / 100; } return o; };
export const aptes = a => EPREUVES.filter(e => a?.aptes?.[e.id] > 0).length;
/** La première épreuve pas encore réussie après `id` (en tournant), sinon null. */
export function suivante(a, id) { const i = EPREUVES.findIndex(e => e.id === id), n = EPREUVES.length; for (let k = 1; k <= n; k++) { const e = EPREUVES[(i + k + n) % n]; if (e.id !== id && !(a?.aptes?.[e.id] > 0)) return e; } return null; }
/** Position d'une cible au temps t. */
export function ou(c, t) { if (Array.isArray(c)) return c; if (c.p) return c.p; const k = (1 - Math.cos(t / c.T * Math.PI)) / 2; return [c.a[0] + (c.b[0] - c.a[0]) * k, c.a[1] + (c.b[1] - c.a[1]) * k]; }
