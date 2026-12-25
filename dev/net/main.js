// Page d'essai du réseau, sans le jeu : ?reseau=local pour deux fenêtres, ou servie par server/server.mjs.
import { createNet } from '../../src/net/index.js'; import { makeRec, pathAt } from '../../src/net/testkit.js';
const force = new URLSearchParams(location.search).get('force') ?? undefined, net = createNet({}, { force }), $ = (t, p = document.body) => p.appendChild(document.createElement(t));
const name = $('input'), code = $('input'), bt = (t, f) => { const b = $('button'); b.textContent = t; b.onclick = f; }, out = $('pre'); name.value = 'Agent'; code.placeholder = 'CODE'; let msg = '', goal = 0;
const say = r => { msg = r.ok === false ? r.why : typeof r === 'string' ? r : ''; };
bt('Créer', async () => say(await net.create({ name: name.value }))); bt('Rejoindre', async () => say(await net.join({ code: code.value, name: name.value }))); bt('Lancer', () => say(net.startMatch({ rounds: 2 }))); bt('Partir', () => net.leave());
net.on('load', () => net.loaded()); net.on('go', () => { goal = 4.5 + Math.random(); }); net.on('error', e => { msg = e.why; });
setInterval(() => {
  const t = net.raceTime(), o = {}; if (net.me?.status === 'run') { net.sendState({ pos: pathAt(net.spawn, Math.max(0, t)), yaw: 0, pitch: 0, flags: 1 }); if (net.phase === 'run' && goal && t > goal) { goal = 0; net.sendRecording(makeRec(net.spawn, t, net.era)); } }
  out.textContent = [`${net.status} ${net.transport ?? ''} ${net.why} — salon ${net.code} — ${net.latency} ms ${msg}`, `${net.phase} manche ${net.round}/${net.rounds} ${net.spawn} t=${t.toFixed(2)} fantômes=${net.ghosts.length}`, ...net.players.map(p => `${p.host ? '*' : ' '} ${p.name} ${p.score} ${p.status} ${p.time ?? ''} ${net.remoteAt(p.id, o) ? o.z.toFixed(1) : ''}`)].join('\n');
}, 50);
window.net = net; window.ready = net.available();
