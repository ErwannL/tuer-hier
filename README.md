# TUER HIER

Jeu d'action 3D à la première personne, dans le navigateur. Tue la cible, puis recommence depuis un autre point de la carte, plus vite que tes propres fantômes. Trois cartes, neuf époques, une carrière de neuf chapitres et trente-six boucles, une boucle infinie, et le multijoueur jusqu'à 8 par salon.

En ligne : https://games.unicorn-geological.ts.net:10000/tuer-hier/

## Lancer le jeu chez soi

Il faut Node 22 ou plus récent.

```
npm ci
node tools/build.mjs     # construit dist/
npm start                # http://127.0.0.1:8080/tuer-hier/
```

`node tools/build.mjs --dev` garde un code lisible dans le navigateur. `npm start` sert aussi le multijoueur ; après une modification de `server/` ou `src/net/`, relance-le.

## Essais

| Commande | Ce qu'elle vérifie | Durée |
|---|---|---|
| `node --test` | réseau, serveur, mouvements, collisions, missions, décor | 2 min |
| `node tools/livrer.mjs` puis `node tools/controle.mjs` | le dossier livré est complet, sûr, et son serveur répond (à faire après la construction) | 5 s |
| `node dev/level/verify.mjs nuit` | trajets, rondes, lignes de tir et postes d'une époque de l'Institut : `nuit`, `crepuscule`, `zenith`, `neige`, `aube` (sans nom : les cinq) | 3 à 4 min par époque |
| `node tools/essai.mjs dev/jeu/carriere.mjs` | le vrai jeu dans un vrai navigateur, images dans `shots/jeu/` (demande `npm i -g playwright` et `playwright install chromium`) | une dizaine de minutes |

GitHub lance les deux premiers à chaque envoi, et le troisième quand `src/level` ou `src/world` change.

Les quatre essais « room » (multijoueur sans serveur) perdent exprès des messages au hasard. Si l'un d'eux échoue, c'est un défaut à chercher, pas de la malchance.

## Où est quoi

**À lire avant de toucher au code : [docs/CONTRATS.md](docs/CONTRATS.md)**, qui décrit chaque module, ce qu'il donne aux autres et les règles communes.

| Dossier | Contenu |
|---|---|
| `src/` | le jeu : `game` (règles, parties), `player`, `actors`, `level`, `world`, `vfx`, `audio`, `ui`, `story` (textes), `net` (multijoueur) |
| `server/` | le serveur : sert la page et tient les salons |
| `public/` | page, styles, images, sons, polices, licences |
| `dev/` | pages et scripts d'essai, module par module |
| `tools/` | construction, livraison, contrôle, captures |
| `dist/`, `livraison/` | fabriqués, jamais dans git |

## Mettre une nouvelle version en ligne

**Ce qui arrive sur `main` part en ligne pour tous les joueurs.** Pour essayer d'abord, travaille sur une autre branche et ouvre une pull request : elle est construite et essayée, mais pas publiée.

1. Change `version` dans `package.json` (par exemple `0.1.1` devient `0.1.2`).
2. Envoie sur `main` : `git push origin main`.
3. Attends une dizaine de minutes. GitHub construit, essaie, puis publie le résultat sur la branche `games` ; le serveur la récupère toutes les 5 minutes. Si des joueurs sont dans un salon, il attend qu'ils aient fini, une heure au plus.

**Est-ce que ça a marché ?**

- Onglet **Actions** du dépôt : le travail « Mettre en ligne » est vert et son résumé dit « Publié : Tuer Hier 0.1.2 ». S'il dit « Rien à publier », le jeu est identique à celui en ligne.
- Une croix rouge sur « Construire et essayer » : rien n'est publié, l'ancienne version reste en ligne. Ouvre l'étape en rouge, la raison y est écrite.
- Une croix rouge sur un travail « Niveau » seulement : la version est en ligne, mais un trajet, une ronde ou une ligne de tir a un défaut à corriger.
- Ouvre https://games.unicorn-geological.ts.net:10000/tuer-hier/ et recharge la page. Pour en être sûr, ces deux commandes donnent la même empreinte quand la nouvelle version est servie :

```
git fetch origin games && git show FETCH_HEAD:dist/main.js | sha256sum
curl -s https://games.unicorn-geological.ts.net:10000/tuer-hier/main.js | sha256sum
```

Si la nouvelle version ne répond pas, le serveur remet tout seul la précédente et ne réessaie pas la mauvaise : corrige, puis envoie de nouveau.

**Revenir en arrière** : annule le commit fautif et envoie. La version d'avant est de nouveau en ligne une dizaine de minutes plus tard.

```
git revert <commit>
git push origin main
```

Ne modifie jamais la branche `games` à la main : elle est réécrite à chaque publication. L'hébergement (service, mise à jour, retour en arrière) est décrit dans le dépôt [ErwannL/Kalyos](https://github.com/ErwannL/Kalyos), dossier `deploy/games/tuer-hier`.

## Règles à ne pas casser

- **Adresses relatives** : `assets/x.webp`, jamais `/assets/x.webp`. Le jeu est servi dans le sous-dossier `/tuer-hier/`.
- **Aucun autre domaine** : ni police, ni script, ni image, ni statistiques venus d'ailleurs. Aucun script écrit dans le HTML.
- **Sauvegardes** : clés `tuer-hier.*` seulement, jamais `localStorage.clear()`. L'adresse est partagée avec d'autres jeux.
- **Texte des autres joueurs** (pseudos) : `textContent`, jamais `innerHTML`.
- **Le serveur n'écrit rien sur le disque** : les salons sont en mémoire et disparaissent à chaque mise à jour.
- **Messages du multijoueur** : si leur forme change, augmente `VERSION` dans `src/net/protocol.js`, sinon une page restée ouverte parlerait mal au nouveau serveur.
- **Aucun secret, aucune donnée personnelle** : ce dépôt est public.

## Licence

Le code n'est sous aucune licence libre pour l'instant : le lire ne donne pas le droit de le réutiliser. Les éléments venus d'ailleurs (bibliothèques, matières, ciels, sons, polices) gardent leurs propres licences, listées dans [public/LICENCES.txt](public/LICENCES.txt).
