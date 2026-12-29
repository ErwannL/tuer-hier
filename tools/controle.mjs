// Contrôle le dossier livré avant sa mise en ligne : node tools/controle.mjs [dossier]   (livraison/tuer-hier par défaut)
// S'arrête au premier défaut avec un message clair et le code 1. Lancé par GitHub Actions avant chaque publication.
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { dirname, join, posix } from 'node:path';

// Garde-fou de taille, en millions d'octets. MO : tout le dossier (le serveur en garde plusieurs versions, et un joueur finit par en
// recevoir l'essentiel). MO_FICHIER : un seul fichier, car un paquet n'est utilisable qu'une fois arrivé (25 Mo : environ 12 s
// à 2 Mo/s, le débit mesuré du serveur) ; de toute façon GitHub refuse au-delà de 100.
const D = process.argv[2] ?? 'livraison/tuer-hier', MO = 150, MO_FICHIER = 25;
const rate = m => { console.error('REFUSÉ : ' + m); process.exit(1); };
const lire = f => readFileSync(join(D, f), 'utf8');
/** Le passage trouvé et un peu de ce qui l'entoure : main.js tient sur une ligne, un numéro de ligne ne dirait rien. */
const autour = (s, m) => s.slice(Math.max(0, m.index - 30), m.index + m[0].length + 30).replace(/\s+/g, ' ');

// ---------- fichiers ----------
const fichiers = new Map(); // chemin -> taille
(function parcourir(sous) {
  for (const n of readdirSync(join(D, sous))) {
    const f = posix.join(sous, n), st = lstatSync(join(D, f));
    if (st.isSymbolicLink()) rate(`${f} est un lien symbolique : mets le vrai fichier à la place.`);
    if (n.startsWith('.') && f !== '.env.example') rate(`${f} est caché (son nom commence par un point) : seul .env.example est permis.`);
    if (st.isDirectory()) parcourir(f); else if (st.isFile()) fichiers.set(f, st.size); else rate(`${f} n'est ni un fichier ni un dossier.`);
  }
})(lstatSync(D, { throwIfNoEntry: false })?.isDirectory() ? '' : rate(`le dossier ${D} n'existe pas : lance « node tools/build.mjs » puis « node tools/livrer.mjs ».`));

for (const f of ['dist/index.html', 'dist/main.js', 'dist/style.css', 'dist/LICENCES.txt', 'server/server.mjs', 'package.json', '.env.example']) {
  if (!fichiers.has(f)) rate(`${f} manque.`);
  if (!fichiers.get(f)) rate(`${f} est vide.`);
}
const mo = [...fichiers.values()].reduce((a, b) => a + b, 0) / 1e6;
const gros = [...fichiers].sort((x, y) => y[1] - x[1]), poids = ([f, t]) => `${f} (${(t / 1e6).toFixed(1)} Mo)`;
if (mo > MO) rate(`le dossier pèse ${mo.toFixed(1)} Mo, la limite est de ${MO} Mo. Les plus lourds : ${gros.slice(0, 5).map(poids).join(', ')}.`);
if (gros[0][1] > MO_FICHIER * 1e6) rate(`${poids(gros[0])} dépasse ${MO_FICHIER} Mo, la limite pour un seul fichier : allège-le ou coupe-le en plusieurs paquets.`);

// ---------- adresses ----------
/** Une adresse écrite dans la page ou la feuille de style : relative, et le fichier existe. */
function cite(depuis, adresse) {
  const a = adresse.trim().replace(/&amp;/g, '&'); if (!a || /^(#|data:|blob:)/i.test(a)) return;
  if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(a)) rate(`${depuis} cite « ${a} » : aucune adresse complète ni autre site.`);
  if (a.startsWith('/')) rate(`${depuis} cite « ${a} », une adresse absolue : enlève le « / » du début, le jeu est servi dans /tuer-hier/.`);
  const f = posix.join(dirname(depuis), decodeURIComponent(a.split(/[?#]/)[0])).replace(/\/$/, '/index.html');
  if (!fichiers.has(f)) rate(`${depuis} cite « ${a} », mais ${f} n'existe pas.`);
}
for (const f of fichiers.keys()) if (f.endsWith('.html')) {
  const s = lire(f).replace(/<!--[\s\S]*?-->/g, '');
  for (const m of s.matchAll(/<script\b([^>]*)>([\s\S]*?)(?:<\/script\s*>|$)/gi)) if (m[2].trim() || !/\ssrc\s*=/i.test(m[1])) rate(`${f} contient un script écrit dans la page (« ${autour(s, m).slice(0, 90)} ») : mets-le dans src/.`);
  for (const m of s.matchAll(/<[a-z][^>]*?\s(on[a-z]+\s*=|[a-z-]+\s*=\s*["']?\s*javascript:)/gi)) rate(`${f} contient du script dans une balise (« ${m[1]} ») : utilise addEventListener dans src/.`);
  if (f.startsWith('dist/')) for (const m of s.matchAll(/\s(?:src|href|poster|data)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi)) cite(f, m[1] ?? m[2] ?? m[3]);
}
for (const m of lire('dist/style.css').matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)|@import\s*["']([^"']*)/gi)) cite('dist/style.css', m[1] ?? m[2] ?? m[3] ?? m[4]);

// « /assets », « /api », « /main.js »... entre guillemets : tout ce que le jeu pourrait demander à la racine du site au lieu de son dossier.
const racine = [...new Set([...fichiers.keys()].filter(f => f.startsWith('dist/')).map(f => f.split('/')[1])), 'api', 'tuer-hier'].map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
const scripts = [...fichiers.keys()].filter(f => /^dist\/.*\.js$/.test(f)); // main.js, et les morceaux demandés à la volée
for (const f of ['dist/index.html', 'dist/style.css', ...scripts]) {
  const s = lire(f);
  for (const m of s.matchAll(/\b(?:https?|wss?|ftp):\/\/[^\s"'`<>)\\]*|["'`(]\/\/[a-z0-9-]+\.[a-z][^\s"'`<>)\\]*/gi)) if (!m[0].startsWith('http://www.w3.org/')) rate(`${f} contient l'adresse d'un autre site (« ${m[0]} ») : le jeu ne charge que ses propres fichiers.`);
  for (const m of s.matchAll(new RegExp(`["'\`(]/(?:${racine})(?![\\w-])`, 'g'))) rate(`${f} contient une adresse absolue (« ${autour(s, m)} ») : écris-la sans « / » au début, le jeu est servi dans /tuer-hier/.`);
}

// ---------- sauvegardes du navigateur (l'adresse est partagée avec d'autres jeux) ----------
// Une clé passée par une variable n'est pas vérifiable ici ; toutes celles qui sont écrites en clair le sont.
for (const f of scripts) {
  const js = lire(f);
  for (const m of js.matchAll(/\b(?:local|session)Storage\s*(?:\?\.|\.|\[\s*["'`])\s*(\w+)(?:["'`]\s*\])?(?:\s*\(\s*(["'`])([^"'`]*))?/g)) {
    if (m[1] === 'clear') rate(`${f} vide tout le stockage du navigateur (« ${autour(js, m)} ») : les sauvegardes des autres jeux y passeraient. Efface seulement les clés « tuer-hier. ».`);
    const cle = /^(getItem|setItem|removeItem)$/.test(m[1]) ? m[3] : /^(key|length)$/.test(m[1]) ? undefined : m[1];
    if (cle !== undefined && !cle.startsWith('tuer-hier.')) rate(`${f} utilise la clé de stockage « ${cle} » : elle doit commencer par « tuer-hier. ».`);
  }
}

// ---------- secrets (le journal est public : on dit où, jamais quoi) ----------
const SECRETS = { 'une clé privée': /-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'un jeton GitHub': /\bgh[pousr]_[A-Za-z0-9]{20,}|\bgithub_pat_[A-Za-z0-9_]{20,}/, "une clé d'API (sk-…)": /\bsk-[A-Za-z0-9_-]{20,}/, 'une clé AWS': /\bAKIA[0-9A-Z]{16}\b/, 'une clé Google': /\bAIza[0-9A-Za-z_-]{35}/, 'une clé Tailscale': /\btskey-[a-z]+-[A-Za-z0-9]{8,}/, 'un jeton Slack': /\bxox[abeprs]-[A-Za-z0-9-]{10,}/, 'un webhook Discord': /discord(?:app)?\.com\/api\/webhooks\/\d+/ };
for (const f of fichiers.keys()) { const s = readFileSync(join(D, f), 'latin1'); for (const [quoi, r] of Object.entries(SECRETS)) if (r.test(s)) rate(`${f} contient ${quoi}. À retirer, puis à remplacer chez son fournisseur : un secret écrit dans le code n’est plus secret.`); }
console.log(`Dossier : ${fichiers.size} fichiers, ${mo.toFixed(1)} Mo sur ${MO}, le plus lourd ${poids(gros[0])} sur ${MO_FICHIER}, rien à redire.`);

// ---------- le serveur livré répond ----------
const port = await new Promise(ok => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
const serveur = spawn(process.execPath, ['server/server.mjs'], { cwd: D, env: { PATH: process.env.PATH, HOST: '127.0.0.1', PORT: String(port), BASE: '/tuer-hier' }, stdio: ['ignore', 'pipe', 'pipe'] });
let journal = '', arret = null;
for (const flux of [serveur.stdout, serveur.stderr]) flux.on('data', d => { journal = (journal + d).slice(-3000); });
serveur.on('exit', (code, signal) => { arret = code ?? signal; });
process.on('exit', () => serveur.kill('SIGKILL'));
const url = `http://127.0.0.1:${port}/tuer-hier/`, demande = f => fetch(url + f, { signal: AbortSignal.timeout(5000), redirect: 'manual' });
const panne = m => rate(`${m}${journal ? '\n--- ce que dit le serveur ---\n' + journal.trim() : ''}`);
for (const fin = Date.now() + 15000; ;) {
  if (arret !== null) panne(`server/server.mjs s'arrête au démarrage (code ${arret}).`);
  try { await demande('api/info'); break; } catch { if (Date.now() > fin) panne('server/server.mjs ne répond pas après 15 secondes.'); await new Promise(ok => setTimeout(ok, 150)); }
}
try {
  for (const [adresse, f, type] of [['', 'dist/index.html', 'text/html'], ['main.js', 'dist/main.js', 'text/javascript'], ['style.css', 'dist/style.css', 'text/css']]) {
    const r = await demande(adresse), corps = Buffer.from(await r.arrayBuffer());
    if (r.status !== 200) panne(`le serveur répond ${r.status} sur /tuer-hier/${adresse}.`);
    if (!r.headers.get('content-type')?.startsWith(type)) panne(`/tuer-hier/${adresse} est servi avec le type « ${r.headers.get('content-type')} » au lieu de ${type}.`);
    if (!corps.equals(readFileSync(join(D, f)))) panne(`/tuer-hier/${adresse} n'est pas le contenu de ${f}.`);
  }
  const r = await demande('api/info'), info = await r.json().catch(() => null);
  if (r.status !== 200 || info?.ok !== true || info.jeu !== 'tuer-hier') panne(`api/info répond ${r.status} ${JSON.stringify(info)} au lieu de {"ok":true,"jeu":"tuer-hier",…}.`);
} catch (e) { panne(`le serveur livré ne répond plus : ${e.message}.`); }
const fini = new Promise(ok => serveur.on('exit', ok)); serveur.kill('SIGTERM');
if (await Promise.race([fini, new Promise(ok => setTimeout(ok, 8000, 'lent').unref())]) === 'lent') panne('le serveur ne s’arrête pas quand on le lui demande (SIGTERM) : une mise à jour resterait bloquée.');
console.log(`Serveur : la page, main.js, style.css et api/info répondent.\nBON POUR LA MISE EN LIGNE : version ${JSON.parse(lire('package.json')).version}.`);
