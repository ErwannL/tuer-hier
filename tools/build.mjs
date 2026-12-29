// Construit dist/ : index.html + main.js + assets. Aucun script dans le HTML (règle Kalyos).
// Les ressources partent en quelques paquets lus au fil de l'eau par src/core/ressources.js ; aucun nom de fichier d'origine n'est à changer ailleurs.
import { build } from 'esbuild';
import { createHash } from 'node:crypto'; import { dirname } from 'node:path'; import { execFileSync } from 'node:child_process'; import { deflateSync } from 'node:zlib';
import { ranger } from './ranger.mjs';
import { cpSync, existsSync, rmSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
const dev = process.argv.includes('--dev'), sha = b => createHash('sha1').update(b).digest('hex').slice(0, 10);
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist', { recursive: true });
cpSync('public', 'dist', { recursive: true });
for (const f of ['confidentialite.html', 'confidentialite.css']) cpSync('server/' + f, 'dist/' + f);

// ---------- les sons partent en un seul fichier (lu par src/audio/index.js), sauf l'ambiance de chaque époque, lue seule le moment venu
const sfx = 'dist/assets/sfx/', idx = {}, parts = []; let at = 0;
for (const f of readdirSync(sfx).filter(f => f.endsWith('.mp3') && !/^amb_/.test(f)).sort()) { const b = readFileSync(sfx + f); idx[f.slice(0, -4)] = [at, b.length]; at += b.length; parts.push(b); rmSync(sfx + f); }
const head = Buffer.from(JSON.stringify(idx)), len = Buffer.alloc(4); len.writeUInt32LE(head.length); writeFileSync(sfx + 'sons.bin', Buffer.concat([len, head, ...parts]));

// ---------- versions allégées : refaites seulement si l'original a changé (art/petit/index.json garde les empreintes)
const liste = d => readdirSync('public/assets/' + d).filter(f => /\.(webp|bin|hdr)$/.test(f)).sort().map(f => d + '/' + f), PT = 'art/petit/', tous = ['world', 'tex', 'hdr', 'actors', 'player', 'vfx', 'vehicules', 'masques'].flatMap(liste);
const reduire = f => /\.hdr$/.test(f) || (/^(tex|actors|vfx|world)\/.*\.webp$/.test(f)), petit = f => PT + f.replace(/\.hdr$/, '.ciel');
let vu = {}; try { vu = JSON.parse(readFileSync(PT + 'index.json')); } catch { /* premier passage */ }
const neuf = Object.fromEntries(tous.filter(reduire).map(f => [f, sha(readFileSync('public/assets/' + f))])), faire = Object.keys(neuf).filter(f => vu[f] !== neuf[f] || !existsSync(petit(f)));
if (faire.length) { try { execFileSync('python3', ['tools/petits.py', ...faire.map(f => `public/assets/${f}>${petit(f)}`)], { stdio: 'inherit' }); writeFileSync(PT + 'index.json', JSON.stringify(neuf, null, 0)); } catch (e) { console.warn('versions allégées non refaites :', e.message); } }

// ---------- maillages et reliefs rangés serré (tools/ranger.mjs), refaits seulement si l'original ou la façon de ranger a changé : art/petit/serre.json garde les empreintes
const facon = sha(Buffer.concat(['tools/ranger.mjs', 'src/core/rangement.js'].map(f => readFileSync(f)))), serre = f => PT + f.replace(/\.bin$/, '.serre'); let rangs = {}; try { rangs = JSON.parse(readFileSync(PT + 'serre.json')); } catch { /* premier passage */ }
for (const f of tous.filter(f => f.endsWith('.bin'))) { const b = readFileSync('public/assets/' + f), c = sha(b) + facon; if (rangs[f]?.[0] === c && (!rangs[f][1] || existsSync(serre(f)))) continue; const z = ranger(f, b); rangs[f] = [c, z ? 1 : 0]; if (z) { mkdirSync(dirname(serre(f)), { recursive: true }); writeFileSync(serre(f), z); } console.log('rangé', f, b.length, '->', z?.length ?? 'tel quel'); writeFileSync(PT + 'serre.json', JSON.stringify(rangs, null, 0)); }

// ---------- paquet « jeu » : ce que tous les sites demandent ; « institut », « ville », « desert » : le reste du site ; « ciel-… » : un ciel ; « film » : les masques de la fin ; « engins » : ceux que l'Institut n'a pas. Ensemble ils suffisent pour jouer. « decor » et « persos » : images en pleine taille, gardées en vrais fichiers .webp et lues ensuite (un hébergeur peut refuser des images rangées dans un .bin)
const paquets = {}, SOL = /^tex\/(rock|mossrock|grassrock|forest|snow|sandstone|bark)_/, rang = f => /^world/.test(f) ? 0 : SOL.test(f) ? 1 : /^hdr/.test(f) ? 2 : /^tex/.test(f) ? 3 : /^actors.*bin/.test(f) ? 4 : /^actors/.test(f) ? 5 : /^vehicules/.test(f) ? 7 : 6;
mkdirSync('dist/assets/p', { recursive: true });
// Chaque paquet commence par sa signature, « THPAQUET » (8 octets, comptés dans t) : sans elle, un paquet dont le premier fichier est une image passe pour une image.
function paquet(nom, fichiers, lire) { const L = [], B = []; for (const f of fichiers) { let b = lire(f), z = 0; if (/\.bin$/.test(f)) { z = rangs[f]?.[1] ? 2 : 1; b = z === 2 ? readFileSync(serre(f)) : deflateSync(b, { level: 9 }); } L.push(z ? ['assets/' + f, b.length, z] : ['assets/' + f, b.length]); B.push(b); } const tout = Buffer.concat([Buffer.from('THPAQUET'), ...B]), url = `assets/p/${nom}-${sha(tout)}.bin`; writeFileSync('dist/' + url, tout); paquets[nom] = { url, t: tout.length, f: L }; }
const VILLE = /^tex\/(pave|gazon|pierre|toit|crepi|enseignes|feuilles|fer|d_rameaux)_/, chez = f => /ph-objets/.test(f) ? 'objets' : /ph-(rue|pots)/.test(f) ? 'ville' : /roches-foret|sapins|ph-sousbois/.test(f) ? 'institut' : /^hdr/.test(f) ? 'ciel-' + f.slice(4, -4) : /^masques/.test(f) ? 'film' : /desert|ph-plantes|^tex\/d_/.test(f) ? 'desert' : /^actors\/kit_ville/.test(f) || VILLE.test(f) ? 'ville' : /motoneige/.test(f) ? 'institut' : /vehicules\/(moto|berline)/.test(f) ? 'engins' : 'jeu';
const ordre = [...tous].sort((a, b) => rang(a) - rang(b)); // stable : l'ordre du paquet est l'ordre d'arrivée
for (const nom of new Set(['jeu', 'institut', 'ville', 'desert', ...ordre.map(chez)])) paquet(nom, ordre.filter(f => chez(f) === nom), f => { const p = reduire(f) && petit(f); if (p && existsSync(p)) return readFileSync(p); if (/\.hdr$/.test(f)) throw new Error('ciel compact absent : ' + f); return readFileSync('public/assets/' + f); });
const grands = ordre.filter(f => reduire(f) && !/\.hdr$/.test(f)); for (const [nom, L] of [['decor', grands.filter(f => !/^actors/.test(f))], ['persos', grands.filter(f => /^actors/.test(f))]]) paquets[nom] = { f: L.map(f => ['assets/' + f]) };
for (const f of tous) if (!grands.includes(f)) rmSync('dist/assets/' + f);
for (const d of ['world', 'tex', 'hdr', 'actors', 'player', 'vfx', 'vehicules', 'masques']) if (!readdirSync('dist/assets/' + d).length) rmSync('dist/assets/' + d, { recursive: true });

const { metafile: mo } = await build({ bundle: true, format: 'esm', minify: !dev, target: 'es2022', legalComments: 'none', logLevel: 'warning', metafile: true, entryPoints: ['src/core/ouvrier.js'], outdir: 'dist/js', entryNames: '[name]-[hash]' }), OUVRIER = Object.keys(mo.outputs)[0].slice(5);
const commun = { bundle: true, format: 'esm', minify: !dev, sourcemap: dev, target: 'es2022', legalComments: 'none', logLevel: 'info', define: { __PAQUETS__: JSON.stringify(paquets), __OUVRIER__: JSON.stringify(OUVRIER), __VERSION__: JSON.stringify(JSON.parse(readFileSync('package.json', 'utf8')).version) } };
const { metafile } = await build({ ...commun, metafile: true, entryPoints: { main: process.env.ENTREE ?? 'src/main.js' }, outdir: 'dist', splitting: true, chunkNames: 'js/[name]-[hash]', inject: ['src/core/lire.js'] }); // inject : « fetch » passe d'abord par les paquets ; les sites et le film de fin sont des morceaux à part, demandés par import()
await build({ ...commun, entryPoints: ['src/avant.js'], outfile: 'dist/avant.js', define: { __JEU__: JSON.stringify(Object.fromEntries(['jeu', 'objets', 'institut', 'ville', 'desert'].map(n => [n, paquets[n].url]))) } });
const fixes = new Set(); (function suit(f) { for (const i of metafile.outputs[f].imports) if (i.kind === 'import-statement' && !fixes.has(i.path)) { fixes.add(i.path); suit(i.path); } })('dist/main.js'); const avance = [...fixes].map(f => `<link rel="modulepreload" href="${f.slice(5)}">\n`).join(''); // morceaux communs demandés tout de suite, sans attendre d'avoir lu main.js
// Feuille de style de la page couchée (téléphone tenu debout, src/core/ecran.js) : largeur et hauteur échangées, bords de l'écran tournés avec elle.
const coucher = t => { const X = { vw: 'vh', vh: 'vw', width: 'height', height: 'width', left: 'top', right: 'bottom', top: 'right', bottom: 'left' }; return t.replace(/([\d.])(vw|vh)\b/g, (_, n, u) => n + X[u]).replace(/safe-area-inset-(left|right|top|bottom)/g, (_, c) => 'safe-area-inset-' + X[c]).replace(/@media[^{]+/g, q => q.replace(/(min|max)-(width|height)/g, (_, m, d) => m + '-' + X[d]).replace(/(min|max)-aspect-ratio: *(\d+) *\/ *(\d+)/g, (_, m, a, b) => `${m === 'min' ? 'max' : 'min'}-aspect-ratio: ${b} / ${a}`)); };
writeFileSync('dist/style-couche.css', coucher(readFileSync('dist/style.css', 'utf8')));
const page = readFileSync('dist/index.html', 'utf8'), apres = page.replace('<script type="module" src="main.js"></script>', '<script type="module" src="avant.js"></script>\n' + avance + '<script type="module" src="main.js"></script>'); if (apres === page) throw new Error('index.html : balise main.js introuvable'); writeFileSync('dist/index.html', apres);
