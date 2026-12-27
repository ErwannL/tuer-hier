// Généré par tools/tex/imprimes.mjs : planche des imprimés, assets/tex/imprimes_c.webp. nom: [x, y, l, h] en pixels, largeur réelle en mètres, forme (r rectangle, c rond, d dentelé, a encre seule).
// Se pose avec k.imprime(nom, x, y, z, larg, prof, o), voir builder.js. Couleur : la feuille ; alpha : 1 papier mat, .8 satiné, .62 vitre ou vernis, 0 rien.
export const TAILLE_IMPRIMES = 4096;
export const IMPRIMES = {
  photo: [4, 4, 1500, 1050, 0.15, 'r'], // la photo : Irène de dos au loin, camion kaki, Site 12 ; bords blancs, coin corné, pli
  photoDos: [2428, 2500, 480, 336, 0.15, 'r'], // dos de la photo, « Site 12. Irène. » à la main
  photoGrattee: [1496, 3028, 420, 300, 0.13, 'r'], // photo : deux hommes sur la terrasse, un visage gratté
  carnetNils: [760, 2730, 300, 424, 0.148, 'r'], // carnet de réparations de Nils
  etiqCle: [2444, 1476, 220, 110, 0.06, 'r'], // porte-clés gravé, 0417
  formulaire: [1512, 4, 756, 1068, 0.21, 'r'], // Formulaire A-1, volontaire 0417, signature vide (A4)
  formulaireSigne: [2276, 4, 552, 776, 0.21, 'r'], // le même, signé, tamponné
  lettre: [632, 1062, 600, 852, 0.21, 'r'], // lettre manuscrite d’Irène (A4 plié)
  lettrePetit: [392, 2310, 360, 512, 0.148, 'r'], // lettre jamais postée, à la main (A5)
  enveloppe: [2920, 3000, 480, 240, 0.22, 'r'], // enveloppe timbrée, adresse à la main
  noteTechnique: [2276, 788, 480, 680, 0.21, 'r'], // note tapée à la machine : Régime du Noyau
  ficheSoins: [2024, 1476, 412, 584, 0.21, 'r'], // fiche d’infirmerie, main gauche entourée
  presence: [2048, 2068, 372, 528, 0.21, 'r'], // feuille de présence du Site 12
  planVol: [1192, 2160, 372, 528, 0.21, 'r'], // plan de vol, un passager sans nom
  noteHotel: [1660, 1584, 308, 436, 0.148, 'r'], // note de l’Hôtel des Alpes, deux nuits
  avisPassage: [836, 3832, 396, 196, 0.14, 'r'], // avis de passage, un colis vous attend
  registre: [3424, 1180, 600, 428, 0.4, 'r'], // double page de registre écrite à la main
  carnetPage: [4, 2478, 360, 512, 0.148, 'r'], // page de carnet, encre bleue
  postit: [848, 3162, 200, 200, 0.076, 'r'], // papillon jaune : « 23 h 41 ? »
  journal: [4, 1062, 620, 868, 0.38, 'r'], // une du Courrier du Lac
  journalPlie: [3220, 1880, 480, 344, 0.38, 'r'], // journal plié en deux, bas de page
  magazine1: [372, 2830, 308, 412, 0.21, 'r'], // magazine : Cimes & Lacs
  magazine2: [4, 2998, 308, 412, 0.21, 'r'], // magazine : Radio Pratique
  livre1: [408, 3428, 264, 396, 0.13, 'r'], // roman : Le Dernier Tram
  livre2: [680, 3370, 264, 396, 0.13, 'r'], // manuel : Horlogerie élémentaire
  livre3: [952, 3428, 264, 396, 0.13, 'r'], // poche : La Dune
  livresDos: [1240, 1080, 880, 196, 0.8, 'r'], // rangée de 24 dos de livres titrés
  classeursDos: [3220, 1616, 552, 256, 0.6, 'r'], // 8 dos de classeurs étiquetés
  dossier: [1240, 1584, 412, 568, 0.24, 'r'], // chemise cartonnée, étiquette 0417, tampon CONFIDENTIEL
  affLac: [3620, 4, 380, 532, 0.6, 'r'], // affiche : Le Lac, à une heure de tout
  affInstitut: [4, 1938, 380, 532, 0.6, 'r'], // affiche : Institut Lété, le temps nous appartient
  affSecurite: [2444, 1608, 380, 532, 0.6, 'r'], // consigne : ne parlez pas à votre double
  affSite12: [2832, 1608, 380, 532, 0.6, 'r'], // affiche du Site 12, passée au soleil
  affBal: [1180, 2696, 308, 436, 0.5, 'r'], // affiche : Bal du port, samedi 21 h
  planNoyau: [2836, 4, 776, 532, 0.84, 'r'], // plan bleu du Noyau, coupe cotée
  planSite: [2764, 844, 652, 464, 0.7, 'r'], // carte du Site 12, courbes de niveau, crayon rouge
  horaire: [1660, 2068, 380, 532, 0.42, 'r'], // horaires du tram, ligne 7
  calendrier: [1488, 3336, 280, 396, 0.3, 'r'], // calendrier, jours barrés
  planLignes: [760, 2310, 412, 412, 0.6, 'r'], // plan des lignes de tram
  ardoise: [2428, 2148, 480, 344, 0.6, 'r'], // ardoise des essais, 13 h 41 à la craie
  traits: [4, 3740, 396, 280, 0.5, 'r'], // jours comptés, barres au crayon
  etiqColis: [632, 1922, 552, 380, 0.11, 'r'], // étiquette d’expédition écrite à la main, cachet du bourg
  timbre: [3696, 3724, 192, 240, 0.03, 'd'], // timbre du désert, dentelé, oblitéré
  cachet: [2336, 3744, 280, 280, 0.034, 'a'], // cachet postal rond, encre seule (transparent)
  fragile: [2144, 3608, 420, 128, 0.12, 'r'], // étiquette rouge FRAGILE
  carton: [2916, 2232, 480, 344, 0.5, 'r'], // marques de carton : haut, fragile, au sec, référence
  etiqCaisse: [1068, 3140, 412, 280, 0.16, 'r'], // fiche de caisse du Site 12, pièces du prototype
  etiqCaisse2: [1924, 3092, 412, 280, 0.16, 'r'], // fiche de caisse de l’Institut
  etiqFut1: [3704, 544, 356, 252, 0.22, 'r'], // fût : gazole
  etiqFut2: [1240, 3748, 356, 252, 0.22, 'r'], // fût : liquide de purge
  etiqFut3: [1604, 3748, 356, 252, 0.22, 'r'], // fût : huile
  conserve1: [3476, 2804, 528, 196, 0.235, 'r'], // boîte de conserve, tour complet : haricots
  conserve2: [2384, 3000, 528, 196, 0.235, 'r'], // tour complet : pêches au sirop
  bouteille1: [2624, 3828, 260, 200, 0.085, 'r'], // étiquette de vin blanc du lac
  bouteille2: [2892, 3828, 260, 200, 0.085, 'r'], // eau minérale des Cimes
  bouteille3: [3160, 3824, 260, 200, 0.085, 'r'], // bière du Port
  bouteille4: [3428, 3824, 260, 200, 0.085, 'r'], // liqueur de sapin
  gobelet: [2764, 1316, 652, 284, 0.249, 'r'], // gobelet du Café de l’Horloge, tour complet
  epingles: [2024, 1284, 240, 160, 0.07, 'r'], // boîte d’épingles
  allumettes: [3404, 2232, 200, 128, 0.055, 'r'], // boîte d’allumettes
  soinsBoite: [3488, 3536, 260, 180, 0.12, 'r'], // boîte de pansements
  extincteur: [392, 1938, 220, 328, 0.16, 'r'], // étiquette d’extincteur, mode d’emploi
  cadranRadio: [1240, 1284, 776, 292, 0.26, 'r'], // cadran de radio de salon, noms de villes, éclairé
  cadranCampagne: [3404, 2572, 528, 224, 0.2, 'r'], // cadran de radio militaire, gradué
  vumetre: [3780, 1616, 300, 192, 0.07, 'r'], // vumètre à aiguille
  mano1: [2624, 3540, 280, 280, 0.1, 'c'], // manomètre, bar
  mano2: [2872, 3248, 280, 280, 0.1, 'c'], // thermomètre à cadran, °C
  mano3: [2912, 3536, 280, 280, 0.1, 'c'], // voltmètre rond
  mano4: [3160, 3248, 280, 280, 0.1, 'c'], // pression du Noyau, zone rouge
  horloge: [1572, 2608, 412, 412, 0.35, 'c'], // cadran d’horloge murale, sans aiguilles
  montre: [3200, 3536, 280, 280, 0.034, 'c'], // cadran de montre à 13 h 41
  compteur: [1776, 3380, 360, 360, 0.12, 'c'], // compteur de vitesse, km/h
  tachy: [3448, 3248, 280, 280, 0.08, 'c'], // jauges : gazole, eau, huile
  clavier: [2836, 544, 860, 292, 0.44, 'r'], // clavier d’ordinateur vu de dessus (AZERTY)
  paveNum: [1224, 3428, 240, 300, 0.09, 'r'], // pavé de digicode
  pupitre: [3424, 844, 652, 328, 0.6, 'r'], // façade de pupitre : interrupteurs, repères, légendes
  disjoncteurs: [3404, 2368, 552, 196, 0.36, 'r'], // rangée de disjoncteurs étiquetés
  plaqueMachine: [1968, 3748, 360, 220, 0.12, 'r'], // plaque constructeur rivetée, Institut Lété
  plaqueMachine2: [2144, 3380, 360, 220, 0.12, 'r'], // plaque constructeur, Site 12, prototype
  facadeDicta: [4, 3418, 396, 244, 0.1, 'r'], // façade de dictaphone : touches, repères
  bande: [2512, 3324, 340, 208, 0.1, 'r'], // étiquette de bande, « Bande 114 »
  bobine: [3736, 3248, 280, 280, 0.062, 'c'], // bobine de bande vue de face
  plaqueVille1: [2384, 2844, 520, 112, 0.52, 'r'], // immatriculation, ville : LC 417 B
  plaqueVille2: [2344, 3204, 520, 112, 0.52, 'r'], // immatriculation, ville : LC 208 K
  plaqueVille3: [3408, 3008, 520, 112, 0.52, 'r'], // immatriculation, ville : LC 951 T
  plaqueDesert: [3408, 3128, 520, 112, 0.52, 'r'], // immatriculation du Site 12 : S12 0417
  plaqueInstitut: [320, 3250, 520, 112, 0.52, 'r'], // immatriculation de l’Institut : IL 23 41
  badge: [2048, 2604, 328, 480, 0.086, 'r'], // badge 0417, volontaire, sans photo
  badgeZero: [3708, 1880, 328, 480, 0.086, 'r'], // badge zéro du Site 12
  billetBateau: [408, 3832, 420, 192, 0.15, 'r'], // billet de navette, aller simple
  ticketTram: [1968, 3976, 240, 112, 0.06, 'r'], // ticket de tram poinçonné
  billetBanque: [2916, 2584, 412, 208, 0.13, 'r'], // billet de 50, monnaie du pays
  carteDos: [3940, 2572, 152, 220, 0.058, 'r'], // carte à jouer, dos
  carteAs: [3936, 3008, 152, 220, 0.058, 'r'], // as de pique
  carteHuit: [3896, 3536, 152, 220, 0.058, 'r'], // huit de cœur
  carteRoi: [3896, 3764, 152, 220, 0.058, 'r'], // roi de trèfle
  numero0417: [2916, 2804, 552, 188, 0.6, 'a'], // 0417 au pochoir, peinture crème usée (transparent)
};
