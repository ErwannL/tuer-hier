# TUER HIER — contrats entre modules

FPS 3D navigateur (three r187, WebGL2, ES modules, pas de TypeScript). Boucle : tuer la cible, recommencer depuis un autre point d'insertion, plus vite que ses propres fantômes (relecture des parcours précédents), qu'on peut abattre. Lore : la cible masquée est le joueur, avant son inscription au programme. Cinq époques (ERAS) : chaque chapitre remonte plus loin, le même site passe de la ruine au neuf.

**Direction artistique** : réalisme de studio AAA. Station alpine brutaliste, béton brut taché, acier, verre, roche, sapins, brume, volumétrie. Couleurs : béton et ardoise neutres ; ORANGE SANG `#ff4b1f` réservé à la cible et au danger ; BLEU GLACE `#9fd8e6` réservé aux fantômes et au temps ; blanc os `#e9e4da` pour le texte. Pas de néon cyberpunk, pas de low-poly, pas d'aspect prototype. Les débris de l'explosion du Noyau sont FIGÉS en l'air : ce sont les plateformes.

## Règles
- N'écris que dans tes dossiers. `src/core/{emitter,clock}.js`, `src/world/layout.js`, `src/game/*`, `src/main.js`, `tools/*`, ce fichier : au chef d'orchestre. Lis `layout.js` et `recorder.js` avant tout. Un manque dans le contrat : adapte-toi et signale-le dans ton rapport final.
- Aucune ressource réseau, aucune adresse absolue (`assets/...` relatif, jamais `/assets`), pas d'eval, pas de script dans le HTML. localStorage : clés `tuer-hier.*` seulement, dans try/catch.
- Texte venu d'un autre joueur : textContent, jamais innerHTML.
- Ressources permises : `public/assets/` (textures CC0, voir plus bas), et ce que tu fabriques toi-même (procédural, python3 + numpy + PIL). N'installe aucun paquet, ne va chercher ni GitHub ni site ; en particulier n'utilise PAS ara3d, ara3d-data ni dramatis (refusés).
- Zéro allocation par image dans les boucles chaudes. Budget total du jeu en qualité haute : < 700 draw calls, < 1,8 M triangles, 60 i/s sur une carte graphique de milieu de gamme. Instancie et fusionne.
- Chaque système a `update(dt)` et accepte `ctx.settings.quality` ∈ 'low' | 'medium' | 'high' | 'ultra'. Écoute `events 'settings'` si utile.
- Commentaires et textes du jeu en français (tutoiement). Code lisible, sans superflu.
- Vérifie VISUELLEMENT ton travail : crée `dev/<module>/main.js` (bouchons pour ce qui manque), puis `node tools/shot.mjs dev/<module>/main.js shots/<module> nom1,nom2` et REGARDE les jpg avec Read. Itère jusqu'à ce que ce soit réellement beau ou juste. Machine sans carte graphique (SwiftShader), 4 cœurs partagés entre 8 agents : rends seulement les images à regarder (pas de requestAnimationFrame dans dev/), 960x540, `preserveDrawingBuffer:true`, et avance le temps avec des update(1/60) en boucle.
- Pas de git commit. N'arrête que tes propres processus.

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
`src/story/story.js` exporte `CHAPTERS` : 5 chapitres `{ id, era, title, intro:[{who,text}], loops:[{ spawn, brief, radio:[{ at, who, text }], after }], outro }` (4 boucles chacun, spawns de SPAWNS du plus loin au plus proche), `ENDINGS`, `LORE`.

## Réseau — `src/net/`, `server/`
`createNet(ctx)` → `{ available(): Promise<{ transport, why }>, create({name}), join({code,name}), leave(), me, isHost, players, on(ev, fn), sendState(s), sendRecording(rec), send(type, data), setReady(b), startMatch(opts), latency }`. Transports interchangeables : `room` (capacité `claude.use('room')` d'un artifact claude.ai), `ws` (serveur Node), `sse` (repli HTTP), `local` (BroadcastChannel entre onglets).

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
