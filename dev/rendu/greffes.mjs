// Contrôle sans navigateur, une seconde : chaque matière du niveau et de la ville trouve-t-elle encore ses points d'accroche dans les autres ? node dev/rendu/greffes.mjs
import * as THREE from 'three'; import { createMaterials } from '../../src/level/materials.js';
let mal = 0, qui = ''; console.warn = (...a) => { mal++; console.log(qui, a.join(' ')); };
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: (o, k) => o[k] ?? (() => ({ data: new Uint8ClampedArray(4), addColorStop() {}, width: 1 })), set: (o, k, v) => { o[k] = v; return true; } }), style: {} }) };
const t = () => new THREE.DataTexture(new Uint8Array(4), 1, 1), tx = { pbr: () => ({ map: t(), normalMap: t(), ormMap: t() }), load: t, get: t };
for (const quality of ['low', 'high']) { const { M } = createMaterials({ settings: { quality }, textures: tx, era: 'nuit', env: {} }); let n = 0;
  for (const k of Object.getOwnPropertyNames(M)) { qui = quality + ' ' + k; const m = M[k]; if (!m?.isMaterial || !m.onBeforeCompile) continue; const L = THREE.ShaderLib.physical, s = { uniforms: {}, vertexShader: L.vertexShader, fragmentShader: L.fragmentShader }; m.onBeforeCompile(s); m.customProgramCacheKey(); n++; const f = s.fragmentShader; if (/\bRUE\b/.test(f) && !/#define RUE/.test(f)) { mal++; console.log(qui, 'RUE sans valeur'); } }
  console.log(quality, n, 'matières,', mal, 'greffes perdues'); }
process.exitCode = mal ? 1 : 0;
