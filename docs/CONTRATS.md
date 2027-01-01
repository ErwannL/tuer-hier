# TUER HIER — contrats entre modules

FPS 3D navigateur (three r187, WebGL2, ES modules, pas de TypeScript). Boucle : tuer la cible, recommencer depuis un autre point d'insertion, plus vite que ses propres fantômes (relecture des parcours précédents), qu'on peut abattre. Lore : la cible masquée est le joueur, avant son inscription au programme. Cinq époques (ERAS) : chaque chapitre remonte plus loin, le même site passe de la ruine au neuf.

**Direction artistique** : réalisme de studio AAA. Station alpine brutaliste, béton brut taché, acier, verre, roche, sapins, brume, volumétrie. Couleurs : béton et ardoise neutres ; ORANGE SANG `#ff4b1f` réservé à la cible ; code des couleurs dans `src/world/couleurs.js` : BLEU `#9fd8e6` fantôme qui suit son passé, VIOLET `#b36bff` fantôme défaillant, ROUGE `#ff1f3a` ennemi, VERT `#6dff9c` image rémanente ; blanc os `#e9e4da` pour le texte. Pas de néon cyberpunk, pas de low-poly, pas d'aspect prototype. Les débris de l'explosion du Noyau sont FIGÉS en l'air : ce sont les plateformes.

## Règles
- N'écris que dans tes dossiers. `src/core/{emitter,clock}.js`, `src/world/layout.js`, `src/game/*`, `src/main.js`, `tools/*`, ce fichier : au chef d'orchestre. Lis `layout.js` et `recorder.js` avant tout. Un manque dans le contrat : adapte-toi et signale-le dans ton rapport final.
- Aucune ressource réseau, aucune adresse absolue (`assets/...` relatif, jamais `/assets`), pas d'eval, pas de script dans le HTML. localStorage : clés `tuer-hier.*` seulement, dans try/catch.
- Texte venu d'un autre joueur : textContent, jamais innerHTML.
- Ressources permises : `public/assets/` (textures CC0, voir plus bas), et ce que tu fabriques toi-même (procédural, python3 + numpy + PIL). N'installe aucun paquet, ne va chercher ni GitHub ni site ; en particulier n'utilise PAS ara3d, ara3d-data ni dramatis (refusés).
- Zéro allocation par image dans les boucles chaudes. Budget total du jeu en qualité haute : < 700 draw calls, < 1,8 M triangles, 60 i/s sur une carte graphique de milieu de gamme. Instancie et fusionne.
- Chaque système a `update(dt)` et accepte `ctx.settings.quality` ∈ 'low' | 'medium' | 'high' | 'ultra'. Écoute `events 'settings'` si utile.
- Commentaires et textes du jeu en français (tutoiement). Code lisible, sans superflu.
- Vérifie VISUELLEMENT ton travail : crée `dev/<module>/main.js` (bouchons pour ce qui manque), puis `node tools/shot.mjs dev/<module>/main.js shots/<module> nom1,nom2` et REGARDE les jpg avec Read. Itère jusqu'à ce que ce soit réellement beau ou juste. Machine sans carte graphique (SwiftShader), 4 cœurs partagés entre 8 agents : rends seulement les images à regarder (pas de requestAnimationFrame dans dev/), 960x540, `preserveDrawingBuffer:true`, et avance le temps avec des update(1/60) en boucle.
- N'arrête que tes propres processus.

## ctx (créé par main.js, passé à toutes les fabriques)
```
ctx = { renderer, scene, camera,          // PerspectiveCamera ; scene.fog géré par l'environnement
  events: Emitter, clock: Clock,          // clock.t = chrono de course, clock.dt simulé, clock.realDt, hitstop(ms), slowmo(échelle, ms)
  settings,                               // { quality, sens, fov, invertY, volMaster, volSfx, volMusic, shake 0..1, flashes bool, motionBlur bool, lang, keys:{action:code} }
  era: 'nuit', loader,                    // THREE.LoadingManager partagé (barre de chargement)
  textures,                               // createTextures(ctx) : textures.pbr('rock') -> { map, normalMap, ormMap } (RepeatWrapping, anisotropie, sRGB pour map)
  env, level, physics, player, actors, vfx, post, audio, ui, net, game }
```
Une fabrique ne lit pas les autres systèmes à la construction, seulement plus tard (`ctx.physics?.…`).

Textures dans `public/assets/tex/` : rock mossrock grassrock forest planks sandstone bark snow fabric metal rust ; suffixes `_c` couleur, `_n` normale (OpenGL), `_orm` (R occlusion, G rugosité, B métal), 1024 webp. L'agent Niveau y ajoute concrete, concrete_wet ou variantes, panel, etc. HDR dans `public/assets/hdr/` : abandoned_tank_farm_02_2k, autumn_hockey_2k, the_sky_is_on_fire_2k, winter_lake_01_2k, moonless_golf_1k, dikhololo_night_edit_1k.

## Environnement — `src/world/` (sauf layout.js)
`createTextures(ctx)` dans `src/world/textures.js` (écris-le EN PREMIER, d'autres en dépendent).
`terrainHeight(x, z)` exporté par `src/world/heightmap.js`, fonction pure et rapide (écris-le EN DEUXIÈME : bruit déterministe, montagnes autour du bol, PADS aplanis, LAKE, falaises). Le bord de la carte est infranchissable (parois).
`async createEnvironment(ctx)` → `{ group, colliders: Mesh[], setEra(id): Promise, update(dt), sunDir: Vector3, sun: DirectionalLight, lightning() , surfaceAt(x,z): 'rock'|'grass'|'snow'|'dirt' , wind: Vector3 }`
Terrain texturé (mélange par pente, altitude, bruit, neige), rochers et falaises instanciés, sapins, herbe, lac, ciel, lune/soleil, nuages, brume en couches, pluie/neige/cendre/poussière, éclairs, ombres du soleil qui suivent la caméra (stables), `scene.environment` par époque.

## Niveau — `src/level/`
`async createLevel(ctx)` → `{ group, colliders: Mesh[], movers: Mover[], setEra(id): Promise, update(dt), lights, guardPosts(eraId, difficulté 0..1): [{ type:'garde'|'drone'|'tourelle', route:[[x,y,z],...], yaw }], cover: [...], lore: [{ id, pos:[x,y,z] }] }`
`Mover = { mesh, size:[sx,sy,sz], surface, at(t, pos, quat) }` : plateforme mobile, fonction pure du chrono t (les fantômes doivent retomber dessus).
Chaque collider porte `userData.surface` ∈ 'concrete' 'metal' 'glass' 'wood' 'rock' 'grass' 'snow' 'water' ; `userData.noShadow` facultatif.

## Physique et joueur — `src/player/`
`createPhysics(ctx)` dans `physics.js` → `{ build(meshes, movers), update(t), raycast(origin, dir, max, out?) → null | { point, normal, distance, surface, object, mover }, los(a, b): bool, sweepCapsule..., ground(x, z, yFrom) }` (three-mesh-bvh ; les géométries statiques sont fusionnées par surface).
`createPlayer(ctx)` → `{ pos (pieds), vel, yaw, pitch, eye: Vector3, height, health 0..100, alive, flags (F de recorder.js), state, enabled, weapon, weapons, spawn({pos,yaw}), update(dt), damage(n, fromPos), kill(cause), addShake(n), setLoadout([...]), focus 0..1, viewmodel }`
Mouvement : course nerveuse, accroupi/glissade, double saut, course murale, saut mural, rétablissement (mantle), dash, lame. Armes ci-dessous. Pointeur verrouillé, clavier (codes physiques, AZERTY et QWERTY marchent), souris, manette.
Le joueur tire : il croise `physics.raycast` et `actors.raycast`, appelle `actor.hit(dégâts, { part, point, dir, by:'player', weapon })`, déclenche vfx et émet les événements.

## Personnages — `src/actors/`
`createActors(ctx)` → `{ list, target, reset(), spawnTarget(routeId), spawnGuards(posts), addGhost(recording, { color?, label?, owner? }), addRemote(id, { name, color }) , update(dt), raycast(origin, dir, max) → null | { actor, part:'head'|'body'|'limb', point, normal, distance }, warmup(): Promise }`
`Actor = { id, kind:'target'|'guard'|'drone'|'turret'|'ghost'|'remote', alive, pos (pieds), vel, yaw, hp, label, color, object3D, hit(dmg, info), die(info) }`. remote a `push({x,y,z,yaw,pitch,flags,t})` interpolé. ghost a `rec`, `time` (moment où il tue la cible).
La cible suit TARGET_ROUTES en fonction de clock.t seulement ; masque intégral. `actors.setFinale(true)` : elle attend, se tourne vers le joueur et retire son masque quand on l'approche.
Un fantôme touché riposte ~1,5 s puis reprend son trajet. À `t >= ghost.time` et vivant, il tire sur la cible : émet `ghostKilledTarget`.

## Effets — `src/vfx/`
`createVfx(ctx)` → `{ update(dt), clear(), muzzle(pos, dir, weaponId), tracer(a, b, kind), shell(pos, vel, kind), impact(point, normal, surface, { power }), hitActor(point, dir, { part, kind, lethal }), explosion(point, radius), ghostDeath(actor), targetDeath(actor), slash(pos, quat), dash(pos, dir), land(pos, power), jump(pos), footstep(pos, surface), shockwave(point, { radius, strength }), rewind(progress 0..1), spawnIn(pos), sparks(...), smoke(...), decal(...) }`
`createPost(ctx)` → `{ render(dt), resize(w, h), setQuality(q), impactFrame({ strength, point, style:'ink'|'invert'|'red' }), flash(color, amount, ms), state: { health 0..1, focus 0..1, speed 0..1, glitch 0..1, rewind 0..1, scope 0..1, danger 0..1 } }`
Impact frames : 2 à 4 images en noir et blanc très contrasté avec lignes de force depuis le point projeté, comme en animation japonaise ; respecte `settings.flashes === false` (version douce sans clignotement).

## Son — `src/audio/`
`createAudio(ctx)` → `{ unlock(), play(name, { pos, vol, rate, bus }), loop(...), music: { state(id), intensity(0..1) }, setEra(id), update(dt), applySettings() }`. Tout en WebAudio, synthèse et/ou échantillons CC0 copiés dans `public/assets/sfx/`. S'abonne lui-même aux événements.

## Interface — `src/ui/`, `src/story/`, `public/style.css`, `public/assets/fonts/`
`createUI(ctx)` → `{ show(ecran, data), hide(), current, hud: { show(bool), update(dt), killfeed(t), toast(t), objective(t), hitmarker(kind), damageFrom(angle), subtitle(who, text, ms) }, loading(p 0..1, texte), cutscene(id): Promise }`
Écrans : loading, title, career, briefing, pause, result, dead, multi, lobby, podium, settings, credits, ending.
Commandes envoyées au jeu : `ctx.game.<commande>` : `startCareer(chapterIndex, loopIndex)`, `startEndless(eraId)`, `retry()`, `next()`, `quit()`, `resume()`, `applySettings(patch)`, `resetSave()`, `multi.create(name)`, `multi.join(code, name)`, `multi.ready(bool)`, `multi.start()`, `multi.leave()`.
État lu à chaque image : `ctx.game.state` = `{ mode:'career'|'endless'|'multi'|null, phase:'menu'|'intro'|'countdown'|'run'|'won'|'lost'|'dead'|'paused', chapter, loop, loops, spawn, era, timeToBeat (s ou null), ghosts:[{label,color,alive,time,dist}], ghostKills, stability 0..1, players:[{id,name,color,score,time,alive}], round, rounds }`, `ctx.game.save` = `{ chapters: [{ loops:[{ time, rank, stability }] }], unlocked:[c,l], endless:{era:best}, seen:[], ending }`.
`result` reçoit `{ won, reason, time, timeToBeat, delta, rank:'S'|'A'|'B'|'C', stability, ghostKills, accuracy, headshot, nextSpawn, last }`.
`src/story/story.js` exporte `CHAPTERS` : 9 chapitres `{ id, era, title, intro:[{who,text}], loops:[{ spawn, brief, radio:[{ at, who, text }], after }], outro }` (4 boucles chacun, spawns de SPAWNS du plus loin au plus proche), `ENDINGS`, `LORE`.

## Réseau — `src/net/`, `server/`
`createNet(ctx)` → `{ available(): Promise<{ transport, why }>, create({name}), join({code,name}), leave(), me, isHost, players, on(ev, fn), sendState(s), sendRecording(rec, fini = true), destins(), send(type, data), setReady(b), startMatch(opts), latency }`. Transports interchangeables : `room` (capacité `claude.use('room')` d'un artifact claude.ai), `ws` (serveur Node), `sse` (repli HTTP), `local` (BroadcastChannel entre onglets).
- **Destins** (`src/net/causality.js`, pur, même calcul chez l'autorité et chez chaque joueur) : `net.destins()` → `Map(id → { mort: { t, by, live } | null, violet: t0 | null, traj | null, tir | null })`, gardé jusqu'à la prochaine nouvelle. `live` : abattu par un joueur, sinon `by` est le fantôme tueur. `tir` : heure du tir sur la cible (temps du parcours si bleu, `traj.T` si violet, null s'il n'aura pas lieu). Une annonce tardive peut remplacer une mort par une bascule, ou l'inverse.
- Qui dévie : une victime condamnée par le plan (la manche sans intervention) dont le tueur est mort ou violet à l'heure dite ; toute victime enregistrée d'un fantôme déjà violet, à son heure ; un inachevé à la fin de son parcours. Sans intervention, seuls les inachevés dévient. Un violet n'est plus touché par un meurtre enregistré, et abattre un violet ne s'inscrit pas dans le parcours du tueur.
- À égalité d'heure : tir d'un joueur, puis meurtre enregistré (tueur le plus récent d'abord), puis fin d'enregistrement.
- Fantômes (`net.ghosts`, évènement `load`) : + `fini` (1 : a tué la cible ; 0 : `time` est la fin de l'enregistrement) et `bout` (dernière position, à 0,1 m). Huit au plus : d'abord ceux qui ont fini, par temps, puis les inachevés les plus récents.
- `rendre` { round } : la manche est finie et tu n'as pas tué la cible ; réponds `net.sendRecording(rec, false)` (`null` : rien à rendre). Sans réponse en 0,6 s, le réseau répond « rien ». L'autorité n'attend pas plus de 3 s. Parcours resté à moins de 15 m du départ, absent ou refusé : pas de fantôme, pas de punition.
- Violets : `src/nav/index.js`, injectable par `createNet(ctx, { nav })`, `startServer({ nav })`, `new Authority({ nav })` (essais : `FAUXNAV` de testkit.js). L'autorité charge le graphe au chargement de la manche ; s'il manque encore au moment de juger, elle l'attend au plus jusqu'à la fin de la vérification, puis juge sans le tir des violets.

## Armes
| id | nom | dégâts corps/tête | cadence | chargeur | portée |
|---|---|---|---|---|---|
| `carabine` | Carabine K-9 | 26 / 60 | 11/s auto | 30 | 160 |
| `pistolet` | Pistolet Écho (silencieux) | 38 / 110 | 5/s | 12 | 90 |
| `rail` | Fusil à rail Minuit (lunette) | 120 / 300 | 0,8/s | 4 | 400 |
| `lame` | Lame | 110 | 1,8/s | — | 2,8 |
| `grenade` | Grenade stase | fige 3 s, r 6 | 2 par boucle | | |
PV : cible 100, garde 90, drone 60, tourelle 140, fantôme 70, joueur 100.

## Événements (ctx.events.emit)
`shot {weapon, pos, dir, by}` · `reload {weapon, phase}` · `weapon {id}` · `dry` · `hit {actor, part, dmg, lethal, by, weapon}` · `kill {actor, part, by, weapon}` · `targetKilled {by:'player'|'ghost'|'remote', actor, part, weapon, dist}` · `ghostKilledTarget {ghost}` · `ghostKilled {ghost, by}` · `guardAlert {actor}` · `enemyShot {actor, pos, dir}` · `playerHurt {n, from}` · `playerDead {cause}` · `footstep {pos, surface, speed, by}` · `jump {double, wall}` · `land {power, surface}` · `dash` · `slide {on}` · `wallrun {on}` · `mantle` · `slash {hit}` · `stasis {point}` · `explosion {point, radius}` · `pickup {id}` · `phase {phase, prev}` · `countdown {n}` · `settings {settings}` · `era {id}` · `ui {action:'hover'|'click'|'back'|'open'}` · `lightning {delay}`

## Sites (0.4) — `src/sites/<id>/`, `src/world/institut.js`
Trois sites : `institut` (480 m), `ville` (640 m, époques `averse`, `soir`), `desert` (800 m, « Site 12 », époques `sables`, `tempete`). L'époque reste la clé de tout ; `siteDe(era)`, `spawnsDe(era)`, `SITES`, `erasPretes()` dans `src/world/layout.js`. La cible reste à moins de 40 m de l'origine sur chaque site.
- Chargement : `src/sites/index.js` garde `site` (plan, relief) toujours là ; `nature` et `niveau` arrivent avec `await charger(id)` (un morceau de programme par site, `dist/js/`). Hors navigateur tout est là dès l'import.
- Paquets de ressources (`tools/build.mjs`, fonction `chez`) : `jeu` (commun), `institut`, `ville`, `desert`, `engins`, `ciel-*`. Une ressource propre à un site se range dans le sien : elle ne retarde pas les autres. Après l'ajout d'images : `python3 tools/alleger.py`.
- Mémoire : deux sites au plus restent construits (un seul sous 8 Go), deux époques. Un site quitté rend tout : textures et cibles propres à un site vont dans `reserve: [...]` du paquet nature. `rendre(geometrie)` (`src/world/lots.js`) vide les tampons du programme une fois sur la carte. Mesure : `dev/jeu/memoire.mjs` ; temps de départ : `dev/jeu/temps.mjs` ; triangles du bâti : `dev/level/visibles.mjs`.
- Collision : deux arbres, le décor naturel (partagé par les époques) et le bâti ; après `assembler`, les maillages `colliders` sont vides.
- `plan.js` : données PURES, sans three, lues aussi par le serveur (site, eras, spawns, routes, par, vehicules). `site.lac` { x, z, rx, rz } = eau où l'on se noie ; `site.pates` = tracé SVG des pâtés de maisons pour le plan de l’ordre de mission (il remplace les niveaux) ; `site.courbes` = pas des niveaux.
- `relief.js` : `height(x, z)` pure et rapide, `pathDistance`, `occupied(x, z, r)`.
- `nature.js` : `async nature(ctx, { site, U, ground, rockMat, layers, textures, far, buildTerrain, bord, pause, creerEau })` → paquet `{ site, group, terrain, sol, colliders, hauteur, masque, capture:[x,y,z], cache:[groupes cachés des reflets], solPied(x,z), update(cam, dt), couper(vue), couperTout(vue), couperOmbre(i, vue), qualite(q, R), epoque(L, amb), surfaceAt(x, z, L), water?, reflet?, uNear? }`. Modèle : la fonction `institut()` de `src/world/environment.js`.
- `niveau.js` : `zones`, `decor` (fonctions de la trousse `src/level/builder.js`, comme `src/level/zones` et `decor`), `postes(k)` → `(era, difficulté, spawn) => [postes]`, `lore`.
- Ciel, soleil, brume, météo d'une époque : `src/world/eras.js`. Uniformes `uMonde` (taille, maille) et `uCoeur` (1 à l'Institut seulement).

## Véhicules (0.4) — `src/vehicles/`
`createVehicles(ctx)` → `ctx.vehicles = { list, current, setEra(id), reset(), avant(dt), update(dt), enter(v), exit(), monture(actor, type, opts), demonte(actor), chemin(points, opts), raycast(o, d, max), objet(cle), sauter(v, par, chaine), degats(v, n, info), warmup() }`. Un véhicule : `{ id, type, pos, quat, vel, speed, hp, alive, driver:null|'player'|actor, genre:'gare'|'monture'|'trace'|'distant', T (fiche), corps (physique), c (centre) }`. Types : `berline`, `4x4`, `moto`, `camion`, `motoneige` (fiches et dimensions : `src/vehicles/types.js`).
- Emplacements : `VEHICULES` dans `layout.js` (données pures) : `[{ id, site, type, pos, yaw, eras?, couleur? }]`, remis en place à chaque essai. `pos` : au sol, entre les roues ; `yaw` 0 regarde vers -z. Laisse 2 m libres du côté gauche. `id` : minuscules, chiffres et tirets, 24 caractères au plus.
- `essai(type, pos, yaw, couleur)` : pose un engin garé de plus (missions) et le rend ; `retire(id)` le range. `prevoit([types])` avant le chargement d'une époque sans engin garé : matières et sons prêts, aucun accroc à la première apparition.
- Fichiers : `sim.js` physique, `conduite.js` poste du joueur, `modele.js`, `matiere.js`, `livree.js` rendu, `synth.js`, `son.js` sons, `effets.js`, `flammes.js` particules, `trace.js` enregistrement, `chemin.js` itinéraires. Modèles : `tools/blender/vehicules/{auto,autres}.py <type> exporte` écrit `public/assets/vehicules/<type>.bin`. Bancs : `dev/vehicules/banc.mjs` (piste), `site.mjs` (Institut), `main.js` (studio d'images).
- `monture(actor, type, { chemin, tire, couleur, vie })` : met un garde, la cible ou un personnage au volant ; rend le véhicule. L'engin suit `actor.pos` et `actor.yaw`, se pose sur le sol réel, fait tourner ses roues. À appeler après `game.stage()` (par exemple dans `mission.debut`) ; `reset()` défait tout. `actor.engin` : le véhicule, ou null. `demonte(actor)` : il descend.
  - `chemin: ctx.vehicles.chemin(points, { vitesse: 16, boucle, depart, accel, frein, adh, lance })` : itinéraire fonction pure du chrono, qui freine avant les virages. `points` : `[[x, y, z, vmax?], …]` ou `[{ p, v?, wait? }, …]`. La fonction rendue, `f(t, o)`, remplit `o = { x, y, z, yaw, vx, vz, v, wait, fini }` et porte `f.duree`, `f.longueur` ; elle a la même forme que `target.chemin`. Sans navigateur : `import { chemin } from 'src/vehicles/chemin.js'`.
  - `tire: true` : le garde tire sur le joueur en roulant. `vie` : points de vie de l'engin (par défaut ceux du type).
  - Le conducteur se touche à travers les vitres ; mort, l'engin continue seul puis s'arrête. Faire sauter l'engin tue le conducteur (arme `fut`, `by` : l'auteur). Un engin lancé blesse le joueur à pied et renverse les gardes (arme `vehicule`).
  - Exemple : `const f = ctx.vehicles.chemin([[0, 0, 200], [0, 0, 0], [120, 0, -40]], { vitesse: 22 }); ctx.vehicles.monture(ctx.actors.target, 'berline', { chemin: f });`
- Ordre dans la boucle : `physics.update`, `vehicles.avant`, `player.update` (qui conduit), `game.post`, `actors.update`, `vehicles.update`.
- Physique : `physics.ajouter(srcs)` ajoute des boîtes mobiles, `physics.sans = true | véhicule | null` rend les rayons aveugles aux engins, `physics.recueille` et `physics.contacts` servent aux coques.
- Enregistrement : `rec.veh` (facultatif, `src/vehicles/trace.js`) = `[{ i, k, a, b, d, x?, c? }]`, 10 poses par seconde. Les fantômes conduisent, on peut abattre le conducteur ou faire sauter l'engin. Un vieil enregistrement sans `veh` reste valable. Décaler un enregistrement : décale aussi `a`, `b`, `x` (voir `decale`).
- Actes de causalité : `{ a: 'x', k: 'vehicule:<id>' }` pour un engin garé, `'roule:<id>:<ms de montée>'` pour l'engin que la trace conduisait.
- Événements : `vehicleEnter` `vehicleExit` { vehicle, by }, `vehicleHit` { vehicle, by, damage, point }, `vehicleWreck` { vehicle, by, pos }, `vehicleImpact` { vehicle, speed, pos, normal }, `vehicleCrush` { vehicle, actor, speed }, `vehicleFire` { vehicle, left } ; une explosion émet aussi `explosion` avec `kind: 'vehicule'`.

## Carrière (0.4)
Neuf chapitres de quatre boucles, dans l'ordre : nuit, crepuscule, zenith, neige, aube, averse, soir, sables, tempete. `derniere(c, l)` dit si c'est la fin. Les points d'insertion ont des identifiants figés (voir les `plan.js`).
- Deux actes : `ACTES`, `acteDe(c)`, `finaleDe(c)` dans `story.js` ; textes de l'acte II dans `src/story/acte2.js`. Fins : `tirer`, `poser`, `stable` (acte I, `save.ending`), `tirer2`, `poser2`, `stable2` (acte II, `save.ending2`) ; toutes celles déjà vues dans `save.fins`. La troisième fin ne regarde que les traces de son acte.
- Situations de l'acte II : `src/game/missions/acte2.js` (données, trajets purs), `regles2.js` (une fiche par type : `debut`, `update`, `vue`, `couvert`, `tir`, `kill`, `ghost`), `reperes.js` (coordonnées à recaler quand le bâti bouge). `game.mission.brut` et `.regle` : état et fiche, pour les bancs.
- Vérifier le calage : `node dev/jeu/reperes.mjs [époques]` (12 s) ; `SONDE="x0,x1,z0,z1,pas"` imprime les hauteurs, `VILLE=/dossier DESERT=/dossier` lit le bâti d'une autre branche. Jouer les règles : `node dev/jeu/integral-node.mjs acte2|carriere|fins`.
- Cachettes : `src/level/caches.js` ; un `lore` du même identifiant posé par le site l'emporte. Boîtes mobiles d'une mission : `physics.ajoute(src)` et `physics.retire(src)`.

## Casse (0.4.1)
Tout ce qui céderait en vrai devant un véhicule ou une explosion cède. Moteur : `src/level/casse.js`, genres et tenue : `src/level/casse-genres.js`.
- Dans un site : `k.casse(genre, f)` ou `cassant(genre, fn)` autour d'un meuble du décor ; tout ce que `f` pose (images, boîtes de choc, lampes) forme un objet. Arbres : `abat` (`src/world/scatter.js`) et `cassables` (`trees.js`).
- `casse.heurte` (véhicule, selon masse et vitesse), `casse.souffle` (explosion), `casse.reset` au début de chaque essai. Ce qui repose sur un objet cassé tombe avec lui. Une trace au volant recasse les mêmes objets.
- Outils : `node dev/level/obstacles.mjs <époque>` (obstacles fixes encore à portée d'un véhicule), `dev/jeu/casse.mjs`, `casse-vue.mjs`, `casse-trace.mjs`.

## Fantômes violets (0.5, salon seulement)
- Règles pures : `destins()` dans `src/net/causality.js`, partagées par l'autorité et les joueurs. Une victime prévue dont le tueur est mort ou violet à l'heure dite devient violette à cette heure ; un parcours sans meurtre de la cible (`fini: 0`) devient violet à sa fin.
- Trajets : `src/nav/` (`violet`, `ouViolet`), fonction pure de l'identifiant, de l'époque, de l'heure et du lieu. Le bâti change : `node dev/level/bake-nav.mjs [époques]`, puis `node --test src/nav/nav.test.js`.
- Ronde de la cible : `src/nav/cible.js`, seule source. Personnage : `ghost.devie(traj)`, `ghost.rejoint()`. Évènement : `ghostViolet { ghost, point }`.
- Essais : `dev/jeu/quatre.mjs` (deux vrais jeux et deux faux joueurs ; `VUES=1` pour des images), `dev/jeu/violet-node.mjs`, `dev/jeu/couleurs-vues.mjs`.

## Objets de près (0.6)
Tout objet qu'on peut approcher se bâtit avec ces trousses : pas de boîte nue ni d'image floue.
- Matières : relief fin commun (`src/level/materials.js`, dix couches), `laque` et `verni` (vernis par-dessus), `plastique`, `papier`, `gomme`, `chrome`. Échantillons : `ech.<matière>` au musée.
- Imprimés : `k.imprime(nom, x, y, z, larg, prof, o)`, noms dans `src/level/imprimes.js` (planche 4096 de 97 pièces, générée par `tools/tex/imprimes.mjs`). `decals` et `enseignes` : planches 4096 aussi.
- Formes : `src/level/props/fin.js` (bureau), `fins.js` (chantier, quai), `atelier.js` (engins ; `mouler` bâtit une fois puis copie), `papiers.js`, `trouvailles.js`, `bureautique.js`, `postes.js`, `autos.js`, `bateaux.js`, `aeronefs.js`.
- Voir une pièce : `node tools/shot.mjs dev/level/musee.js <dossier> "<époque>@<module>.<fonction>[:azimut:élévation:zoom]"`.
- Peser : `dev/level/poids-objets.mjs <époque>`, `dev/level/poids.mjs` (rues), `dev/level/pesee.mjs` (engins), `dev/jeu/poids-image.mjs` (une image du vrai jeu, ombres comprises).
- De loin, un morceau plus petit que `REGL.angle` (`src/world/environment.js`) n'est plus dessiné ; son ombre disparaît à 5 fois cet angle.
- Images : une nouvelle texture passe par `tools/alleger.py`. Taille : le dossier livré (`livraison/tuer-hier/`) doit rester sous 150 Mo et chaque fichier sous 25 Mo, sinon `tools/controle.mjs` refuse la mise en ligne. Ce qu'il faut recevoir avant de jouer (environ 14 Mo en 0.6.10) compte plus que le total : le lourd arrive ensuite.

## Audit des cartes (0.6.1)
- `node dev/level/severe.mjs <époque> [lignes]` : ce qui flotte, ce qui clignote (surfaces confondues), ce qu'on voit sans le toucher, faces à l'envers, trous. `SONDE="x,z;…"` : surfaces sous un point ; `DET=<regex>` : triangles en cause ; `REGARDS=n` : points de vue pour `dev/jeu/realisme-vite.mjs`.
- Jamais de `//` au milieu d'une ligne dense : la suite de la ligne disparaît (troncs du désert perdus en 0.5). Écrire `/* */`.

## Objets de mission pleins (0.6.2)
- Tout objet de mission posé au sol est solide : `solide(ctx, nom, pos, yaw)` (`src/game/missions/objets.js`), volumes dans `PLEINS`. Il rend la fonction qui l'enlève, à appeler dans `fin()`. Nouvel objet posé : ajouter sa ligne dans `PLEINS`. Essai : `dev/jeu/solides.test.mjs`.
- `src.dedans(point)` : `physics.los` vers un point situé dans l'objet reste libre (lame, visée assistée).
- `zone(ctx, pos, rayon)` : cercle de lumière au sol et trait vertical, pour toute consigne « reste ici ». Le texte de suivi dit toujours l'action à faire, et l'objet est nommé d'après ce qu'on voit.

## Consignes et décor plein (0.6.3)
- Chaque situation a sa fiche dans `src/game/missions/etapes.js` : 2 ou 3 lignes, 76 signes au plus, `i(c)` rend la ligne en cours, `k(c)` la jauge. Nouvelle mission : nouvelle fiche (`dev/jeu/etapes.test.mjs` le vérifie).
- `note(pos, nom, haut, aide, k, vue)` : `aide` est la bulle accrochée à l'objet le plus proche, `k` sa jauge, `vue` la distance où elle paraît.
- `zone(...).remplit(k)` : le cercle au sol se remplit de 0 à 1.
- Décor traversable : `CORPS=1 node --stack-trace-limit=14 dev/level/severe.mjs <époque>` pose un corps partout où il tient et liste ce qui lui passe au travers. Ce qui reste est voulu ou infime : tissus, herbes, câbles, fers tordus, rétroviseurs.
- Images de toutes les missions : `node tools/essai.mjs dev/jeu/missions-vues.mjs 960 540` (VUES=8.1 pour une seule).

## Audit complet (0.6.4)
- Textes à l'écran : `node tools/essai.mjs dev/jeu/boites.mjs` ouvre chaque écran à 7 tailles, compteurs normaux et agrandis, et liste ce qui sort, se coupe ou se couvre (IMAGES=1 : images). « Tue », les sous-titres et « quoi » sont de faux positifs. `--hud-v` porte le réglage, `--hud` ce qui s'applique (borné dans une petite fenêtre).
- Fiches `libre` (défi, boucle infinie), `finale` et `premier` (rencontres) : le panneau « Objectif » est là dans tous les modes, sauf en salon.
- Touches de marche tenues pendant un menu : gardées à la fermeture (`tenues`, `src/player/input.js`).
- Salon : un parcours emporte ses actes (`coud`/`decoud`, 80 au plus) ; `rejoueSalon` (`src/game/paradoxe.js`) les refait tant que le fantôme est bleu. En direct : message `bo` vers l'autorité, `be` vers tous. Protocole 4. Essais : `dev/jeu/boum-node.mjs`, `src/net/net.test.js`.
- Engin coincé (`fixe`, `fixeT` dans `sim.js`) : deux secondes et demie de gaz sans avancer, il recule et se tourne.
- Obstacle ajouté dans un site : refaire les graphes de toutes ses époques (`dev/level/bake-nav.mjs`), `src/nav` le vérifie.

## Décor plein et écarts des fantômes (0.6.5)
- `src/level/peau.js` : `peau(k, m, o)` couvre de petites boîtes les triangles visibles qu'aucun volume ne protège. `casse()` l'appelle tout seul (volumes marqués `peau: true`), `k.dur(f, o)` pour un objet fixe. Volume changé : relancer `dev/level/bake-nav.mjs`.
- Un fantôme touché ou figé dévie : violet (`actor.trouble`), évènements `ghostDerange` puis `ghostCalme` au retour en bleu. Un meurtre prévu pendant l'écart est raté (`traceRatee`), ceux dont l'histoire en dépend vacillent avec lui, et l'onde revient en bleu quand il reprend sa course.
- En salon : message `gd`, champ `der` de l'état, protocole 5 ; un écart au plus deux fois par manche et par joueur.
- Bulle `ecart` (src/ui/coach.js) : passe devant toute autre bulle, une seule fois.
- Essais : `ESSAI=$PWD/dev/jeu/derange-node.mjs node dev/jeu/integral-node.mjs essai`, `dev/jeu/derange-vues.mjs` (images), `dev/jeu/deux.mjs` (salon à deux).

## Traces rejouées, stase au volant, câbles (0.6.6)
- Sauvegarde : `time`, `rank` et `cercles` gardent le meilleur ; `rec` est toujours la dernière course gagnée. C'est elle qui se rejoue dans les boucles suivantes.
- `departs(M, traces, chapitre)` (missions/data.js) : heure de départ de chaque trace. `rec.departs` note celles de la course enregistrée, pour refaire chaque meurtre au même endroit.
- Au volant : pistolet et stase. Manette : croix en haut pour la stase, croix à gauche pour le grappin.
- `{grenade}`, `{vehicle}`… dans etapes.js : la touche du joueur, encadrée (`avecTouches`, src/ui/keys.js).
- Un câble (`cable()`) n'est jamais solide. Hauteur libre dessous : `dev/level/cables.mjs`.
- Essais : `dev/jeu/chaines-node.mjs`, `dev/jeu/volant-node.mjs`, `dev/jeu/volant-vues.mjs`.

## Rebords, pentes de la ville, repères (0.6.7)
- Ville : `sol(z)` se plie aux `RUPTURES`. Une grande plaque posée au sol se coupe à chaque rupture, sinon elle flotte. Contrôle : `dev/level/pelouses.mjs`.
- `Corps.secours` : coincé contre un rebord de moins de 90 cm, l'engin saute à la bonne hauteur (`rebord`) et garde son élan (`bond`), sauf s'il n'y a pas de sol derrière. Contrôle : `dev/vehicules/rebords.mjs`.
- Les repères évitent le chrono : `dev/jeu/chrono-vue.mjs`.

## Animations et pièces portées (0.6.8)
- Tuyaux dorsaux de l'agent (`src/actors/tuyaux.js`) : 6 joints par tuyau, portés par les os de manteau `coat00` à `coat15` que seule la cible utilise. Longueur constante, vissés au sac et au casque quelle que soit la tête. `an.debranche` : 0 vissés, 1 pendants (scène de la tenue).
- Toute main libre passe par `atteint` (aucun bras à fond) ; assis, `surCuisse` pose la main sur la vraie cuisse. Les deux sont dans `anim.js`, et servent au jeu, aux scènes et au film.
- Conduite (`src/vehicles/assis.js`) : le bassin avance et le buste se penche juste assez pour tenir le volant, coudes pliés.
- Juges, sans navigateur : `dev/actors/gestes.mjs` (jeu), `dev/actors/conduite.mjs` (engins), `dev/actors/coutures.mjs` (pièces qui se décollent), `dev/jeu/scenes-node.mjs` (carrière) ; film : images `juge-<bobine>` de `dev/cinema/main.js`. Vues du pilote : `dev/vehicules/main.js`, `<engin>-pilote.pilote`.
- Tenues cuites : `node dev/actors/bake/bake.mjs <agent|guard|kit_…>`. `Model.fin` : largeur mini d'une ligne gravée. Les kits sont ensuite ramenés à 1024 pour alléger le dossier.

## Téléphone (0.6.9)
- `src/core/ecran.js` : `ecran.mobile` (doigt = pointeur principal), `ecran.couche` (téléphone debout : toute la page est tournée d'un quart de tour), `ecran.L/H` à la place d'`innerWidth/innerHeight` partout, `point(e)` à la place de `clientX/clientY`. Il fait aussi défiler les listes et bouger les curseurs quand la page est couchée.
- `dist/style-couche.css` est fabriqué par `tools/build.mjs` depuis `style.css` (vw et vh échangés, bords d'écran tournés). Rien à écrire à la main ; les règles du téléphone sont à la fin de `style.css` (`html.mobile`, `.au-doigt`).
- `src/ui/tactile.js` : manche, regard et boutons ; il parle à `input.js` par `appuie / relache / manche`. Une action nouvelle a son dessin (TRAITS) et son nom (NOMS) là, sinon le texte des missions montre son nom de code.
- Plein écran et verrou paysage : `pleinAuto` dans `src/ui/souris.js`, au premier appui, abandonné après deux refus.
- Qualité : `low` au premier lancement, `medium` au mieux après la mesure ; jamais les images en pleine taille.
- Vérifier : `node tools/essai.mjs dev/jeu/telephone.mjs` (VUE=debout pour la page tournée), puis `dev/jeu/telephone2.mjs` (sans mode d'essai).

## Course effacée (0.6.10)
- Une trace abattue emporte toujours le reste de sa course (`efface`, `parcours`, `deroule` dans `src/game/paradoxe.js`) : ses points de passage sautent un à un jusqu'au bout, le décor cède (`courseSaute`), les fûts proches partent pour de vrai si c'est le joueur qui l'a abattue. Jamais à moins de 10 m du joueur, près de la cible ou d'une autre trace, ni dans une mission discrète (`DISCRET`). Le maillon « course » ne compte pas pour la médaille des paradoxes.
- La version (package.json) est écrite en haut à droite du menu.
- Essais : `dev/jeu/course-node.mjs`, images `dev/jeu/course-vues.mjs`.

- Maillages et reliefs (.bin des dossiers actors, vehicules, player, world, masques) : `public/assets` ne change pas, `tools/build.mjs` les range serré dans les paquets par `tools/ranger.mjs` (code 2 dans la liste du paquet) et `src/core/rangement.js` rend les mêmes octets au jeu. Valeurs exactes ; seul l'ordre des sommets et des triangles change. Le rangement est relu et comparé triangle par triangle à chaque construction : un écart arrête la construction.
- Comment : la surface pousse triangle après triangle depuis ses bords ; place prédite par le triangle voisin, normales par les triangles autour, coordonnées d'atlas et de tissage par une fonction affine apprise îlot par îlot. Un nouveau format de .bin s'ajoute dans LIRE (ranger.mjs) et SORTIES (rangement.js) ; inconnu ou refusé, il part en zlib ordinaire.
- Remise à plat dans un ouvrier (`src/core/ouvrier.js`, `dist/js/ouvrier-*.js`), sur place s'il est refusé. Masques de la fin : paquet « film ».
- Résultats gardés dans `art/petit/**/*.serre`, empreintes dans `art/petit/serre.json` : un .bin recuit est rangé de nouveau tout seul (5 à 20 s). Toucher à ranger.mjs ou rangement.js refait tout (2 à 5 min).
- Images : `tools/alleger.py` cale la qualité image par image (SSIM 0,975 et 33 dB au moins). `python3 tools/alleger.py tex/rock_c` force une image.
- Bancs : `dev/poids-bin.mjs [motif]` (gain par fichier, `DIT=1` par canal), `dev/poids-vite.mjs` (temps de lecture), `dev/jeu/temps.mjs` (départ).

## Image (0.7)
- Relief des matières : option `creux: [profondeur en m, occlusion du fond, occlusion du dessus]` de `site()` (src/level/materials.js). On suit le regard dans l'épaisseur jusqu'au fond des joints et des trous, puis on regarde si le soleil y entre. Réglages haut et ultra seulement, à moins de 6,5 m ; borné au ras du mur pour ne pas étirer le motif.
- **Point d'accroche** : `void pose(vec2 uv)` doit rester écrit tel quel dans materials.js, sites/ville/matieres.js s'y greffe (sols de rue, carreau de métro). Sa perte rendait les rues invisibles. Contrôle en une seconde, sans navigateur : `node dev/rendu/greffes.mjs`.
- Œil : un éclair ou un néon ne le ferme plus, petite zone morte, il s'ouvre plus dans les intérieurs de jour (maximum 1,9 à 2,2). Exposition locale en haut et ultra. Étalonnage plus franc de jour ; au crépuscule, ombres froides et lumières chaudes.
- Ombres de contact à 60 % au lieu de 35 %. Une demi-marche de bruit avant le passage en 8 bits, contre les bandes du ciel (medium et plus).
- Bancs : `dev/rendu/banc.mjs` compare deux versions sans relancer (`B.post('/autre/arbre')`, `B.matieres('/autre/arbre')`), `dix.mjs` donne les dix vues témoins, `tremble.mjs` mesure ce qui bouge encore sur une vue immobile, `etabli.js` montre une matière de près en quelques secondes.

## Institut (0.7)
- `src/level/zones/epoques.js` porte tout ce qui change avec l'époque (tentures, fanions, cérémonie, givre, bougies, premiers plans des 8 départs) et les finitions communes. Chaque fonction passe par `apart` : aucun tirage dans la suite commune.
- Ajouts du second passage : `coursive` (fût de la tour au niveau de la passerelle, trémie, dalle), `passerelles`, `seuils` (portes de la tour, trappes de terrasse), `facadeCrete`, `pilotis`. Rien n'y est solide : à plat ou à moins de 12 cm d'un mur.
- `PENDUES` : azimuts des travées à tenture ; ni descente d'eau ni coffret n'y est posé, ils perçaient la toile.
- `PORTES_TOUR` (noyau.js) : la porte nord-ouest est passée de 348,75 à 326,25 degrés, l'escalier hélicoïdal la barrait ; le socle de la tour s'ouvre devant les quatre portes.
- Baies du tambour : meneau central et tube horizontal derrière les lames (avant, un trait blanc vertical).
- Voir sans navigateur : `node dev/level/apercu.mjs <époque> 'nom:x,y,z,cx,cy,cz;…' <dossier> 720`, environ 15 s par vue.
- `node dev/level/normales.mjs <époque>` : sommets sans normale, donc noirs en jeu (une racine de nombre négatif dans une nappe suffit).

## Ville (averse, soir)
- `matieres.js`, `rue(...)` : greffe sur la matière commune. Elle s'accroche à la ligne `void pose(vec2 uv, vec2 dx, vec2 dy)` de `level/materials.js`. Si cette ligne change, le sol ne compile plus, disparaît, et la console dit « greffe perdue » : à relire après chaque réunion.
- L'alpha de la carte des lumières (`lumieres`, rues.js) porte la distance au bord de la chaussée : flaques de caniveau, feuilles mortes. Les feuilles s'arrêtent sous les toits (`sExp`).
- Flaques : eau sombre, reflet de chaque lampe borné (`tr / (1. + 2.6 * max)`), lissé avec la distance. Le relief `creux` reste sous l'eau.
- `carreau(...)` : les joints s'effacent sens par sens, sinon un mur vu de biais devient blanc.
- `details.js` : sacs, cartons, papiers, affiches, climatiseurs, sans tirer dans le hasard du quartier (`aPart`, `semis`).
- Cours : linteaux, tableaux et cordons d'étage. Rideaux de boutique : une lampe allumée derrière.
- Images : `dev/ville/photo.mjs dev/ville/main.js sortie averse@rueE,soir@v8` (vues dans `dev/ville/vues.js`, ou x_y_z_vx_vy_vz_fov).

## Site 12 (0.7)
- Sable posé : `src/sites/desert/sable.js`. Langues contre les murs et coulées sur les dalles lues dans `langues.js` (écrit par `node dev/desert/langues.mjs`, 3 min, à relancer si le bâti bouge). Visuel seulement (27 cm au plus), haute et ultra seulement, effacé au-delà de 120 m.
- Traces de roues et de pas : liste `TR` dans `sable.js` (genre 0 quatre roues, 1 deux roues, 2 pas, 3 camion). Le ruban a la même matière que le sol (`trace` dans `sol.js`) : seuls le creux et la teinte changent.
- `sol.js` : plages lisses entre les rides, pierres à demi enfouies, litage fin et sable retenu sur les replats des parois ; matière `tas` (normales du maillage, bord en grains) pour les congères.
- `flore.js` : ocotillos, agaves, bois mort, virevoltants pris contre les murs. `nature.js` : virevoltants qui roulent sous le vent, trombes au loin (sables), éboulis fin au pied des parois, tempête moins dense au fond du canyon.
- `bati/details.js` : premiers plans des huit départs, épaves de matériel, chevalements au loin. Zone posée en dernier avec son propre tirage : rien d'autre ne bouge.
- Tour d'images : vues nommées dans `dev/desert/vues.js` (`TOUR`), `node tools/shot.mjs dev/desert/main.js <dossier> sables@canyon,... 1280 720`.

## Nature (0.7)
- Nuages en volume (haute et ultra) : bourgeons tirés des cellules du bruit (canal b retourné), tranches plus basses vers l'horizon (0.85 / distance) pour éviter les peignes verticaux, ventres plus sombres au zénith, au soir et à l'aube (`sky.dark`, eras.js).
- Herbe : 27 000 touffes en haute, 38 000 en ultra (basse et moyenne inchangées) ; au-delà de 8 m, 8 brins à 3 triangles. Les touffes rapetissent là où le masque s'éclaircit. Rafales : `vRa` couche et éclaircit les brins.
- Brume : les bancs se posent aussi sur l'eau (`uEauY`, sinon ligne droite sur le lac) ; sous la pluie en haute et ultra ils se strient en rideaux (`uPluie`).
- Pluie : traits plus fins de près, plus larges au loin ; opacité bornée à 0 (sinon liseré noir avec MSAA).
- Essais : dev/world/main.js (banc nature), dev/world/ciel.js (ciel seul), dev/jeu/nature-vues.mjs (vrai jeu ; `LEGER=1` garde les petites textures).
- Reste : bande brune sans neige au bord du lac gelé (groundmat.js, ligne du `p.y` 0.9 à 0.2).

## Objets (0.7)
- Outils : `dev/objets/catalogue.sh` (deux angles, neuf et usé), `dev/objets/apercu.mjs` (silhouette sans navigateur), `dev/objets/compare.mjs` (chocs, objets cassables, triangles entre deux arbres), `dev/objets/planche.py` (planche-contact).
- Studio des engins (`dev/vehicules/main.js`) : il attend maintenant le modèle. Avant, la première vue de chaque engin était vide.
- Engins : dans `tools/blender/vehicules`, une pièce marquée `['net'] = 1` n'est jamais allégée au niveau 0 (roues, phares, cadrans). Blender : `/home/claude/bl/bin/python auto.py berline exporte` (30 à 60 s). Format des .bin inchangé.
- Toiles (`vivant.js`) : la bâche est plaquée sous ses deux sangles (u = .2 et .8) ; un rideau accepte `butee`, le recul maximal, pour ne pas traverser les tubes derrière lui.
- `autos.js`, `cloques()` : rouille à bords francs semée sur les faces de tôle des épaves, dans le moule (partagée par toutes les copies).
- La « peau » de choc des objets cassables vient de leurs triangles : ajouter du détail à un objet change donc un peu ses chocs.

## Armes, mains, sensation (0.7)
- `track()` accepte des clés en directions : `[t, x, y, z, [où pointe la lame], [où regarde le fil]]` (coups de lame, inspection de la lame). Le bras sort à l'opposé du fil : orienter le fil décide donc aussi où passe le coude.
- `plie()` limite l'angle du poignet (45 degrés, puis 30 % de l'excédent) pour les deux bras, dans tous les gestes.
- Traînée de la lame : l'index de la bande avait été avalé par un commentaire `//` en milieu de ligne ; elle se dessinait en éclats blancs.
- Manche : froissé, trame et coutures calculés dans le shader des armes, coupés en Basse et Moyenne (`mats.fin`, uniforme `uFin`).
- Pardons : saut tardif 0,12 s et saut gardé 0,14 s (déjà là) ; un saut demandé pendant qu'on se hisse part maintenant au bord. Vitesses et hauteurs inchangées.
- Recul : compenser de côté compte comme compenser vers le bas, le retour du recul ne dépasse plus le point visé.
- Essais : `dev/player/move.test.mjs`, `dev/player/saccades.mjs`, planches `dev/player/gestes.sh` et `vues.sh`.

## Effets (deuxième passage)
- Explosion (`vfx.js`) : huit rayons mesurent la place libre, le feu se couche le long des murs et chaque explosion a un côté fort. Une fumée de relais naît derrière le feu (émise avant lui, donc dessinée dessous) : elle est là quand il s'éteint, plus de trou entre 1 et 2 s. La colonne continue de naître au sol.
- Éclairage interne (`particles.js`) : les quatre lumières brèves donnent maintenant une couleur et une direction (`vLocL`) ; la fumée est éclairée avec ses quatre rendus, comme par le soleil (`six()`).
- Vent : la fumée passe de 35 à 65 % de la vitesse du vent en cinq secondes. Fondu contre le décor porté à 1 m pour les grandes bouffées. La base plate du film « gerbe » est fondue.
- Impacts : échardes de bois, mottes et brins d'herbe, sable en grains sans cailloux, béton en deux teintes, eau en colonne puis couronne puis écume.
- Stase : la coque tombe en éclats à la fin, brume au sol. Grappin : le crochet déclenche l'impact de la matière touchée.
- Banc : `dev/vfx/regarde.sh <dossier> <noms>` (n- planches, g- gros plans, `cout` pour les mesures), `comparer.py` et `empiler.py` pour les montages.
- Sans clignotement (`settings.flashes`) : l'éclair de l'explosion et de la cible tombe à 30 %.
- Coût (`cout`, calcul logiciel, 640x360, mesure bruitée par la charge) : surcoût de l’explosion par rapport à la scène vide à 0,15, 0,6 et 2,2 s, Haute 31, 24, 30 % avant et 18, 29, 44 % après ; Basse 61, 58, 178 % avant et 28, 47, 93 % après. Émission environ 1,4 ms avant, 1,0 après.

## Sons (0.7)
- L'air du lieu n'est plus un fichier : `src/audio/ambiance.js` calcule vent en rafales, pluie proche et lointaine, toit qui tambourine à l'abri, sable, rumeur, cigales. Table `LIEUX` par époque ; une nouvelle époque a besoin d'une ligne là, d'une dans `VIE` (`monde.js`) et d'une dans `VENTS` (`index.js`).
- Échos : quatre rayons mesurent les parois (9 à 155 m), chaque détonation en revient à l'heure et du bon côté. Part envoyée : table `ECHO`. Coupés en réglage Basse.
- Réverbération : table `ESPACES` (cirque, rue, oued dehors ; couloir, halle, métro dedans), deux convolutions en tout, comme avant.
- Le sol `dirt` sonne sable au désert, gravier ailleurs. `flaque` s'ajoute sous la pluie (`S.mouille`), `equip` au harnais, `respire_*` à l'effort et sous 45 PV.
- La musique suit l'écart avec le fantôme le plus proche (`monde.duel()`) et les écarts mesurés aux portes (`split`).
- Fabrication : `python3 dev/audio/bake.py [filtre]` retire aussi les fichiers devenus inutiles. Contrôles : `audit.py` (fins nettes, coutures, variantes, poids : 3,7 Mo au plus), `faux.mjs` (sans navigateur), `render.mjs` avec `tirs`, `pas`, `chaine`, `souffle`, `repos`.

## Envie (0.7) : relancer sans réfléchir
- Relance : mort 0,65 s puis l'écran, course repartie 0,45 s après la touche ; après une victoire, « Continuer » appelle `game.enchaine()` (survol 1,1 s, deux temps de compte, pas d'ordre de mission : le résultat a déjà montré la suite). `game.presse()` (Espace, A, clic ou doigt pendant le survol) part tout de suite. `game.next()` passe toujours par l'ordre de mission.
- Résultat : `regle()` (temps, rangs, trace, record sur une ligne), `d.goal` = `nextGoal` (le but le plus avancé parmi rang, contrat, déblocage, médaille), un seul gros bouton (`.gros-b`). Les morceaux partagés sont dans `src/ui/carnet.js`.
- `src/game/contrats.js` : trois contrats de familles différentes, `save.agent.contrats`. Rien n'expire ; une course abandonnée ou perdue fait quand même avancer ce qui se cumule. Événements `contrat { id, text }`, `troncon { gap, t }`.
- `src/game/maitrise.js` : quatre sceaux par boucle (`loops[l].sceaux`, bits), `sans` = missions où un sceau n'a pas de sens. `splits.js` : `troncons`, `mieux`, `ideal` (`loops[l].troncons`).
- Défi du jour : `save.daily.hist` (70 jours), `startDaily(jour)` rejoue un jour passé, aucune série de jours affichée ni perdue.
- Déblocages : `PALIERS` dans `medals.js` (finitions, sillages, réticules). Sillage : `src/game/sillage.js` prend la place de `ctx.vfx.tracer` pour la carabine et le pistolet du joueur ; un appel de dessin, aucun avec « Origine ».
- Bancs : `dev/envie/banc.mjs` (tous les écrans sans 3D, 20 s, signale ce qui déborde), `dev/jeu/envie-mesure.mjs` (temps mort), `dev/jeu/envie-vues.mjs` (vrai jeu). Essais : `src/game/envie.test.js`, `save.test.js`.

## Bugs (0.7)
- Essais sans navigateur : `ESSAI=$PWD/dev/jeu/neuf-node.mjs node dev/jeu/integral-node.mjs essai` (relance rapide, contrats, sillages, tronçons, choix final, sauvegardes ; `CAS=` pour choisir, `SAUVE=` pour une ancienne sauvegarde) et `bugs-node.mjs` (avec `node --expose-gc`, le cas `sites` mesure aussi la mémoire).
- `game.next()` et `game.enchaine()` ignorent un second appel tant que la boucle suivante se prépare.
- `game.quit()` et `game.retry()` passent par `laisse()` : un contrat annoncé rempli en course reste acquis.
- `game.choix` : vrai quand le joueur peut tirer ou poser son arme ; au doigt, un bouton « Poser » apparaît alors (action `poser`).
- Sauvegarde : tout enregistrement relu, défi du jour compris, passe par `cleanKills` et `cleanActs`.
- `telephone.mjs` : `DESSIN=0` essaie écrans et commandes sans rien dessiner. Les essais de `src/net` ont de vraies attentes : sur une machine très chargée, « inachevés rendus » peut échouer pour rien.

## Frise de la carrière (0.8)
- Demande d'Erwann (29/12), d'après la frise de Detroit : dès la première fin, « Carrière » ouvre la frise (`ui.show('frise')`) ; l'ancien écran reste derrière « Boucles et temps » et avant la première fin.
- `src/game/frise.js` lit la sauvegarde sans rien y ajouter : chapitres, traces abattues, enregistrements, fins. `src/ui/frise.js` dessine. Une fin ou une voie pas vue n'écrit ni son titre ni son image dans la page.
- Au milieu d'un chapitre au suivant : « Traces épargnées » ou « traces abattues ». C'est ce qui ouvre ou ferme la fin du haut.
- `game.revoir(id)` : va sur les lieux, rejoue la fin, puis l'écran de fin. « Voir la frise » y ramène, `{ neuve: id }` allume son chemin.
- Images : `public/assets/frise/<époque ou fin>.webp`, chargées seulement à l'ouverture de la frise.
- Essais : `src/game/frise.test.js` ; `dev/envie/banc.mjs frise-1,frise-2` puis `dev/envie/frise.mjs` (clavier, souris, doigt, téléphone debout) ; `dev/jeu/frise.mjs` (vrai jeu, sans dessin).
- Vidéos des fins : `dev/jeu/filmer.mjs` puis `dev/jeu/montage.sh`. À refaire et à regarder à chaque version.

## Vrais décors Poly Haven (0.8)
- Demande d'Erwann (29/12) : servir au maximum des modèles et matières scannés (CC0). Sources : dossier partagé `polyhaven/`, liste et auteurs dans LISTE.json ; elles restent hors du dépôt. Tout ce qui sert est nommé dans `public/LICENCES.txt`.
- Fabrication, `dev/polyhaven/` (`SRC=` dossier des modèles) : `roches.mjs` (rochers, cinq paliers), `sapins.mjs`, `lots.mjs` + `lots-plus.mjs` (plantes et objets à leur vraie taille, une planche par lot), `matieres.py` (sols en 2048).
- Nature : `world/roches.js`, `sapins.js`, `lots-ph.js`. `buildRocks(ctx, mat, terrain, scans, bois)` et `buildForest(…, sapins, …)` ont besoin des formes ; sans navigateur, les prendre dans `dev/level/nature-ph.mjs`.
- Décor bâti : `level/objets-ph.js`. `poser(k, nom, x, y, z, ry, { s, col, niv, surf })` verse l'objet dans la trousse, matière `ph_<lot>` : il cède, fait son ombre et entre dans les lots comme le reste. Rend false si le lot manque : l'appelant dessine alors l'ancienne pièce. Toujours l'entourer d'une boîte solide.
- Ne jamais ajouter ni retirer un tirage `k.r()` en posant un objet : tout le reste du lieu bougerait. Prendre `graine(k, n)`.
- Voir un objet seul : `node tools/shot.mjs dev/level/musee.js shots/ph/obj "aube@ph.<nom>:35:18:1"`, tous d'un coup : `ph.etal`, `ph.etal2`. Nature : `dev/world/main.js`.
- Après tout changement de rocher ou d'objet : `dev/level/severe.mjs <époque>`, puis `dev/level/bake-nav.mjs`.
- Fûts : la planche est grise là où la peinture était bleue ; la teinte vient de `col`. Rouge reste réservé à ce qui explose.

## Souris et pause (0.8.2)
- Après Échap, Chrome refuse la souris environ 1,3 s, puis exige un geste (Échap n'en est pas un). Le jeu n'attend pas et ne rouvre jamais la pause pour ça : `src/ui/souris.js` redemande la souris, puis affiche « Clique pour capturer la souris ».
- Un appui sur Échap n'agit qu'une fois : `nav.js` le sert d'abord et le marque (`preventDefault`), `souris.js` et `input.js` l'ignorent alors, répétitions comprises.
- Essai : `PAUSE=fenetre|plein|refus node tools/essai.mjs dev/jeu/pause.mjs 960 540` (faux navigateur aux règles de Chrome).

## Du jeu aux scènes (0.8.3)
- Demande d'Erwann : aucune scène ne doit couper l'action (moto en l'air, puis il marche). Fin de l'acte II : `src/cinema/arrivee.js` prend la main (`player.guide`), freine l'engin, attend le sol, fait descendre et marcher, puis lève la poussière avant d'ouvrir le film.
- Tout autre passage se fait sous le voile : `ui.couvre(ms, 'noir' | 'sable')`, changer la caméra, `ui.decouvre(ms)`. Jamais de saut de caméra à découvert.
- La caméra de mise à mort part de ce que le joueur voit (volant et vue arrière compris).
- Essais : `dev/jeu/arrivee.mjs` (mesures ; `VUES=1` pour les images), `dev/jeu/raccords.mjs`, `dev/jeu/frise-menu.mjs`.

## Choisir une boucle (0.8.4)
- Demande d'Erwann : il aime les deux écrans de choix, mais pas mélangés. « Frise des fins » et « Carrière » ne se renvoient jamais l'un à l'autre ; ils ont chacun leur entrée au menu et leur titre.
- Frise : un chapitre ouvre ses quatre boucles sur place (`.volet-f`), un second choix lance. Carrière : une date se déplie au clic, au clavier ou à la manette, jamais au survol (`ui.nav.survol`).
- Lancer une boucle depuis un écran passe par `ui.lance(chapitre, boucle, 'frise' | 'career')` ; `game.quit()` y ramène sur le bon chapitre (`ui.menu`). Le menu principal remet `depuis` à zéro.
- Essai : `dev/jeu/frise-menu.mjs`.

## Les deux voies d'un chapitre (0.8.5)
- `ghostKills` d'une boucle garde la course la plus propre (elle décide de la fin). Elle ne peut donc pas dire si une trace a déjà été abattue : c'est `chapters[c].abattues[l]`, le plus grand nombre jamais abattu, course gagnée ou non, qui ne redescend jamais (`abat`, src/game/save.js).
- Frise : « Traces épargnées » se lit sur `tuees === 0`, « Traces abattues » sur `abattues > 0`. Les deux peuvent être ouvertes. Une voie masquée dit comment l'ouvrir.
- Essai : `CAS=voies ESSAI=$PWD/dev/jeu/bugs-node.mjs node dev/jeu/integral-node.mjs essai`.

## Cases masquées et enregistrements (0.8.6)
- Une case masquée dit toujours ce qui manque : boucles à refaire sans abattre de trace (`aRefaire`, src/game/frise.js), lieu de l'enregistrement et boucle la plus proche (`CACHETTES`, src/story/cachettes.js ; mêmes mots que le niveau, un test compare). La valider mène au bon endroit.
- En carrière, un enregistreur du chapitre pas encore ramassé se signale à l'écran à moins de 70 m (`BANDE`, src/ui/hud.js).
- La dernière boucle de l'acte II finit par un film et n'a pas de temps : « Fin » sur la frise, « finie » dans les listes.
- Essais : `dev/jeu/cases.mjs` ; `node dev/level/bandes.mjs <époque>` dit si les enregistreurs sont accessibles à pied (escaliers raides et grappin non comptés).

## Retours du testeur téléphone (0.9.0)
- **Dialogues** : une phrase attend le joueur. Le réalisateur (`src/game/scenes/index.js`, `tient`) n'avance seul que sur un plan muet ou une phrase coupée net (`coupe`). Clic, doigt, Espace, Entrée, A, → : phrase suivante, deux appuis à moins de 250 ms n'en font qu'un. Échap, Start ou le bouton « Passer la scène » (`data-hors` : jamais au focus) : tout passer. Même règle pour `playLines` et les fins. Réglage « Dialogues » (`settings.dialogues` : `toucher` ou `auto`) ; `dev/jeu/filmer.mjs` met `auto`.
- **Film de l'acte II** : un appui saute à la phrase ou au plan suivant (`film.apres`), garder Espace, le clic ou A 1,1 s passe la scène, bouton « Passer la scène » au doigt. Une phrase ne s'efface pas avant d'avoir pu être lue (`S.lu`, `retient`).
- **Chargement** : la vue du lieu (`assets/affiche/<époque>.webp`), son nom, une astuce, la barre ; `ctx.eraVue` dit où l'on va. L'écran s'efface en fondu sur la suite.
- **Mini-carte** (`src/ui/minicarte.js`, calculs dans `relief.js`) : relief relevé par rayons verticaux pendant le chargement, donc toujours d'accord avec les collisions, toits compris. Dans le coin, le haut est devant le joueur ; en grand (Tab, action `carte`, ou un appui), le nord est en haut, avec noms et écarts de hauteur. ▲ et ▼ dès 2,6 m d'écart. Ronds : traces (bleu, violet) ; carrés : amis, à leur couleur ; losange : cible ; petits rectangles : enregistrements à moins de 70 m. Réglage « Mini-carte ». Les ennemis n'y sont pas.
- **Enrôlement** (`src/game/epreuves/`, écrans dans `src/ui/enrolement.js`) : quinze épreuves (dix en 0.9.0) au Hangar 7, époque `zenith`, mode `epreuve`. Ni garde, ni trace, ni classement, ni contrat ; +100 d'expérience la première fois. Meilleurs temps dans `save.agent.aptes`. Ajouter une épreuve : une ligne dans `data.js`, et une règle dans `REGLES` si ce n'est pas « abattre toutes les cibles ». Proposé avant la toute première partie, jamais imposé.
- Essais : `dev/jeu/retours.mjs`, `minicarte.mjs`, `enrolement.mjs`, `fin2.mjs` (TEL=1 pour la taille téléphone).

## Grappin facile et grenade sans à-coup (0.9.1)
- **Mesure d'abord** : `dev/jeu/grappin-joueurs.mjs` joue « je veux monter là-haut » sur les trois cartes avec six mains (nul, moyen, pro ; PC, téléphone). Montée du premier coup, 0.9.0 → 0.9.1 : nul 3 à 25 % → 85 à 95 %, moyen 30 à 48 % → 88 à 100 %, pro 48 à 63 % → 95 à 100 %. Relancer après tout changement de `grapple.js`.
- **Visée** (`cherche`) : l'accroche est cherchée jusqu'à 9 degrés du réticule, 12 au doigt et à la manette. Un bord ou un toit passe avant un pan de mur ; le sol sous le joueur ne compte que s'il est visé. Portée 32 m.
- **Bord** (`bord`) : depuis un mur, une corniche ou un dessous de dalle touché, le crochet va au bord du toit jusqu'à 6,5 m plus haut, s'il y a la place de s'y tenir. Le repère s'y pose, avec un triangle.
- **Arrivée** (`surBord` dans player.js) : on monte sur le bord où que l'on regarde et sans rien appuyer. Sauter lâche en route ; un second appui ne décroche pas pendant les 0,4 premières secondes.
- Rien d'accrochable : charge gardée, et l'écran dit pourquoi (`grappleMiss`).
- **Outil changé** : `REVU` dans `epreuves/data.js`. L'ancien « apte » tombe, la liste dit « À repasser », l'expérience n'est pas payée deux fois.
- **Grenade lancée** : deux modèles rangés cachés dans le monde, avec leurs propres matériaux, donc dessinés à la répétition du chargement. Essai : `dev/jeu/accroc-g.mjs` (`SANS=1` : la même course sans lancer).

## Grappin en main, carte 3D, engins lisibles (0.10.0)
- **Grappin** : c'est une arme tenue (`WEAPONS.grappin`, `outil: true`, objet `list.grappin`, hors du tableau des armes). `weapons.outil()` le prend ou le range, un clic appelle `grapple.press()`. Arrivé les pieds au sol, l'arme d'avant revient seule ; en l'air il reste en main. Viseur fixe du fusil, plus aucun repère qui bouge (demande d'Erwann). Un essai qui lance le grappin fait `outil(true)` puis `press()`. Nouvelle arme ou nouvelle forme : `node dev/player/bake.mjs ombre`.
- **Grande carte** (`src/ui/maquette.js`, ouverte par `minicarte.js`) : maille taillée dans les mêmes hauteurs que la petite, qui reste à plat. Deux cases de sol naturel se joignent toujours en pente ; sinon un saut de plus de 1,7 m fait un mur. Dessinée par le moteur après l'image (`ctx.ui.mini.apres()`), noms et épingles en 2D par-dessus. Ouverte, le regard tourne la maquette (`input.carte`), la partie continue. Les traces gardent x, y, z (pas de 3).
- **Engins** : `v.signale` sur les trois lieux = on peut le prendre : feux de détresse, volant à l'écran à moins de 60 m, volant sur la grande carte. Toute voiture intacte du décor a un `sabot()` jaune ou une bâche. Ne jamais poser une voiture intacte sans l'un des trois.
- **Ennemis invisibles** : un corps réutilisé gardait la sphère d'affichage de l'ancien mort ; `body()` (src/actors/index.js) la remet à neuf. Essai : `dev/jeu/disparus-node.mjs`. Ce qui traîne d'une course à l'autre : `dev/jeu/fuites-node.mjs`.
- **Enrôlement** : quinze épreuves ; objets solides et agrès dans `epreuves/agres.js`. Tout geste ou outil du jeu doit y avoir son épreuve.
- **Nature** : arbres lointains rangés multipliés par l'alpha (sinon liseré sombre) ; roche relue à l'échelle du bloc entre 14 et 320 m (`w3`, groundmat.js) ; cirrus (`sky.cirrus`, eras.js).

## Une main au volant, grande carte sans gel (0.10.1)
- Au volant, le corps assis et la vue à pied (`viewmodel.js`) ne montrent jamais le même bras. Tir : droite à l'arme, gauche au guidon. Rechargement et stase : les deux mains viennent de `viewmodel.js`, celles du corps s'effacent. Essai : `dev/jeu/mains.mjs` (cinq engins, cinq armes ; `VUES=1` dessine).
- `anim.hide[os]` : 1, caché ; 2 + os, replié sur cet os (la peau voisine se referme, à prendre quand on le voit de près).
- Manche et gant au volant : tenue `siege` de `skins.js`, celle du corps assis ; elle n'est pas proposée au joueur.
- La maquette de la grande carte est taillée sous l'écran de chargement (`minicarte.prepare`), plus au premier appui sur Tab.
- `dev/jeu/enr-singe.mjs` : enrôlement avec une sauvegarde 0.9.1, vrais clics, touches au hasard ; `SEULES=`, `GRAINE=`.

## Son propre corps vu du siège (0.10.2)
- `T.oeil` (types.js) est l'axe du cou, pas l'œil. `camera()` (conduite.js) met les yeux devant lui (`COU` : avant, plus avant quand on baisse la tête, haut) et les fait tourner autour. Posés sur l'axe, ils étaient dans le buste : on voyait à travers.
- Le corps du conducteur se dessine des deux côtés (`conducteur()`, src/actors/index.js) : l'intérieur d'une manche ou d'un col n'est pas un trou.
- Essai : `dev/jeu/corps-vu.mjs` lance un rayon par point d'écran et compte les peaux vues de dos (cinq engins, six gestes, 28 regards). À relancer si un siège, un œil ou la pose assise change. `VUES=1` dessine ; à pied : `dev/jeu/pieds-vus.mjs`.
- Menu, carrière finie (`reste()`, src/game/frise.js) : fins manquantes, sinon enregistrements manquants (« Continuer » ouvre la carrière au chapitre voulu), sinon tout est trouvé. Un enregistrement n'est pas une fin. Essai : `dev/jeu/reste-menu.mjs`.
