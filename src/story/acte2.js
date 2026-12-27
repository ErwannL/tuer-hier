// Acte II de TUER HIER : chapitres 6 à 9, leurs scènes, la seconde rencontre, ses trois fins. Que des données ; le sens est expliqué dans docs/HISTOIRE.md.
// Voix : Varga tutoie depuis le chapitre 4. Nils est chaque fois plus jeune et ne nous connaît pas. Lété vouvoie toujours. Cible Zéro se tait au chapitre 8.
// Irène, la grande sœur : vive, moqueuse, « Petit ». Le prénom du joueur n'est jamais dit.
const V = 'Varga', N = 'Nils', L = 'Lété', Z = 'Cible Zéro', I = 'Irène';
const d = (who, text) => ({ who, text });
const r = (at, who, text) => ({ at, who, text });

/** Outro du chapitre 5 : après n'importe laquelle des trois fins, le matin recommence. */
export const TOURNANT = [
  d(V, '6 h 05. J’avais tout noté, cette fois. La navette, la terrasse, toi. Et ce matin la page est blanche, et le Noyau tourne.'),
  d(Z, 'Tire, ne tire pas, emmène-moi : je finis toujours par reprendre la navette. Ce n’est pas ici que ça se décide.'),
  d(L, 'Puisque vous êtes encore là, agent, j’ai un autre contrat. Même homme. Un peu plus jeune.'),
  d(V, 'Je t’ai menti sur un point. Je l’avais déjà rencontré, deux ans avant ce matin, sous la pluie. C’est moi qui suis allée le chercher.'),
];

export const CHAPTERS2 = [
  {
    id: 'c6', era: 'averse', number: 6, title: 'Deux cafés', date: 'J−1096, 22 h 15',
    synopsis: 'Deux ans avant le masque. Une ville, la pluie, un homme qui rentre par le dernier tram.',
    intro: [
      d(V, 'Une ville au bord d’un lac. Il pleuvait depuis six jours, je m’en souviens.'),
      d(V, 'Il conduit le dernier tram. Chaque soir il achète deux cafés, il en boit un, et il rentre.'),
      d(V, 'Si tu lui vois un masque, c’est ta visière qui le dessine. Avant l’Institut, il n’en portait pas.'),
      d(L, 'Je vous épargne une hésitation, agent. Un visage, cela ralentit.'),
    ],
    loops: [
      {
        spawn: 'embarcadere', title: 'Le dernier tram',
        brief: 'J−1096. On ne sait rien de lui : ni où il va, ni qui il voit. Suis-le depuis le lac, à moins de 32 mètres. Il se retourne souvent, comme quelqu’un qui attend d’être suivi. S’il te repère trois fois, il s’en va.',
        radio: [
          r(2, V, 'Reste dans son dos. Accroupis-toi quand il se retourne.'),
          r(13, N, 'Allô ? Euh. C’est un canal privé, ça ? Je répare des postes, rue des Halles. Vous êtes qui ?'),
          r(21, V, 'Nils ?'),
          r(24, N, 'Comment vous savez mon nom ?'),
          r(38, V, 'Il tient deux gobelets. Il n’en boit qu’un. Je crois qu’il parle à l’autre.'),
        ],
        after: [d(V, 'Une phrase, puis il attendait la réponse. J’ai compté.'), d(N, 'Je raccroche, hein. Je n’ai rien entendu.')],
      },
      {
        spawn: 'rocade', title: 'Onze ans sans volant',
        brief: 'Il t’a senti. Il a pris la voiture du dépôt, lui qui n’a pas touché un volant depuis onze ans. Il tourne dans le centre et ne s’arrête qu’aux feux. Une moto t’attend près de la voie rapide.',
        radio: [
          r(2, V, 'Il roule. Prends la moto, ou coupe par les rues.'),
          r(14, N, 'C’est encore moi. J’écoute, c’est tout. Il prend ses virages comme un camionneur, votre bonhomme.'),
          r(26, L, 'Un accident, dans sa jeunesse. Au désert. Rien qui vous concerne.'),
          r(34, V, 'Quel désert ?'),
        ],
        after: [d(V, 'Directeur, il manque la page dix de ce dossier.'), d(L, 'Elle est au classement.')],
      },
      {
        spawn: 'halles', title: 'La dame au parapluie',
        brief: 'La femme au parapluie, c’est Varga, trois ans plus jeune. Elle est venue le recruter. Si elle le voit tomber, elle n’entrera jamais à l’Institut, et personne ne t’y attendra. Attends qu’elle s’éloigne.',
        radio: [
          r(2, V, 'C’est moi. Ne regarde pas les chaussures. Je les ai regrettées toute la soirée.'),
          r(14, V, 'J’avais une photo à lui montrer. Lété me l’avait donnée sous enveloppe. Je ne l’avais pas ouverte.'),
          r(28, Z, 'Elle l’a ouverte devant moi. Une femme, un camion, du soleil. J’ai dit non.'),
          r(40, V, 'On m’avait parlé d’un programme d’aide au deuil. Ne ris pas.'),
        ],
        after: [d(V, 'Il m’a dit non. Deux ans plus tard il est venu tout seul, avec un sac. Je l’ai reconnu. Je ne l’ai dit à personne.')],
      },
      {
        spawn: 'toits', title: 'Sous surveillance',
        brief: 'Lété faisait déjà garder cet homme, deux ans avant de l’engager. Un tireur change de toit toutes les sept secondes. Son trait rouge te suit, puis se fige : mets-toi à couvert, et repars dès qu’il a tiré.',
        radio: [
          r(2, V, 'Un tireur. À nous. Cette année-là, on me refusait un radiateur.'),
          r(13, N, 'Dites, il y a quelqu’un sur le toit d’en face, avec un très long parapluie.'),
          r(19, V, 'Éloigne-toi de la fenêtre, Nils.'),
          r(28, L, 'Un sujet qui oublie les réponses, cela se surveille longtemps avant de se recruter.'),
          r(41, Z, 'Je n’ai jamais su qu’on me gardait. Ça m’aurait presque fait plaisir.'),
        ],
        after: [d(V, 'Vous le surveilliez depuis quand ?'), d(L, 'Depuis le désert, madame.')],
      },
    ],
    outro: [
      d(V, 'La photo. J’ai fini par la regarder. Au dos, il y a un lieu et un prénom. Site 12. Irène.'),
      d(N, 'Site 12, je connais. La fréquence, je veux dire. Quand j’étais petit, le soir, on captait une dame. Elle donnait la météo à quelqu’un.'),
      d(Z, 'Tu peux t’arrêter là. Après, tu ne pourras plus faire comme si.'),
      d(L, 'Remontez d’un an. Il y a un anniversaire que je préfère régler proprement.'),
    ],
  },
  {
    id: 'c7', era: 'soir', number: 7, title: 'Dix ans', date: 'J−1461, 19 h 40',
    synopsis: 'Une belle soirée. Quelqu’un est venu vérifier qu’un homme a bien oublié.',
    intro: [
      d(V, 'La même ville, un an plus tôt. Il fait beau. C’est presque pire.'),
      d(V, 'Dix ans jour pour jour après une tempête de sable. Le dossier dit : camion renversé. Il conduisait. Sa sœur était à côté.'),
      d(Z, 'Un tram, ça ne quitte pas la route. C’est pour ça que j’avais choisi les trams.'),
    ],
    loops: [
      {
        spawn: 'clocher', title: 'Un coup de trop',
        brief: 'J−1461. Les fenêtres sont ouvertes et le moindre bruit porte. Les cloches sonnent quelques secondes, puis se taisent, et recommencent. Tire pendant qu’elles sonnent. Un coup de feu dans le silence, et il s’enfuit.',
        radio: [
          r(2, V, 'Écoute les cloches. Elles couvrent tout.'),
          r(15, V, 'La ville les fait sonner pour ceux qui ne sont pas rentrés du désert. Il est venu compter les coups.'),
          r(28, Z, 'Il en manque toujours un. J’ai écrit à la mairie.'),
          r(40, L, 'Triste et ponctuel. Je n’en demande pas davantage à un sujet.'),
        ],
        after: [d(V, 'Lété était en ville, ce soir-là. C’est dans ses notes de frais. Un hôtel, deux nuits.'), d(L, 'Le petit déjeuner était compris.')],
      },
      {
        spawn: 'depot', title: 'Terminus',
        brief: 'Il est à son poste, aux commandes. Portes fermées, les vitres du tram arrêtent les balles. Il s’arrête trois fois dans la traversée, cinq secondes. Tire par une porte ouverte, ou monte avec les passagers.',
        radio: [
          r(2, V, 'Il fait l’aller-retour par le centre. Monte à un arrêt, ou attends les portes.'),
          r(14, N, 'Allô ? J’ai fabriqué un poste. Je capte un tram et une dame pas contente. C’est normal ?'),
          r(21, V, 'Presque tous les soirs, Nils.'),
          r(32, Z, 'La place du fond, à droite, reste toujours vide. Les gens sentent ces choses-là.'),
        ],
        after: [d(N, 'Il annonce deux arrêts qui n’existent pas. « Site 12 ». Et après, « Maison ».')],
      },
      {
        spawn: 'chantier', title: 'Pièces détachées',
        brief: 'Voilà ce que Lété est venu faire : le Noyau, démonté, passe du désert à la montagne sous une bâche. On a offert une prime au conducteur, pour une seule nuit. Casse le moteur avant la sortie de la ville.',
        radio: [
          r(2, V, 'Un camion bâché, plaque du désert. Le Noyau est là-dessous, en morceaux.'),
          r(12, L, 'Le conducteur, agent. Pas la cargaison.'),
          r(24, Z, 'Une prime pour conduire une nuit. J’aurais dû me souvenir que c’était déjà arrivé.'),
          r(36, V, 'Il sort par le nord. Vite.'),
        ],
        after: [d(V, 'Le camion repartira. Je le sais : je travaille dessous depuis des années.')],
      },
      {
        spawn: 'metro', title: 'L’autre',
        brief: 'Ils sont deux sur la place, même manteau, même pas. L’un est lui. L’autre vient de plus tard : il se frotte la paume gauche, qu’il s’est déjà brûlée. Regarde les mains. Si tu touches l’autre, c’est toi que tu perds.',
        radio: [
          r(2, V, 'Deux hommes. Nous n’en attendions qu’un.'),
          r(11, N, 'Il y en a un qui a mal à une main, on dirait.'),
          r(20, V, 'Ce soir-là, il ne s’est pas encore brûlé. C’est l’autre qui a mal. Laisse-le.'),
          r(34, Z, 'Je passe, des fois. Pour voir à quoi je ressemblais quand je dormais.'),
        ],
        after: [d(V, 'Il y avait un paquet devant sa porte, ce soir-là. Posté dix ans plus tôt, livré à la date dite.')],
      },
    ],
    outro: [
      d(Z, 'Je ne l’ai jamais ouvert. J’avais reconnu l’écriture.'),
      d(I, '« Petit. Si tu reçois ça, on t’aura parlé d’un accident. Il n’y a pas d’accident de prévu. Il y a un essai, demain, à 13 h 41. »'),
      d(V, 'Vous lui avez laissé croire qu’il l’avait tuée. Dix ans, monsieur.'),
      d(L, 'Il lui fallait une explication. Il me fallait un homme qui n’en demande pas d’autre. Site 12, agent. Finissons-en.'),
    ],
  },
  {
    id: 'c8', era: 'sables', number: 8, title: 'Volontaire zéro', date: 'J−5110, 13 h 30',
    synopsis: 'Le premier essai. Onze minutes avant que tout commence.',
    intro: [
      d(V, 'Site 12, treize heures trente. Dans onze minutes, ils allument le premier Noyau.'),
      d(L, 'J’étais jeune ingénieur. J’avais une cravate. Soyez indulgent.'),
      d(V, 'Au pied de la tour, quelqu’un en combinaison d’essai, masqué. Le registre dit : volontaire zéro. C’est de là que vient le nom.'),
      d(V, 'Il avait vingt ans et un camion. Il avait signé pour la prime. Je suis désolée.'),
    ],
    loops: [
      {
        spawn: 'piste', title: 'Bout de piste',
        brief: 'J−5110. Un écho de toi est arrivé le premier. Il roule déjà vers la tour et tirera dès qu’il y sera. Un 4x4 est garé en bout de piste. Rattrape-le, double-le, ou fais-le taire.',
        radio: [
          r(2, V, 'Prends le 4x4. Ton écho a de l’avance, et il conduit comme toi.'),
          r(13, V, 'La fréquence zéro est muette. D’habitude, à cette heure-ci, il t’a déjà dit deux méchancetés.'),
          r(25, L, 'Treize heures trente et une. Ils essaient les micros.'),
          r(33, I, 'Un, deux. Un, deux. Qu’est-ce que je dis ? Bon. Il fait quarante-quatre degrés.'),
        ],
        after: [d(V, 'Cette façon d’essayer un micro. Je l’ai déjà entendue. C’est la tienne.')],
      },
      {
        spawn: 'relais', title: 'Combinaison',
        brief: 'La combinaison d’essai est faite pour arrêter bien pire qu’une balle. Elle n’arrête pas un souffle. Des citernes de gazole bordent la ronde du volontaire. Attends qu’il passe à côté, et recule avant de tirer.',
        radio: [
          r(2, V, 'Rien ne perce cette combinaison. Les citernes, si.'),
          r(13, N, 'Allô ? Ici Nils, treize ans. J’ai bricolé le poste de mon père. Vous êtes des militaires ?'),
          r(22, V, 'Va jouer dehors, Nils.'),
          r(26, N, 'Il y a une dame qui chante sur l’autre canal. Elle chante faux.'),
          r(38, L, 'Le volontaire a signé, agent. Nous avons toujours été très stricts là-dessus.'),
        ],
        after: [d(V, 'Le formulaire est signé par le garçon. La feuille de présence, par quelqu’un d’autre.')],
      },
      {
        spawn: 'cimetiere', title: 'Pas une ombre',
        brief: 'Treize heures trente-sept. En plein soleil, l’écran de la combinaison est chargé et rien ne passe. Sous une bâche, il s’éteint. Il y en a trois sur sa ronde. Choisis la tienne, et attends.',
        radio: [
          r(2, V, 'Son écran vit du soleil. Prends-le à l’ombre.'),
          r(15, I, 'Petit, si tu es réveillé, reste au camion. Je t’expliquerai ce soir.'),
          r(24, V, 'À qui parle-t-elle ?'),
          r(37, L, 'Quatre minutes. Ne me faites pas attendre quatorze ans de plus.'),
        ],
        after: [d(V, 'J’ai mesuré l’ombre du volontaire. Un mètre soixante-six. Toi, tu fais un mètre quatre-vingts.')],
      },
      {
        spawn: 'hangars', title: 'Treize heures quarante et une',
        brief: 'Le prototype bat déjà, toutes les onze secondes. Qui se tient à découvert prend le battement en pleine poitrine. Avance d’un mur à l’autre, et compte.',
        radio: [
          r(2, V, 'Il bat. Compte jusqu’à onze, et mets-toi derrière quelque chose.'),
          r(13, V, 'Je n’ai pas envie que tu y arrives. Je le dis pour la bande.'),
          r(24, I, 'Treize heures quarante. Tout va bien. Dites à mon frère que c’était mon tour.'),
          r(33, L, 'Maintenant, agent.'),
        ],
        after: [d(Z, 'Ce n’était pas moi, sous le masque.')],
      },
    ],
    outro: [
      d(V, 'Elle a pris sa combinaison pendant qu’il dormait. Dans le camion 0417.'),
      d(L, 'Quelqu’un qui meurt deux fois au même endroit. Il nous manquait la deuxième. Merci, agent.'),
      d(Z, 'Je suis entré là-dedans pour la chercher. J’avais vingt ans, je courais vite. Je suis ressorti la veille.'),
      d(V, 'Personne ne l’avait envoyé. La première boucle, ce n’est pas l’Institut. C’est lui.'),
      d(Z, 'C’est d’ici que je te parle, depuis le début. Viens. Je laisse la radio allumée.'),
    ],
  },
  {
    id: 'c9', era: 'tempete', number: 9, title: 'La veille', date: 'J−5111, 18 h 50',
    synopsis: 'Un soir de tempête. Le premier homme revenu en arrière, et personne ne l’avait envoyé.',
    intro: [
      d(V, 'La veille. La tempête monte par le sud. Elle est encore vivante.'),
      d(L, 'Un intrus rôde sur le site. Abattez-le, et l’essai n’aura pas lieu. Vous avez ma parole.'),
      d(V, 'Il ment. Il vient de donner sa parole.'),
      d(Z, 'Bonsoir. Prends un foulard.'),
    ],
    loops: [
      {
        spawn: 'forage', title: 'Le mur',
        brief: 'J−5111. Un mur de sable avance derrière toi : dedans, on ne voit plus et on étouffe. Lui, il tourne à moto autour de la tour, pour éloigner les gardes d’une fenêtre allumée. Reste devant la tempête, et rattrape-le.',
        radio: [
          r(2, V, 'Cours. Ne te retourne pas, elle est juste derrière.'),
          r(14, Z, 'Tous les soirs, je leur fais faire le tour. Pendant ce temps, personne ne la dérange.'),
          r(26, I, 'Météo de dix-neuf heures : du sable, puis du sable. Petit, rentre le camion.'),
          r(37, V, 'Combien de soirs ?'),
          r(40, Z, 'Au début, je comptais.'),
        ],
        after: [d(Z, 'Tu m’as eu. Ça arrive. Je recommence à dix-huit heures cinquante.')],
      },
      {
        spawn: 'radar', title: 'Fréquence de service',
        brief: 'On ne voit pas à dix mètres. Le radar du site, lui, voit encore. Va à deux des trois boîtiers et reste dans leur cercle de lumière : ça se branche tout seul. Les faisceaux se croisent juste au-dessus de lui.',
        radio: [
          r(2, V, 'Le premier boîtier est tout près. Reste dans son cercle jusqu’au déclic.'),
          r(14, Z, 'La fréquence zéro, c’était la sienne. La météo du soir, pour son frère. Personne d’autre n’écoutait.'),
          r(24, N, 'Moi, si.'),
          r(28, V, 'Il est tard, Nils.'),
          r(38, L, 'L’essai sera annulé, je vous le répète.'),
        ],
        after: [d(V, 'J’ai retrouvé l’ordre du lendemain. Signé la veille, à dix-huit heures. Il n’a jamais voulu annuler quoi que ce soit.')],
      },
      {
        spawn: 'canyon', title: 'Des gens d’ici',
        brief: 'Ces gardes ne protègent aucun secret. Ils ont un jeu de cartes et des familles. N’en tue aucun : contourne, fais-toi petit, fige-les avec la stase. Lui seul.',
        radio: [
          r(2, V, 'Aucun mort ce soir, à part lui. Et encore.'),
          r(12, Z, 'Le grand, c’est Marek. Il perd exprès quand elle joue.'),
          r(23, Z, 'J’ai tout essayé. Crever les pneus, couper le courant, mentir, supplier. À 13 h 41, il leur faut un volontaire, et c’est elle qui lève la main.'),
          r(41, I, 'Quelqu’un a laissé un café sur ma fenêtre. Merci, quelqu’un.'),
        ],
        after: [d(Z, 'La prochaine fois, viens sans courir. Je serai dans la cour. J’ai deux chaises.')],
      },
      {
        spawn: 'convoi', title: 'Camion 0417', finale: true, objectif: 'Il t’attend dans la cour, au pied de la tour.',
        brief: 'Tu te réveilles contre un camion en panne. Sur la portière : 0417. Le siège est réglé pour toi. La tour est droit devant. Il t’attend dans la cour, à l’abri du vent.',
        radio: [
          r(3, Z, 'C’est le mien. Le joint de culasse. Elle m’avait dit de ne pas le pousser.'),
          r(13, L, 'Une ligne, agent. Elle vivra. Je vous le mets par écrit, si vous voulez.'),
          r(21, V, 'Je ne te dirai pas quoi faire. J’ai fait ça trop longtemps.'),
          r(31, Z, 'Doucement, sur la fin. Il y a une marche qui bouge.'),
          r(41, I, 'Petit ? C’est toi qui marches dehors ?'),
        ],
        after: [],
      },
    ],
    outro: [],
  },
];

/** Seconde rencontre. Mêmes clés que FINALE : approach, unmask, stable. */
export const FINALE2 = {
  approach: [d(Z, 'Assieds-toi, si tu veux. J’ai deux chaises. La tienne est mauvaise.')],
  unmask: [
    d(Z, 'Voilà. Quatorze ans de soirées. Toujours le même soir.'),
    d(Z, 'Elle est là, derrière la vitre. Elle répare une radio et elle chante faux. Demain, à 13 h 41, elle lève la main à ma place.'),
    d(Z, 'Tire, et elle entre quand même. Pose ça, et on arrête de revenir, tous les deux. Elle mourra une fois. Une seule. Je n’ai jamais su le faire sans toi.'),
  ],
  stable: [
    d(Z, 'Attends. Compte, derrière toi.'),
    d(Z, 'Quinze. Tu les as tous ramenés. Moi, j’ai toujours été seul à lever la main.'),
    d(Z, 'Pose ça. Il faut réveiller le petit. Ce camion doit être parti avant demain midi.'),
  ],
};

export const ENDINGS2 = {
  tirer2: {
    id: 'tirer2', acte: 2, title: 'La veille', short: 'Tu as tiré, la veille du premier jour.',
    lines: [
      d(L, 'Merci, agent. L’essai aura lieu à l’heure prévue. J’avais dit « annulé » ? J’ai dû mal m’exprimer.'),
      d('', 'Le lendemain, 13 h 41, quelqu’un lève la main. Une vitre vibre. Dans un camion, un garçon se réveille.'),
      d('', 'Il court vers la tour. Il court bien. Personne ne l’a envoyé.'),
      d(V, 'Asseyez-vous. Non, l’autre chaise.'),
    ],
    epitaph: 'La boucle commence ici. Tu viens de lui faire de la place.',
  },
  poser2: {
    id: 'poser2', acte: 2, title: 'Une seule fois', short: 'Tu as posé ton arme. Vous n’êtes plus revenus.',
    lines: [
      d(Z, 'On l’écoute encore un peu. Ensuite on s’en va.'),
      d(I, 'Vingt-deux heures. La tempête tombe. Dormez bien, ceux qui écoutent.'),
      d('', 'Le lendemain, elle entre. Elle meurt une fois, comme les gens. Le Noyau ne s’allume pas.'),
      d('', 'Des années plus tard, un conducteur de tram pose deux cafés sur un banc. Il en boit un. Il rentre chez lui.'),
    ],
    epitaph: 'Aucun Noyau, aucun Institut, aucun contrat. Un frère, qui sait ce qui s’est passé.',
  },
  stable2: {
    id: 'stable2', acte: 2, title: 'Un nom dans le vent', short: 'Seize mains levées à la place de la sienne.',
    lines: [
      d(L, 'Il me fallait un volontaire. J’en compte seize. Qui sont ces gens ?'),
      d('', '13 h 41. Le prototype cherche quelqu’un à prendre deux fois. Il ne trouve personne. Il s’éteint.'),
      d('', 'Le camion démarre. Elle est assise à la place du passager. Elle proteste.'),
      d(I, 'Petit, attends ! Il y a quelqu’un dans la cour. On dirait…'),
      d('', 'Elle crie un nom dans le vent. Vous vous retournez tous les deux.'),
    ],
    epitaph: 'Stabilité : 100 %. Le camion 0417 est sorti du désert avec deux personnes à bord.',
  },
};

/** Indices de comportement, suite. Au chapitre 8, il ne fait rien comme toi : c'est l'indice. */
export const INDICES2 = {
  tenir6: d(N, 'Il tient son gobelet à deux mains. L’autre, il l’a posé à côté.'), tenir7: d(V, 'Encore deux cafés. Il en achetait déjà deux.'),
  esquive6: d(V, 'À {c}. Déjà.'), esquive7: d(Z, 'À {c}. C’est là qu’était sa place, dans le camion.'), esquive9: d(Z, 'À {c}. On est de la même maison.'),
  voix6: d(N, 'Il a crié comme vous. Vous êtes parents ?'), voix7: d(Z, 'Ça fait mal, oui. Plus tard aussi.'), voix8: d(V, 'Ce cri. Ce n’est pas ta voix.'), voix9: d(Z, 'Tu vises toujours trop bas.'),
  boite6: d(V, 'Il boite de la jambe {b}. Il n’a encore rencontré personne, pourtant.'), boite9: d(Z, 'La jambe {b}. Chez moi, c’est de naissance, maintenant.'),
  droit8: d(V, 'Il ne boite pas. Il ne se penche pas de ton côté. Il ne fait rien comme toi.'), regard9: d(Z, 'Je te vois. Je te vois toujours arriver.'),
};

/** Enregistrements 11 à 18 : deux par chapitre. */
export const LORE2 = [
  { id: 'lore-11', chapter: 6, kind: 'Fiche d’approche', title: 'Recrutement en ville', date: 'J−1096', who: 'S. Varga',
    text: 'Homme, 31 ans, conducteur de tram, service de nuit. À la case « famille », il écrit un mot, puis il le raye. Refuse. Ne demande pas combien c’est payé. Demande si l’on choisit le jour où l’on retourne. J’ai répondu que je ne comprenais pas la question. C’était vrai.' },
  { id: 'lore-12', chapter: 6, kind: 'Bande sans numéro', title: 'Rue des Halles', date: 'J−1096, 23 h 10', who: 'Nils',
    text: '« Essai du poste : il marche. J’ai capté deux fois la même conversation, à une heure d’écart. La deuxième fois, ils se trompaient moins. Si ça continue, je postule quelque part. »' },
  { id: 'lore-13', chapter: 7, kind: 'Procès-verbal', title: 'Camion 0417', date: 'J−5109', who: 'Copie remise à la famille',
    text: 'Véhicule couché à quatorze kilomètres du Site 12, tempête de sable. Conducteur, 20 ans, indemne, ne se souvient de rien. Passagère disparue. [Ajouté au crayon, dix ans après : « Je l’ai revu, ce camion. Il n’a pas une rayure. »]' },
  { id: 'lore-14', chapter: 7, kind: 'Note de frais', title: 'Deux nuits d’hôtel', date: 'J−1460', who: 'Direction',
    text: 'Objet : vérification décennale du sujet. Il travaille, il dort, il ne parle à personne. Il pose deux gobelets sur un banc et n’explique pas pourquoi. Conclusion : il ne se souvient pas. Réserve : il attend. À recontacter quand le besoin s’en fera sentir.' },
  { id: 'lore-15', chapter: 8, kind: 'Feuille de présence', title: 'Équipe d’essai', date: 'J−5110, 13 h 05', who: 'Site 12',
    text: 'Volontaire zéro : présent. Combinaison : taille 44, reprise avec des épingles. [Au dos, de la main gauche :] Si mon frère demande, je suis à la météo. Laissez-le dormir jusqu’à 14 h.' },
  { id: 'lore-16', chapter: 8, kind: 'Relevé de mesure', title: 'Deux allumages', date: 'J−5110, 13 h 41', who: 'Laboratoire du Site 12',
    text: 'Premier allumage : trois secondes, rendement nul. Second allumage : même heure, même minute, rendement hors échelle. Le registre porte deux fois le même nom. J’ai demandé qu’on corrige. On me répond que ce n’est pas une faute de frappe.' },
  { id: 'lore-17', chapter: 9, kind: 'Carnet de route', title: 'Camion 0417, veille d’essai', date: 'J−5111', who: 'Le conducteur',
    text: 'Chargé huit caisses et ma sœur. Joint de culasse fatigué. Elle dit que je conduis comme si le désert allait se déplacer. Signé un papier pour la prime : cinq minutes debout dans un costume, trois mois de salaire. Je ne lui ai pas encore dit.' },
  { id: 'lore-18', chapter: 9, kind: 'Bande zéro', title: 'Météo de dix-neuf heures', date: 'J−5111, 19 h 00', who: 'Irène',
    text: '« Ici le Site 12, pour le camion, et pour ceux qui écoutent sans rien dire. Sable jusqu’à minuit, ciel clair demain. J’ai laissé un paquet à la poste du bourg, à livrer dans dix ans. J’aime bien l’idée de parler à quelqu’un qui n’existe pas encore. Bonne nuit. »' },
];

export const REACTIONS2 = {
  ghostKilled: [
    [d(Z, 'Celui-là rentrait à pied.'), d(V, 'Tu en avais besoin, de celui-là. Plus tard.')],
    [d(V, 'Un de moins derrière toi.'), d(Z, 'Il venait juste d’apprendre à siffler.')],
    [d(V, 'Personne ne te gronde. Écoute le silence, sur la fréquence zéro.'), d(L, 'Continuez. Vous allégez le registre.')],
    [d(Z, 'Garde-les. Ce soir, il va me falloir des mains.'), d(V, 'Pas ceux-là. S’il te plaît.')],
  ],
  playerLow: [d(V, 'Mets-toi à couvert. S’il te plaît.'), d(V, 'Tu saignes. Je le vois d’ici.')],
  guardAlert: [d(V, 'Ils t’ont vu.'), d(V, 'Repéré. Ne reste pas là.')],
  ghostKilledTarget: [d(V, 'Ta trace a tiré la première.'), d(Z, 'Battu par toi. J’ai l’habitude.')],
};
/** Ce qu'on lit quand une situation de l'acte II tourne mal. Clé : la raison rendue par les règles. */
export const ECHECS = {
  repere: ['Il a changé de rue. Il ne s’assiéra plus sur ce banc.', 'Trois fois. Même distrait, un homme compte jusqu’à trois.'],
  camion: ['Le camion est dans la montagne. Il y est toujours arrivé.', 'Il a passé le dernier feu. L’Institut aura ses pièces.'],
  sosie: ['Tu viens de perdre un soir que tu n’as pas encore vécu.', 'Regarde les mains. L’autre avait déjà mal.'],
  souffle: ['Plus une citerne. La ronde continue.', 'Beaucoup de bruit, et personne dessous.'],
  epargne: ['Celui-là s’appelait quelqu’un.', 'Il perdait exprès aux cartes. Ça ne servira plus.'],
};
