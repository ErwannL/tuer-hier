// Ouvrier (Worker) : remet à plat les maillages rangés serré, demandés par src/core/ressources.js. Message : [numéro, octets zlib] ; réponse : [numéro, ArrayBuffer, ou null si ça n'a pas marché].
import { unzlibSync } from 'three/addons/libs/fflate.module.js';
import { deranger } from './rangement.js';
const gonfler = async b => { if (typeof DecompressionStream === 'undefined') return unzlibSync(b).slice().buffer; return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(); };
self.onmessage = async ({ data: [n, b] }) => { let r = null; try { r = deranger(await gonfler(b)); } catch { /* la page le fera elle-même */ } self.postMessage([n, r], r ? [r] : []); };
