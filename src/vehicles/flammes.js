// Flammes d'engin en feu : panneaux face à la caméra, langues de feu calculées dans le nuanceur, un seul appel pour toutes.
import * as THREE from 'three';
import { U } from '../world/shared.js';
export function createFlammes(ctx, N = 90) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 2, 0, -1, 2, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const P = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage), K = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', P); g.setAttribute('aK', K); g.instanceCount = N;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uNoise: U.uNoise, uT: { value: 0 } },
    vertexShader: 'attribute vec4 aP, aK; varying vec2 vU; varying vec2 vK; void main(){ vU = position.xy; float a = aK.x / max(aK.y, .01); vK = vec2(a, aK.z); if (a >= 1. || aK.y <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; } vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); float s = aP.w * (.5 + .7 * sqrt(a)); vec3 p = aP.xyz + r * position.x * s * .62 + vec3(0., (position.y - .25) * s, 0.); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }',
    fragmentShader: 'varying vec2 vU, vK; uniform sampler2D uNoise; uniform float uT; void main(){ vec2 u = vec2(vU.x, vU.y * .5); float n = texture2D(uNoise, vec2(u.x * .23 + vK.y, u.y * .30 - uT * .62 + vK.y * 3.)).r, n2 = texture2D(uNoise, vec2(u.x * .6 + vK.y * 2., u.y * .7 - uT * 1.35)).r; u.x += (n - .5) * 1.1 * u.y; float w = (1. - u.y) * (.30 + .5 * smoothstep(0., .22, u.y)), f = 1. - abs(u.x) / max(w, .001); f = f * .9 + (n * .75 + n2 * .55 - .72) * (.6 + u.y); f *= smoothstep(0., .1, u.y); float al = smoothstep(.02, .5, f) * smoothstep(1., .55, vK.x) * smoothstep(0., .12, vK.x); if (al < .01) discard; vec3 c = mix(vec3(.9, .10, .01), vec3(1.6, .52, .07), smoothstep(.1, .55, f)); c = mix(c, vec3(2.4, 1.5, .55), smoothstep(.5, 1.05, f) * (1. - u.y * .7)); gl_FragColor = vec4(c * al * 2.1, al * .55); }' }));
  m.name = 'flammes'; m.frustumCulled = false; m.renderOrder = 8; m.visible = false; ctx.scene.add(m); let i = 0, reste = 0;
  return {
    pose(p, taille, vie) { P.setXYZW(i, p.x, p.y, p.z, taille); K.setXYZW(i, 0, vie, Math.random(), 0); i = (i + 1) % N; reste = Math.max(reste, vie); m.visible = true; },
    update(dt) { if (!m.visible) return; reste -= dt; m.material.uniforms.uT.value += dt; const k = K.array, p = P.array; for (let j = 0; j < N; j++) { k[j * 4] += dt; p[j * 4 + 1] += dt * .75; } P.needsUpdate = K.needsUpdate = true; if (reste <= 0) m.visible = false; },
    vide() { K.array.fill(0); reste = 0; m.visible = false; },
  };
}
