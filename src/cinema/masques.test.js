// Les masques de la fin, tels que le paquet les rend au jeu : aucune position fausse (0.7.0 les avait tous perdus).
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs'; import { inflateSync } from 'node:zlib';
import { deranger } from '../core/rangement.js'; import { lire } from './masques.js';
const D = new URL('../../art/petit/masques/', import.meta.url), noms = readdirSync(D).filter(f => f.endsWith('.serre')).map(f => f.slice(0, -6));
test('masques rangés : lus par le film, sans trou', async () => {
  assert.ok(noms.length >= 11); const vrai = globalThis.fetch; globalThis.ProgressEvent ??= class {}; globalThis.fetch = async r => { const n = String(r.url ?? r).split('/').pop().replace('.bin', ''), t = inflateSync(readFileSync(new URL(n + '.serre', D))); return new Response(deranger(t.buffer.slice(t.byteOffset, t.byteOffset + t.length))); };
  const base = globalThis.Request; globalThis.Request = class { constructor(u) { this.url = u; } };
  try { for (const n of noms) { const g = await lire(n, undefined, 0), p = g.attributes.position.array; g.computeBoundingBox(); const b = g.boundingBox; assert.ok(p.length > 300 && p.every(Number.isFinite), n + ' : positions fausses'); assert.ok(b.max.y - b.min.y < 2.2 && b.max.y - b.min.y > .02, n + ' : taille ' + (b.max.y - b.min.y)); } } finally { globalThis.fetch = vrai; globalThis.Request = base; }
});
