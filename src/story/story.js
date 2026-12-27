// Histoire de TUER HIER. Que des données : aucun accès au jeu ni à l'interface.
// Voix : Varga (régulatrice, vouvoie, sèche, puis de moins en moins), Nils (technicien, tutoie, parle trop),
// Lété (directeur, poli), Cible Zéro (tutoie, fatigué, n'a rien contre toi).
// Ce qui est vrai, pour qui écrit la suite : le joueur signe à J+1, sans mémoire, tiré des gravats de l'explosion.
// Avant cela il a vécu un an à l'Institut comme volontaire masqué (J−365 à J+0). La cible, c'est lui, cette année-là.
// Le Noyau se nourrit d'un homme qui meurt deux fois au même endroit : chaque contrat rempli répare l'Institut.

import { CHAPTERS2, TOURNANT, ENDINGS2, FINALE2, INDICES2, LORE2, REACTIONS2, ECHECS } from './acte2.js';
export { FINALE2 };
const V = 'Varga', N = 'Nils', L = 'Lété', Z = 'Cible Zéro';
const d = (who, text) => ({ who, text });
const r = (at, who, text) => ({ at, who, text });

export const VOICES = {
  [V]: { role: 'Régulatrice', kind: 'radio' }, [N]: { role: 'Technicien des traces', kind: 'radio' },
  [L]: { role: 'Directeur de l’Institut', kind: 'radio' }, [Z]: { role: 'Fréquence zéro', kind: 'target' }, 'Irène': { role: 'Météo du Site 12', kind: 'radio' },
};

export const CHAPTERS = [
  {
    id: 'c1', era: 'nuit', number: 1, title: 'Cible Zéro', date: 'J+0, 23 h 40',
    synopsis: 'Un homme masqué, une nuit d’orage, un contrat qui tient en une ligne.',
    intro: [
      d(V, 'Asseyez-vous. Non, l’autre chaise. Bon. Comme vous voulez.'),
      d(V, 'Hier soir, 23 h 41, le Noyau a explosé. Un homme était devant, masqué. On l’appelle Cible Zéro.'),
      d(V, 'Vous retournez hier, à 23 h 40. Vous le tuez avant qu’il touche à quoi que ce soit.'),
      d(V, 'Dites quelque chose, pour la radio… Merci. Signez là. De la main droite, si la gauche vous fait encore mal.'),
    ],
    loops: [
      {
        spawn: 'hangar', title: 'Une ligne',
        brief: 'Tue Cible Zéro. Elle fait sa ronde sur la terrasse du Noyau. Les débris sont figés en l’air : l’explosion a déjà commencé. Marche dessus.',
        radio: [
          r(2, V, 'Vous êtes hier. Le Noyau est au centre. La cible aussi.'),
          r(11, N, 'Moi c’est Nils, je m’occupe des traces. Les blocs en l’air tiennent ton poids. Enfin, sur le papier.'),
          r(24, V, 'Les gardes ne savent pas qui vous êtes. Ils tireront. Ne le prenez pas pour vous.'),
          r(42, N, 'Il marche toujours dans le même ordre. Quatre points, quatre pauses. Toi aussi tu tournes en rond quand tu réfléchis, non ?'),
          r(70, V, 'Prenez votre temps. Vous ne l’aurez qu’une fois.'),
        ],
        after: [d(V, 'Cible abattue.'), d(N, 'Euh. Elle est encore là. Sur la terrasse. Même heure, même homme.'), d(V, 'Alors on recommence.')],
      },
      {
        spawn: 'debris', title: 'Encore',
        brief: 'Même homme, même heure, mais plus tôt : ta trace part en même temps que toi et tirera quand tu as tiré. Les gardes ont une radio. Si l’un d’eux appelle, la cible s’enfuit.',
        radio: [
          r(2, N, 'La silhouette claire, là-bas, c’est toi. Tout à l’heure. Elle refait tout pareil.'),
          r(12, V, 'Si elle tire la première, la mission est nulle. Passez devant.'),
          r(25, N, 'Tu peux aussi l’abattre. Techniquement. Je dis ça, je ne dis rien.'),
          r(42, L, 'Ne vous attachez pas à vos traces. Ce ne sont que des restes.'),
        ],
        after: [d(N, 'Plus rapide. Le Noyau a changé de bruit. On dirait qu’il respire mieux.'), d(L, 'C’est exactement ce que l’on vous demande.')],
      },
      {
        spawn: 'crete', title: 'Le portillon',
        brief: 'Cette fois, le Noyau s’effondre pendant que tu descends de la crête. Tu as 34 secondes. Trois vannes de purge sont sur ta route : chacune te rend 12 secondes.',
        radio: [
          r(2, V, 'La tour ne tiendra pas. Purgez les vannes en descendant.'),
          r(13, N, 'Tiens. Le portillon vient de s’ouvrir pour toi. Tu as un badge ?'),
          r(17, V, 'Il n’a pas de badge.'),
          r(20, N, 'C’est bien ce que je dis.'),
          r(40, N, 'Je compte tes traces pour le rapport. Trois. Tu en as laissé deux. J’ai dû cligner des yeux.'),
        ],
        after: [d(V, 'Nils, refaites le compte des traces.'), d(N, 'Je l’ai refait. Trois.')],
      },
      {
        spawn: 'quai', title: 'Le même geste',
        brief: 'Quai Sud, trois traces devant toi. Un bouclier couvre la cible, nourri par trois relais. Coupes-en deux, dans l’ordre que tu veux. Tes traces l’ont déjà fait, hier.',
        radio: [
          r(2, V, 'Bouclier actif. Coupez deux relais avant de tirer.'),
          r(12, N, 'Je peux dire un truc idiot ? Il se frotte la paume gauche avant de repartir. Chaque fois.'),
          r(19, V, 'Beaucoup de gens font ça.'),
          r(23, N, 'L’agent le fait.'),
          r(26, V, 'Libérez la ligne.'),
        ],
        after: [d(V, 'Heure du décès confirmée. Rentrez.'), d(N, 'Le toit du hangar est réparé. Personne n’a réparé le toit du hangar.')],
      },
    ],
    outro: [
      d(L, 'Regardez. Des vitres. Hier encore, il n’y en avait plus une.'),
      d(V, 'Le Noyau a quand même sauté, un peu plus tard. Et la cible est vivante. Trente jours plus tôt.'),
      d(L, 'On n’enfonce pas un clou d’un seul coup. Remontez d’un mois.'),
    ],
  },
  {
    id: 'c2', era: 'crepuscule', number: 2, title: 'Les restes', date: 'J−30, 20 h 10',
    synopsis: 'Les traces sont trop nombreuses. Quelqu’un d’autre court ici.',
    intro: [
      d(N, 'J−30. Le Noyau crache de la cendre tous les soirs, et tout le monde trouve ça normal.'),
      d(L, 'Vos traces vous gênent ? Tirez dessus. On ne tient pas ce genre de compte.'),
      d(N, 'Moi, si. Et lui, là, il se frotte encore la main.'),
    ],
    loops: [
      {
        spawn: 'barrage', title: 'Cendre',
        brief: 'J−30. La cendre est si épaisse qu’on ne voit pas la terrasse. La cible y fait l’aller-retour. Écoute son pas : à chaque battement, tu sauras où elle est.',
        radio: [
          r(2, V, 'On ne voit rien. Écoutez-le marcher.'),
          r(14, N, 'Dos au mur, face à la porte. J’ai un collègue qui s’assoit comme ça à la cantine. Enfin. J’avais.'),
          r(30, V, 'Qui ?'),
          r(33, N, 'Un volontaire. On ne voyait jamais leur tête. Il prenait deux cafés et il en laissait un.'),
        ],
        after: [d(V, 'Tir propre.'), d(V, 'Deux cafés, vous dites.')],
      },
      {
        spawn: 'foret', title: 'Trop de monde',
        brief: 'Nils recense cinq traces au lieu d’une, et quatre silhouettes masquées autour du Noyau. Trois sont des copies : elles scintillent. Une balle dans une copie prévient l’original.',
        radio: [
          r(2, N, 'Bon. Cinq traces. Je les ai comptées avec le doigt.'),
          r(10, V, 'Il n’a couru qu’une fois ici.'),
          r(13, N, 'Je sais. Les quatre autres connaissent quand même le chemin.'),
          r(30, L, 'Des échos de calibrage. Concentrez-vous sur la cible.'),
          r(46, N, 'Un écho, ça ne se retourne pas pour te laisser passer.'),
        ],
        after: [d(N, 'J’ai daté la plus vieille trace. Elle a couru avant qu’on t’engage.'), d(V, 'Avant de combien ?'), d(N, 'La machine affiche « toujours ».')],
      },
      {
        spawn: 'ravin', title: 'Fréquence zéro',
        brief: 'La cible porte un écran qui arrête tout de face. Le ravin te cache jusqu’à la dalle : contourne, et frappe dans le dos. Si quelqu’un te parle, ne réponds pas.',
        radio: [
          r(2, V, 'Son écran arrête tout de face. Et quelqu’un écoute.'),
          r(14, Z, 'Tu passes par le ravin. Moi aussi, je serais passé par le ravin.'),
          r(20, V, 'Qui a ouvert ce canal ?'),
          r(23, N, 'Personne. Il est ouvert avec le code de l’agent.'),
          r(38, Z, 'Doucement sur la dernière marche. Elle bouge.'),
        ],
        after: [d(V, 'Il vous a parlé. Ne me dites pas ce que ça vous a fait. Écrivez-le.')],
      },
      {
        spawn: 'labyrinthe', title: 'Même chemin',
        brief: 'La cible saute d’un coin à l’autre de la terrasse, toutes les neuf secondes, toujours dans le même ordre. Ne va pas où elle est. Va où elle sera.',
        radio: [
          r(2, N, 'À gauche, puis… ah. Tu y es déjà. Tu as lu le plan ?'),
          r(9, V, 'Nous ne lui avons pas donné de plan.'),
          r(20, Z, 'Chaque trace que tu abats, c’est un matin que tu ne retrouveras pas.'),
          r(28, L, 'Il cherche à vous ralentir. C’est tout ce qui lui reste.'),
          r(44, Z, 'Tu recharges trop tôt. Tu l’as toujours fait.'),
        ],
        after: [d(N, 'Vingt-neuf cartouches sur trente et il recharge. C’est vrai que tu fais ça.')],
      },
    ],
    outro: [
      d(V, 'J’ai demandé le registre des volontaires. On m’a dit qu’il n’y en avait jamais eu.'),
      d(N, 'Alors j’ai mangé un an en face d’un type qui n’existe pas.'),
      d(L, 'L’agent ne se plaint pas, lui. Remontez-le de cinq mois.'),
    ],
  },
  {
    id: 'c3', era: 'zenith', number: 3, title: 'L’empreinte', date: 'J−180, 12 h 00',
    synopsis: 'Plein soleil. Plus rien ne peut se cacher, surtout pas une voix.',
    intro: [
      d(V, 'Midi. Pas une ombre où se cacher. Il marche sur la dalle, au soleil.'),
      d(N, 'J’ai passé sa voix au comparateur. On l’a déjà dans la base. C’est… tes réglages radio.'),
      d(L, 'Le comparateur est cassé.'),
    ],
    loops: [
      {
        spawn: 'hangar', title: 'Midi',
        brief: 'J−180. La cible traverse la dalle à découvert, avec trois gardes autour d’elle, et sort par la porte nord au bout d’une minute et quart. Coupe-lui la route.',
        radio: [
          r(2, V, 'Il est sous escorte. Il sort par le nord dans une minute.'),
          r(15, Z, 'Le hangar. Il y a une veste pendue à gauche en entrant. Regarde la taille.'),
          r(23, V, 'N’entrez pas dans son jeu.'),
          r(40, N, 'Elle est à ta taille, la veste. Je la vois à la caméra. Pardon.'),
        ],
        after: [d(V, 'Dans la poche de la veste, il y avait un badge. 0417.'), d(N, 'Le portillon de la crête s’était ouvert pour le 0417.')],
      },
      {
        spawn: 'foret', title: 'Le comparateur',
        brief: 'Un garde lourd se tient toujours entre la cible et toi. C’est lui qui porte le bouclier. Fais-le tomber d’abord : dans le dos, dans les jambes ou à la tête.',
        radio: [
          r(2, N, 'Trois passages. Trois fois le même nom de fichier. Le tien.'),
          r(9, V, 'Nils.'),
          r(11, N, 'Une voix peut ressembler à une voix !'),
          r(27, Z, 'Demande-lui ce qu’elle a mis dans le tiroir.'),
          r(35, V, '… Continuez, agent. S’il vous plaît.'),
        ],
        after: [d(V, 'C’est la première fois que je dis « s’il vous plaît » sur cette fréquence. Vous l’avez remarqué. Lui aussi.')],
      },
      {
        spawn: 'debris', title: 'Ce qu’il répare',
        brief: 'La cible court sur la passerelle haute, autour de la tour. Monte par le toit des bureaux, à l’ouest, et rattrape-la. Ou reste en bas, et vise bien.',
        radio: [
          r(2, N, 'J’ai superposé les plans. Chaque mur réparé correspond à une de tes réussites. À la seconde près.'),
          r(14, L, 'Un travail bien fait laisse des traces. C’est votre domaine, Nils.'),
          r(28, Z, 'Tu ne les empêches pas d’exploser. Tu les paies.'),
          r(43, V, 'Directeur, de quoi se nourrit le Noyau, exactement ?'),
          r(49, L, 'De régularité.'),
        ],
        after: [d(V, 'Il lui faut un homme, le même, qui meurt deux fois au même endroit. J’ai trouvé la note. Elle est signée de l’Institut.')],
      },
      {
        spawn: 'quai', title: 'À découvert',
        brief: 'Plein soleil, ligne droite, une seule balle dans le fusil à rail. Il ne s’enfuira pas. Si tu le manques, il te reste la lame, et chaque garde que tu abats avec te rend une balle.',
        radio: [
          r(2, V, 'Vous n’êtes pas obligé d’aimer ça.'),
          r(12, Z, 'Je pourrais courir encore. Tu y as pensé ? Une seule balle. Cette fois, je reste là.'),
          r(22, Z, 'J’attends que tu demandes pourquoi.'),
          r(40, N, 'Le directeur a coupé mon micro ce matin. Je passe par le tien. Il marche partout, ton micro.'),
        ],
        after: [d(L, 'Excellent. Le Noyau n’a jamais été aussi stable. Un dernier effort, ou deux.')],
      },
    ],
    outro: [
      d(L, 'C’est fini. Le Noyau est stable. Rentrez chez vous, agent. Et merci.'),
      d(Z, 'Tu pars où ?'),
      d(V, 'C’est moi qui leur donnais le masque, l’hiver. Il y en avait un qui prenait toujours la mauvaise chaise.'),
      d(L, 'Vous êtes relevée, Varga. L’agent repart ce soir.'),
    ],
  },
  {
    id: 'c4', era: 'neige', number: 4, title: 'Main gauche', date: 'J−300, 08 h 20',
    synopsis: 'La neige garde les pas. Les tiens étaient là avant toi.',
    intro: [
      d(V, 'Il a neigé toute la nuit. Une seule piste traverse la dalle. J’ai mesuré la foulée. C’est la vôtre.'),
      d(N, 'Le volontaire 0417 s’est brûlé la paume gauche, cet hiver-là. Sur une vanne.'),
      d(V, 'Agent. Retirez votre gant… Remettez-le.'),
    ],
    loops: [
      {
        spawn: 'barrage', title: 'La piste',
        brief: 'J−300. Personne ne sait où est la cible ce matin, mais elle a laissé des pas dans la neige, du barrage jusqu’à elle. Mets les tiens dedans. Ils tombent juste.',
        radio: [
          r(2, V, 'Suivez ses pas. Ils vont jusqu’à lui.'),
          r(14, N, 'Même appui, même défaut du pied droit. C’est ta semelle ou c’est la sienne ?'),
          r(29, Z, 'C’est le matin où je me suis brûlé. Tu devrais t’en souvenir. Ta main s’en souvient.'),
          r(45, V, 'Vous n’êtes pas forcé de tirer vite. Je sais. Si. Vous l’êtes.'),
        ],
        after: [d(V, 'Je l’avais soigné, ce matin-là. Il m’avait dit merci avec votre voix.')],
      },
      {
        spawn: 'debris', title: 'La régulatrice',
        brief: 'Trois tourelles couvrent l’arrivée est. Un pupitre en hauteur ou un pupitre au bout du quai les coupe toutes. Tu peux aussi passer entre deux rafales.',
        radio: [
          r(2, L, 'Ici Lété. Je reprends l’antenne. Tout droit, je vous prie.'),
          r(12, V, 'Il ment, le tout droit est miné de tourelles. Prends par le haut.'),
          r(17, N, 'Elle vient de te tutoyer.'),
          r(20, V, 'Je sais ce que je viens de faire.'),
          r(38, Z, 'Elle a mis onze mois, la première fois.'),
        ],
        after: [d(V, '« La première fois. » Combien de fois avons-nous eu cette conversation ?'), d(N, 'Je compte dix-neuf traces. On en est à la quatorzième boucle.')],
      },
      {
        spawn: 'ravin', title: 'Le tiroir',
        brief: 'Tes chargeurs sont restés dans le tiroir de Varga. Il te reste la lame. Reste à couvert dans le ravin, et arrive vite.',
        radio: [
          r(2, V, 'Je ne vais pas te dire ce que c’est. Tu le sais depuis le portillon.'),
          r(15, Z, 'Laisse-la, Solène. Il a le droit d’être le dernier au courant.'),
          r(20, V, 'Personne ici ne connaît mon prénom.'),
          r(24, Z, 'Tu me l’as dit un mardi.'),
          r(43, L, 'Le contrat, agent. Une ligne. Tenez-vous-y.'),
        ],
        after: [d(L, 'Vous pourriez vous arrêter. Vous retrouveriez alors votre lit, votre migraine, et aucun nom à mettre sur la porte. Je vous attends en bas.')],
      },
      {
        spawn: 'crete', title: 'Neige pleine',
        brief: 'Rien ne traverse son bouclier de près, sauf une balle de rail tirée d’assez loin. Trouve un perchoir au-dessus du barrage, à plus de 45 mètres, et vise bien.',
        radio: [
          r(2, N, 'Vise de loin. D’ici ils sont beaux, quand même. On dirait une cordée.'),
          r(14, V, 'S’il en reste, laisse-les vivre. Je n’ai pas de raison scientifique.'),
          r(28, Z, 'Moi j’en ai une. Un homme entier, le Noyau ne sait pas le digérer.'),
          r(46, Z, 'On se voit demain matin. Enfin, demain. Tu m’as compris.'),
        ],
        after: [d(V, 'Il reste une date. Je l’ai écrite de ma main, il y a un an.')],
      },
    ],
    outro: [
      d(N, 'J−365, 6 h 05. « Arrivée d’un volontaire par la navette du lac. »'),
      d(V, 'Il avait un sac, et froid. Je lui ai donné un masque, un numéro et un stylo.'),
      d(L, 'Tuez-le avant qu’il signe. Et on n’en parle plus.'),
      d(Z, 'Viens. Je te garde la mauvaise chaise.'),
    ],
  },
  {
    id: 'c5', era: 'aube', number: 5, title: 'Avant de signer', date: 'J−365, 06 h 05',
    synopsis: 'Le matin de l’inscription.',
    intro: [
      d(V, 'Tout est neuf. Ça sent la peinture. Je suis à l’accueil, un an plus jeune, et j’y crois.'),
      d(N, 'Je ne suis pas encore embauché. Si je disparais en pleine phrase, ne t’inqu'),
      d(V, 'Il est sur la terrasse. Il regarde le lac. Il n’a encore rien fait à personne.'),
    ],
    loops: [
      {
        spawn: 'foret', title: 'Peinture fraîche',
        brief: 'J−365. Deux disjoncteurs nourrissent son bouclier, de chaque côté de l’entrée ouest. Le premier se réarme au bout de 22 secondes : coupe le second avant.',
        radio: [
          r(2, V, 'Deux disjoncteurs. Le premier se réarme vite. Courez.'),
          r(16, Z, 'Tu vois le banc, sous la rampe ? J’ai failli repartir, assis là.'),
          r(32, V, 'Personne ne m’a dit qu’il avait hésité.'),
          r(37, Z, 'Tu ne l’as pas demandé.'),
        ],
        after: [d(L, 'Le Noyau n’a plus une fissure. Continuez.')],
      },
      {
        spawn: 'ravin', title: 'Aucun bruit',
        brief: 'Pistolet silencieux et lame, rien d’autre. Si l’alarme sonne, il s’enfuit. Les traces se taisent aussi : certaines ralentissent en approchant de la terrasse.',
        radio: [
          r(2, V, 'Tes traces ne suivent plus tout à fait ton trajet. Elles regardent.'),
          r(17, Z, 'La première fois que je t’ai vu venir, j’ai cru que c’était un miroir mal réglé.'),
          r(33, L, 'Ne l’écoutez pas. Il n’a rien à perdre.'),
          r(38, Z, 'Si. Toi.'),
        ],
        after: [d(V, 'Deux boucles. Je serai à l’accueil quand il descendra. Je ne saurai pas te reconnaître.')],
      },
      {
        spawn: 'labyrinthe', title: 'Sans plan',
        brief: 'Son bouclier s’ouvre avec un badge 0417. Il y en a trois dans le labyrinthe : un seul suffit. Prends celui de ton chemin. Tu y as passé l’hiver.',
        radio: [
          r(2, V, 'Tu n’as plus besoin de moi, ici. Tu n’en as jamais eu besoin.'),
          r(18, L, 'L’avant-dernière. Ne ralentissez pas maintenant.'),
          r(30, Z, 'Tu sais pourquoi tu ne trouves pas ton nom ? Tu tires dessus depuis le début.'),
        ],
        after: [d(L, 'Encore une. Et plus personne ne viendra après vous.'), d(V, 'C’est ce qu’il m’avait dit aussi. Mot pour mot.')],
      },
      {
        spawn: 'quai', title: 'Le quai', finale: true,
        brief: 'La navette vient de repartir. Il y a des pas mouillés sur le quai, et tes bottes sont mouillées. Il t’attend en haut.',
        radio: [
          r(2, Z, 'Prends ton temps. Pour une fois, personne ne court.'),
          r(14, L, 'Une ligne, agent.'),
          r(22, V, 'Le formulaire est sur mon bureau. Il n’est pas signé. Je voulais que tu le saches.'),
          r(36, Z, 'Approche. Je veux juste que tu voies à qui tu fais ça.'),
        ],
        after: [],
      },
    ],
    outro: TOURNANT,
  },
  ...CHAPTERS2,
];
/** Les deux actes : rang du premier chapitre, titre, ce que dit la frise aux deux bouts. */
export const ACTES = [
  { de: 0, a: 4, titre: 'Acte I', nom: 'L’Institut', debut: 'La nuit de l’explosion', fin: 'Un an plus tôt' },
  { de: 5, a: 8, titre: 'Acte II', nom: 'La première fois', debut: 'Trois ans plus tôt', fin: 'Quatorze ans plus tôt' },
];
export const acteDe = c => c >= ACTES[1].de ? 1 : 0;

/** Paroles de la rencontre finale, dites par la cible quand on approche (actors.setFinale). */
export const FINALE = {
  approach: [d(Z, 'Voilà. Plus près. Je ne suis pas armé, tu le sais bien.')],
  unmask: [
    d(Z, 'Approche. Plus près. Oui. C’est toi, là-dedans. Ça ne rend rien d’autre.'),
    d(Z, 'Dans dix minutes je descends signer. Dans un an, tout saute. Tu te réveilles sans moi, et on te tend le même stylo.'),
    d(Z, 'Tire, et ça recommence. Pose ton arme, et on n’aura jamais été là. Ne me demande pas quoi faire. Je ne m’écoute jamais.'),
  ],
  stable: [
    d(Z, 'Attends. Regarde derrière toi.'),
    d(Z, 'Ils sont tous là. Tu n’en as pas abattu un seul.'),
    d(Z, 'Alors on peut faire autrement. Pose ça. On descend ensemble.'),
  ],
};

export const ENDINGS = {
  tirer: {
    id: 'tirer', title: 'Une ligne', short: 'Tu as tiré.',
    lines: [
      d(L, 'Parfait. Descendez. Et rapportez le masque, il est à nous.'),
      d('', 'Il est encore tiède. Il te va.'),
      d(V, 'Asseyez-vous. Non, l’autre chaise.'),
      d('', 'Un an plus tard, 23 h 40. Quelqu’un arrive par le quai. Il court bien.'),
    ],
    epitaph: 'La boucle est fermée. L’Institut Lété n’a jamais été en meilleur état.',
  },
  poser: {
    id: 'poser', title: 'Page blanche', short: 'Tu as posé ton arme.',
    lines: [
      d(L, 'Agent. Reprenez cette arme. Agent ?'),
      d(Z, 'Il y a une navette à sept heures. Je crois que je vais la prendre.'),
      d('', 'À chaque pas, tu te souviens d’un peu moins de choses. Ça ne fait pas mal.'),
      d(V, 'Personne ne s’est présenté ce matin. Je note… rien. Je ne note rien.'),
    ],
    epitaph: 'Aucun volontaire n’a signé. Aucun agent n’a été engagé. Quelqu’un, ailleurs, boit deux cafés.',
  },
  stable: {
    id: 'stable', title: 'Dix-neuf témoins', short: 'Tu n’as tué personne de ceux que tu as été.',
    lines: [
      d(L, 'Que font-ils ? Varga, que font-ils ?'),
      d(V, 'Ils sont au complet, monsieur. Il n’a plus personne à avaler, votre Noyau.'),
      d('', 'La machine s’arrête sans bruit. Le banc, la vanne, les deux cafés : tout revient. Le deuxième était pour elle.'),
      d(Z, 'Alors. Tu l’as retrouvé, ce nom ?'),
      d('', 'Tu le dis à voix haute. Il répond en même temps que toi.'),
    ],
    epitaph: 'Stabilité : 100 %. Le formulaire est resté blanc. Vous êtes repartis à deux par la navette de sept heures.',
  },
  ...ENDINGS2,
};
/** Paroles de la rencontre du chapitre c (0 à 8). */
export const finaleDe = c => acteDe(c) ? FINALE2 : FINALE;
/** Fausse fin, au bout de l'époque 3 : elle a tout d'une vraie. */
export const FAUSSE_FIN = { title: 'Contrat rempli', text: 'Le Noyau est stable. La cible ne reviendra plus. Tu peux rentrer chez toi.', credits: [['Un contrat de', 'l’Institut Lété'], ['Régulatrice', 'S. Varga'], ['Technicien des traces', 'Nils'], ['Agent', '…………………']] };
/** Ce que la radio dit d'un indice, une seule fois par partie. Clé : indice + numéro de chapitre. {c} côté de l'esquive, {b} côté de la blessure. */
export const INDICES = {
  paume1: d(N, 'Il se frotte la main gauche. Regarde. Chaque fois qu’il s’arrête.'), paume2: d(N, 'La main gauche, encore. Tu fais ça aussi, tu sais.'),
  esquive2: d(N, 'Il s’est penché à {c}. C’est ton côté, ça.'), esquive3: d(V, 'Il esquive à {c}. Comme vous.'), esquive4: d(Z, 'À {c}, toujours. On ne se refait pas.'),
  voix2: d(N, 'Tu t’es fait mal ? Ah. Non. C’était lui.'), voix3: d(N, 'Ce cri. J’ai le même dans tes enregistrements.'), voix4: d(V, 'J’ai cru que c’était toi. Encore.'),
  boite3: d(V, 'Il boite de la jambe {b}. C’est là que vous l’aviez touché. Mais c’était… après.'), boite4: d(N, 'Tu lui as tiré dessus dans cinq mois, et il boite déjà.'), boite5: d(Z, 'La jambe, oui. Tu ne t’en souviens pas encore.'),
  salut4: d(V, 'Il lève la main. Il… vous salue, je crois.'),
  ...INDICES2,
};
/** Dernière boucle de la carrière ? */
export const derniere = (c, l) => c === CHAPTERS.length - 1 && l === 3;
/** Fin atteinte. stable n'est ouverte que si aucune trace n'a été tuée dans l'acte (ghostKills : total de l'acte). */
export function pickEnding({ shot, ghostKills = 1, acte = 0 }) { return (shot ? 'tirer' : ghostKills === 0 ? 'stable' : 'poser') + (acte ? '2' : ''); }

// Enregistrements à ramasser. Deux par chapitre ; chapter : 1 à 9.
export const LORE = [
  { id: 'lore-1', chapter: 1, kind: 'Bande 001', title: 'Réglage radio', date: 'J+1, 07 h 12', who: 'Voix non identifiée',
    text: '« Un, deux. Un, deux. Qu’est-ce que je dis ? Bon. Il y a une marche qui bouge, en bas du ravin. » [Note de l’opérateur : l’agent n’a pas encore visité le site.]' },
  { id: 'lore-2', chapter: 1, kind: 'Fiche d’infirmerie', title: 'Admission de 23 h 58', date: 'J+0, 23 h 58', who: 'Infirmerie de l’Institut',
    text: 'Homme, la trentaine, dégagé des gravats au pied du Noyau. Aucun papier. Masque fondu, retiré. Ne sait plus son nom. Brûlure de la paume gauche : ancienne, sans rapport avec l’accident. Direction informée. La direction demande un stylo.' },
  { id: 'lore-3', chapter: 2, kind: 'Bande 114', title: 'Cantine', date: 'J−41', who: 'Nils',
    text: '« Pour le journal des traces : rien à signaler. Pour le mien : le 0417 a encore laissé son deuxième café. Je lui ai demandé pour qui. Il a dit : pour quelqu’un qui a commencé avant moi. Je ne sais pas s’il plaisantait, avec le masque. »' },
  { id: 'lore-4', chapter: 2, kind: 'Note interne', title: 'Comptage des traces', date: 'J−33', who: 'Direction',
    text: 'Il est rappelé au personnel technique que le nombre de traces n’a pas à être comparé au nombre de missions. Toute différence est un écho. Tout écho est normal. Merci de cesser de leur dire bonjour.' },
  { id: 'lore-5', chapter: 3, kind: 'Note technique', title: 'Régime du Noyau', date: 'J−190', who: 'Direction',
    text: 'Le rendement double quand le même sujet s’éteint deux fois au même point. Il triple si c’est la même main. Rechercher un sujet sans famille, régulier, qui ne pose pas de questions. À défaut, un sujet qui oublie les réponses.' },
  { id: 'lore-6', chapter: 3, kind: 'Bande 207', title: 'Exercice de tir', date: 'J−184', who: 'Instructeur du labyrinthe',
    text: '« 0417, encore. Tu recharges à vingt-neuf. Il te reste vingt-neuf balles et tu recharges. Qui t’a appris ça ? » [Silence.] « Eh bien, quand tu le croiseras, dis-lui d’arrêter. »' },
  { id: 'lore-7', chapter: 4, kind: 'Dossier médical', title: 'Matricule 0417', date: 'J−300, 09 h 05', who: 'S. Varga, garde de nuit',
    text: 'Vanne de purge ouverte à main nue pour dégager un collègue. Paume gauche brûlée. Pansement fait. Refuse d’aller dormir. Retire son masque dix secondes pour boire. Je n’ai pas à le noter, mais c’était un visage qu’on n’oublie pas. Je l’espère.' },
  { id: 'lore-8', chapter: 4, kind: 'Lettre non envoyée', title: 'Mardi', date: 'J−271', who: '0417',
    text: 'J’ai dit mon nom à quelqu’un aujourd’hui, pour qu’il soit gardé à deux endroits. On m’a dit le sien en échange. Je vois parfois un homme courir sur la dalle, très vite, comme s’il était en retard. Je le salue. Il ne salue jamais.' },
  { id: 'lore-9', chapter: 5, kind: 'Formulaire A-1', title: 'Engagement volontaire', date: 'J−365, 06 h 15', who: 'Accueil de l’Institut',
    text: 'Je soussigné ………………… accepte de porter un masque, un numéro, et de rester un an. J’ai compris que l’Institut pourra me rappeler ensuite, et que je n’en garderai pas le souvenir. Signature : [case vide, encre encore fraîche sur le sous-main].' },
  { id: 'lore-10', chapter: 5, kind: 'Bande 000', title: 'Avant la première bande', date: 'Sans date', who: 'Cible Zéro',
    text: '« Si tu écoutes ça, tu les as toutes ramassées. Tu ramasses toujours tout. J’en ai laissé une de plus à chaque tour, pour voir si tu finirais par ralentir. Il y a une fin où on ne tire sur personne. Pas même sur ceux qui courent devant toi. Tu y es déjà presque arrivé. »' },
  ...LORE2,
];
/** Retrouve un enregistrement par identifiant ('lore-3', 3) ; sinon null. */
export function loreById(id) { const n = parseInt(String(id).replace(/\D/g, ''), 10); return LORE.find(l => l.id === id) || LORE[n - 1] || null; }

// Répliques brèves déclenchées par l'action, choisies par l'interface quand la radio est libre. Clés 'x' ou 'x:chapitre'.
const parActe = (a, b) => [a, a, a, a, a, b]; // une liste par chapitre, la dernière vaut pour la suite
export const REACTIONS = {
  ghostKilled: [
    [d(N, 'Tu viens de te tirer dessus. Je note l’heure.'), d(L, 'Un reste de moins.'), d(V, 'La stabilité baisse. Vous l’avez senti ?')],
    [d(N, 'Il s’est retourné avant. Il t’avait vu.'), d(Z, 'Celui-là savait encore siffler.'), d(L, 'Voilà. Rien de grave.')],
    [d(Z, 'C’était un bon jour, celui que tu viens de perdre.'), d(N, 'Arrête. Enfin, si tu peux.')],
    [d(V, 'Pas eux. Tu as le choix, pour eux.'), d(Z, 'J’avais encore son odeur de neige.')],
    [d(V, 'Tu perds des morceaux.'), d(Z, 'Il en reste. Fais attention à ceux-là.')],
    ...REACTIONS2.ghostKilled,
  ],
  ghostKilledTarget: parActe([d(V, 'Votre trace a tiré la première.'), d(N, 'Battu. Par toi. C’est une victoire si on ne regarde pas longtemps.')], REACTIONS2.ghostKilledTarget),
  playerLow: parActe([d(V, 'Couvrez-vous. Le Noyau n’a pas besoin de vous blessé.'), d(N, 'Tu saignes sur mes graphiques.')], REACTIONS2.playerLow),
  guardAlert: parActe([d(V, 'Ils vous ont vu.'), d(N, 'Repéré. Bouge.')], REACTIONS2.guardAlert),
};

// Écran de résultat : phrase choisie selon l'issue. {n} secondes d'écart, {g} fantômes tués.
export const RESULTS = {
  first: ['Première trace posée. La prochaine fois, elle courra devant toi.', 'Voilà le temps à battre. C’est le tien.'],
  again: ['Même homme, même nuit. Pas tout à fait le même temps.', 'Tu connais le chemin. Lui aussi, peut-être.', 'Ta trace d’avant s’efface un peu.'],
  head: ['Une balle, à la hauteur du masque.', 'Il n’a pas eu le temps de se tourner vers toi.', 'Net. Il aurait fait pareil.'],
  blade: ['Assez près pour l’entendre respirer.', 'À la lame. Tu connaissais la distance.', 'Il a reconnu ton pas avant la lame.'],
  narrow: ['{n} s. Ta trace avait déjà le doigt sur la détente.', 'Un souffle d’avance sur toi-même.'],
  crushing: ['{n} s d’avance. Ta trace est encore dans les escaliers.', 'Hier, tu étais lent.'],
  ghosts: ['{g} de tes traces ne finiront pas leur course. Quelqu’un les attendait.', 'Plus rapide, et moins nombreux.'],
  untouched: ['Toutes tes traces sont encore debout. Garde-les.', 'Personne n’est tombé, sauf lui.'],
  win: ['Plus tôt que toi. C’est tout ce qui compte.', 'Il tombe. Il est déjà debout ailleurs.', 'Le Noyau change de bruit.', 'Contrat rempli. Encore.'],
  beatenByGhost: ['Ta trace a tiré la première.', 'Tu as perdu contre quelqu’un qui savait déjà tout.', 'Hier, tu as été meilleur.', 'Même homme, meilleur chemin.'],
  beatenByFriend: ['Un autre a tiré avant toi.', 'Quelqu’un voulait ce passé plus que toi.'],
  dead: ['Tes traces, elles, continuent.', 'Le béton est froid, même quand il est neuf.', 'Quelqu’un signera à ta place.', 'Tu n’as pas de nom à mettre sur la plaque.'],
  fall: ['Le vide aussi était là hier.', 'Tu as compté une plateforme de trop.'],
  ghostShot: ['Abattu par toi-même. Il avait ses raisons.'],
  crushed: ['La route était à quelqu’un d’autre.', 'Deux phares, puis plus rien.', 'Regarde des deux côtés. Et derrière, dans le temps.'],
  crushedByGhost: ['Écrasé par toi-même. Tu conduisais bien.', 'Hier, tu n’as pas freiné.', 'Ta trace tenait le volant. Toi, tu étais devant.'],
  drowned: ['L’eau de l’an dernier est aussi froide.', 'Personne ne plonge deux fois dans le même lac. Toi, si.'],
  timeout: ['Le Noyau n’a pas attendu.', 'Trop tard, d’un an ou d’une seconde.'],
};
const RANK_NOTES = { S: 'Personne ne courra plus vite. Sauf toi, demain.', A: 'Il reste une seconde, quelque part dans un virage.', B: 'Le chemin est bon. Pas encore le rythme.', C: 'Il est mort. C’est le minimum.' };
export function rankNote(rank) { return RANK_NOTES[rank] || ''; }

/** Phrase de résultat, stable pour un même `data` (graine = temps). */
export function resultText(data = {}) {
  const { won, reason = '', delta, ghostKills = 0, headshot, timeToBeat, time = 0 } = data;
  const has = (...w) => w.some(k => String(reason).toLowerCase().includes(k));
  let pool;
  if (!won) pool = ECHECS[reason] ? ECHECS[reason] : has('ecrase-trace') ? RESULTS.crushedByGhost : has('ecrase') ? RESULTS.crushed : has('noyade') ? RESULTS.drowned : has('remote', 'friend', 'joueur') ? RESULTS.beatenByFriend : has('ghostshot', 'ghost-shot') ? RESULTS.ghostShot : has('ghost', 'fant', 'trace') ? RESULTS.beatenByGhost : has('fall', 'chute', 'void', 'water') ? RESULTS.fall : has('time', 'temps') ? RESULTS.timeout : RESULTS.dead;
  else if (has('lame', 'blade')) pool = RESULTS.blade;
  else if (timeToBeat == null) pool = data.best != null ? RESULTS.again : RESULTS.first;
  else if (headshot) pool = RESULTS.head;
  else if (ghostKills > 0) pool = RESULTS.ghosts;
  else if (Math.abs(delta) < 1) pool = RESULTS.narrow;
  else if (Math.abs(delta) > 12) pool = RESULTS.crushing;
  else pool = (time * 100 | 0) % 3 ? RESULTS.win : RESULTS.untouched;
  return pool[Math.abs(time * 100 | 0) % pool.length].replace('{n}', Math.abs(delta ?? 0).toFixed(2).replace('.', ',')).replace('{g}', ghostKills === 1 ? 'Une' : ghostKills);
}
