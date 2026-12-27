// Les seize boucles de l'acte II : ville basse puis Site 12. Que des données et des fonctions pures (voir data.js pour le format).
// Où est la cible ? Le chrono, plus quelques faits notés dans `e` (alarme, camion arrêté) : jamais autre chose. e.auto : les véhicules sont là, il roule ; sinon il court.
import { LOOK } from '../../world/eras.js'; import { TARGET_ROUTES } from '../../world/layout.js';
import { sol as solVille } from '../../sites/ville/relief.js'; import { height as Hd } from '../../sites/desert/relief.js';
import { ronde, fuite, parcours } from './trajets.js'; import { VILLE_R as V, DESERT_R as D } from './reperes.js';
/** Chaussée de la ville : elle ne dépend que de la latitude. */
const Hv = (x, z) => solVille(z);
const pose = (L, H) => L.map(p => p.length > 2 ? p : [p[0], H(p[0], p[1]) + .03, p[1]]), aux = (L, s, o) => L.map(i => ({ i, s, ...o })), sol = (p, H) => [p[0], H(p[0], p[1]) + .03, p[1]];

/** Deux allures pour un même trajet : au volant, ou à pied tant que le garage est vide. */
const roule = (pts, H, auto, pied) => { const A = parcours(pts, { H, ...auto }), B = parcours(pts, { H, ...pied }), f = (t, o = {}, e) => (e?.auto === false ? B : A)(t, o); f.auto = A; f.pied = B; return f; };
const suivi = parcours(V.soir, { H: Hv, v: 1.75, r: 2, arrets: aux(V.regards, 1.7, { dos: true }) });
const camion = roule(V.camion, Hv, { v: 7.5, r: 7, a: 2.2, arrets: aux(V.ronds, 3) }, { v: 3.6, arrets: aux(V.ronds, 3) });

/** La marche de Varga : elle reste, va téléphoner, revient. Rend { x, y, z, yaw, loin, reste }. */
export const temoin = (() => {
  const A = V.abri, B = V.cabine, L = Math.hypot(B[0] - A[0], B[1] - A[1]), va = 2.3, w = L / va, REST = 5, APPEL = 7, DECALE = 4.5 /* elle s'éloigne quand on arrive des Halles en courant */, T = REST + w + APPEL + w, y0 = Math.atan2(-(B[0] - A[0]), -(B[1] - A[1]));
  const f = (t, o = {}) => { const u = ((t - DECALE) % T + T) % T, k = u < REST ? 0 : u < REST + w ? (u - REST) / w : u < REST + w + APPEL ? 1 : 1 - (u - REST - w - APPEL) / w; o.x = A[0] + (B[0] - A[0]) * k; o.z = A[1] + (B[1] - A[1]) * k; o.y = Hv(o.x, o.z) + .03; const part = u >= REST && u < REST + w + APPEL; o.yaw = part ? y0 : y0 + Math.PI; o.loin = u > REST + w * .35 && u < REST + w + APPEL; o.reste = o.loin ? REST + w + APPEL - u : (REST + w * .35 - u + T) % T; o.v = u < REST || u >= REST + w && u < REST + w + APPEL ? 0 : va; return o; }; f.T = T; return f;
})();
/** Les cloches : T secondes d'un départ à l'autre, `d` secondes de vacarme. */
export const cloche = { T: 13, a: 7.5, d: 4.5, sonne: t => t % 13 >= 7.5 && t % 13 < 12, dans: t => ((7.5 - t % 13) + 13) % 13 };
/** Centre de l'ombre d'une bâche haute de `h` mètres, sous le soleil de l'époque. */
export const BACHE = 3.1; const S = LOOK.sables.sun, dx = -Math.cos(S.az) / Math.tan(S.el) * BACHE, dz = -Math.sin(S.az) / Math.tan(S.el) * BACHE;
export const OMBRES = D.baches.map(([x, z]) => [x + dx, z + dz]);
export const aLOmbre = (x, z) => OMBRES.some(q => Math.hypot(q[0] - x, q[1] - z) < 2.5);
/** Le mur de sable : distance (m) entre un point et lui ; négative, on est dedans. */
export const mur = (F, x, z, t) => (x - F.de[0]) * F.vers[0] + (z - F.de[1]) * F.vers[1] - Math.min(F.fin, F.v * Math.max(0, t - F.t0));
/** Pulsations du prototype. */
export const pouls = { T: 11, dans: t => 11 - t % 11, rang: t => Math.floor(t / 11) };
export const ECHO = parcours(D.piste, { H: Hd, v: 11.5, r: 12, a: 3 });

const place = era => ronde(TARGET_ROUTES[era], 1.3), pauses = (L, w, H) => pose(L, H).map(p => ({ p, wait: w }));
export const ACTE2 = [
  [ // J−1096, l'averse
    { type: 'filature', but: 'Suis-le à moins de 32 mètres, sans qu’il te voie. Il se retourne souvent.', refus: 'Pas encore : apprends d’abord où il va', portee: 32, but_s: 12, par: 25, chemin: suivi },
    { type: 'poursuite', but: 'Il roule et ne s’arrête qu’aux feux. Prends une moto, ou coupe-lui la route.', engin: 'berline', par: 32, chemin: roule(V.circuit, Hv, { v: 12.5, r: 9, ferme: true, a: 4, arrets: aux(V.feux, 3.4) }, { v: 3.4, ferme: true, arrets: aux(V.feux, 3.4) }) },
    { type: 'temoin', but: 'Varga est avec lui, trois ans plus jeune. Pas devant elle : attends qu’elle s’éloigne.', refus: 'Pas devant elle', par: 26, chemin: ronde([{ p: sol(V.banc, Hv), wait: 6 }, { p: sol(V.abri, Hv).map((c, i) => i ? c : c + 1.4), wait: 14 }], 1.3) },
    { type: 'tireur', but: 'Un tireur tient la place depuis les toits. Quand le trait rouge se fige, mets-toi à couvert.', nom: 'Tireur', T: 7.5, par: 27, perchoirs: V.toits, chemin: null },
  ],
  [ // J−1461, dix ans après
    { type: 'cloche', but: 'Ne tire que pendant les cloches. Le reste du temps, toute la place t’entendrait.', alerte: 'La place t’a entendu : il court', refus: 'Il a entendu le coup partir', par: 24, chemin: (b => (t, o, e) => fuite(b, t, e?.tA, o, 19, 6))(place('soir')) },
    { type: 'tram', but: 'Il conduit le tram. Les vitres arrêtent les balles : attends les portes, et monte.', par: 28, chemin: parcours([...V.tram, ...V.tram.slice(1, -1).reverse()], { H: Hv, v: 6, r: 0, a: 1.6, ferme: true, arrets: aux([...V.arrets, ...V.arrets.map(i => V.tram.length * 2 - 2 - i)], 5.5) }) },
    { type: 'camion', but: 'Le Noyau traverse la ville en camion. Casse le moteur avant qu’il sorte.', refus: 'La cabine est blindée : vise encore', coque: 230, engin: 'camion', par: 30, chemin: Object.assign((t, o, e) => camion(e?.tS != null ? Math.min(t, e.tS) : t, o, e), { auto: camion.auto, pied: camion.pied }) },
    { type: 'sosies', but: 'Deux hommes, un seul est lui. L’autre se frotte la paume : il s’est déjà brûlé. Ne le touche pas.', par: 25, chemin: ronde(pauses(V.vrai, 4, Hv), 1.3), double: ronde(pauses(V.faux, 4, Hv), 1.3) },
  ],
  [ // J−5110, le premier essai
    { type: 'echo', but: 'Un écho de toi roule déjà vers la tour. Arrive avant lui, ou fais-le taire.', nom: 'Écho', par: 28, chemin: null },
    { type: 'souffle', but: 'Sa combinaison arrête les balles. Fais sauter une citerne quand il passe à côté.', refus: 'La combinaison arrête tout, sauf un souffle', nom: 'Citerne', rayon: 7.5, par: 33, mini: 31, points: pose(D.citernes, Hd), chemin: ronde(pauses(D.ronde, 2.2, Hd), 1.5) },
    { type: 'ombre', but: 'Au soleil, son écran est plein. Il ne vaut rien sous les bâches : tire quand il est à l’ombre.', refus: 'Écran chargé : attends qu’il soit à l’ombre', par: 33, mini: 31, chemin: ronde(OMBRES.flatMap((q, i) => { const n = OMBRES[(i + 1) % OMBRES.length], y = (x, z) => [x, Hd(x, z) + .03, z]; return [{ p: y(...q), wait: 4 }, { p: y((q[0] + n[0]) * .62, (q[1] + n[1]) * .62), wait: 0 }]; }), 1.7) },
    { type: 'pulsation', but: 'Le prototype bat toutes les 11 secondes. À chaque battement, sois derrière un mur.', T: 11, degats: 46, tour: D.tour, par: 30, chemin: ronde(pauses(D.essai, 3, Hd), 1.3) },
  ],
  [ // J−5111, la veille
    { type: 'front', but: 'La tempête avance derrière toi. Reste devant elle, et rattrape la moto.', engin: 'moto', mur: D.front, degats: 9, par: 33, chemin: roule(D.moto, Hd, { v: 9.5, r: 12, ferme: true, a: 4, arrets: aux([0, 3], 3) }, { v: 3.4, ferme: true, arrets: aux([0, 3], 3) }) },
    { type: 'signal', but: 'Reste 2 secondes dans le cercle de deux boîtiers. Leurs faisceaux montrent la cible : tue-la.', nom: 'Boîtier', n: 2, tenir: 2.2, par: 38, points: pose(D.mats, Hd), chemin: null },
    { type: 'epargne', but: 'Ces gardes ne savent rien. N’en tue aucun. Lui seul.', par: 31, chemin: null },
    { type: 'premier', par: 32.7 },
  ],
];
for (const C of ACTE2) for (const m of C) if (m.chemin === null) delete m.chemin;
