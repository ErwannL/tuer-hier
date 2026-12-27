// Cachettes de l'acte II : enregistreurs et objets de la ville basse et du Site 12. Que des données : [x, h, z], h mètres au-dessus du relief du site.
// Le bâti a bougé ? On ne corrige qu'ici. node dev/jeu/reperes.mjs dit ce qui flotte, s'enfonce ou se trouve dans un mur.
const AV = 'averse', SO = 'soir', SA = 'sables', TE = 'tempete', VILLE = [AV, SO], DESERT = [SA, TE];
/** Enregistreurs (identifiants de story.js). Un site qui pose lui-même le sien (niveau.js) l'emporte. */
export const BANDES = {
  ville: [
    { id: 'lore-11', lieu: 'Embarcadère, au bout du quai', yaw: .4, p: [4.5, .05, 218] },
    { id: 'lore-12', lieu: 'Halles, sous un étal', yaw: 1.2, p: [-182, .05, 46] },
    { id: 'lore-13', lieu: 'Dépôt des trams, derrière un poteau', yaw: 2.2, p: [168, .05, 58] },
    { id: 'lore-14', lieu: 'Sortie du métro', yaw: .8, p: [-90, .05, 112] },
  ],
  desert: [
    { id: 'lore-15', lieu: 'Hangars, côté ombre', yaw: 2, p: [202, .05, -66] },
    { id: 'lore-16', lieu: 'Cimetière d’avions, sous une aile', yaw: .3, p: [-221, .05, -113] },
    { id: 'lore-17', lieu: 'Camion 0417, contre la roue', yaw: 1.6, p: [87, .05, 324] },
    { id: 'lore-18', lieu: 'Butte du radar, au pied du mât', yaw: .9, p: [112, .05, -222] },
  ],
};
/** Objets à trouver, mêmes formes que ceux de l'Institut (secrets.js). */
export const OBJETS = [
  { id: 'sec2-gobelet', site: 'ville', forme: 'gobelet', eres: VILLE, p: [12.4, .02, 15.6], yaw: 0, titre: 'Gobelet plein', texte: 'Froid. Deux sucres. Personne ne l’a touché, personne n’ose le jeter.' },
  { id: 'sec2-horaire', site: 'ville', forme: 'papier', eres: VILLE, p: [181, .02, 71], yaw: 1, titre: 'Grille de service', texte: 'Dernière ligne, tous les soirs. À la case « repos », il a écrit : non merci.' },
  { id: 'sec2-poste', site: 'ville', forme: 'carnet', eres: [AV], p: [-196, .02, 34], yaw: .4, titre: 'Carnet de réparations', texte: 'N. répare tout ce qui grésille. Dernière ligne : ils savaient mon nom.' },
  { id: 'sec2-hotel', site: 'ville', forme: 'papier', eres: [SO], p: [-102, .02, 126], yaw: 2, titre: 'Note d’hôtel', texte: 'Deux nuits, au nom de Lété. Motif du séjour : anniversaire.' },
  { id: 'sec2-montre', site: 'ville', forme: 'montre', eres: [SO], p: [-54, .75, -182], yaw: 0, titre: 'Montre de service', texte: '13 h 41. Il la remonte chaque soir, et il la laisse s’arrêter.' },
  { id: 'sec2-colis', site: 'ville', forme: 'papier', eres: VILLE, p: [138, .02, -112], yaw: .7, titre: 'Avis de passage', texte: 'Un colis vous attend. Expédié il y a dix ans, à livrer à la date dite.' },
  { id: 'sec2-cles', site: 'desert', forme: 'badge', eres: DESERT, p: [94, .02, 336], yaw: .4, titre: 'Clé du 0417', texte: 'Deux prénoms gravés sur le porte-clés. Le sable a mangé le deuxième.' },
  { id: 'sec2-epingles', site: 'desert', forme: 'papier', eres: [SA], p: [216, .02, -53], yaw: 1.4, titre: 'Boîte d’épingles', texte: 'Il en manque onze. La combinaison était coupée pour plus grand.' },
  { id: 'sec2-ardoise', site: 'desert', forme: 'craie', eres: [SA], p: [7, .02, -336], yaw: 0, titre: 'Ardoise des essais', texte: '13 h 41, repassé plusieurs fois, par plusieurs mains. Toutes la tienne.' },
  { id: 'sec2-cartes', site: 'desert', forme: 'papier', eres: [TE], p: [-172, .02, 184], yaw: 2.4, titre: 'Jeu de cartes', texte: 'Il manque une dame. Marek la garde dans sa manche, pour perdre.' },
  { id: 'sec2-thermos', site: 'desert', forme: 'thermos', eres: [TE], p: [-52, .02, 292], yaw: 0, titre: 'Thermos sans nom', texte: 'Du café pour deux. Encore chaud, comme tous les soirs.' },
  { id: 'sec2-fenetre', site: 'desert', forme: 'jumelles', eres: [TE], p: [127, .42, -238], yaw: 2.7, titre: 'Jumelles du radar', texte: 'Réglées sur une fenêtre. On est venu ici souvent, et on n’a rien fait d’autre.' },
];
/** Sol bâti : en ville, les chaussées sont posées 42 cm au-dessus du terrain naturel. */
export const auSol = (id, H) => id === 'ville' ? (x, z) => H(x, z) + .42 : H;
/** Enregistreurs d'un site, une fois les siens comptés. */
export const bandesDe = (id, height, siens = []) => [...siens, ...(BANDES[id] ?? []).filter(b => !siens.some(s => s.id === b.id)).map(b => ({ id: b.id, lieu: b.lieu, yaw: b.yaw, at: () => [b.p[0], auSol(id, height)(b.p[0], b.p[2]) + b.p[1], b.p[2]] }))];
