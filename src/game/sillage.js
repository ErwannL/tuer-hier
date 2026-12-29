// Sillage des balles du joueur : le trait fin laissé par le tir, dans la couleur et le dessin choisis sur l'écran Agent. Un seul appel de dessin, et aucun tant que le choix est « Origine ».
import * as THREE from 'three';
/** c : couleur claire (blanc à 1) ; m : 0 plein, 1 pointillé, 2 double, 3 poudre ; a : ce que le trait cache derrière lui (0 lumière pure, 1 encre) ; d : durée en secondes ; w : demi-largeur en mètres. */
const DESSINS = {
  craie: { c: [1.5, 1.46, 1.36], m: 0, a: .35, d: .34, w: .013 }, laiton: { c: [2.1, 1.35, .32], m: 0, a: 0, d: .36, w: .013 }, encre: { c: [.012, .012, .016], m: 0, a: 1, d: .5, w: .02 },
  morse: { c: [1.9, 1.84, 1.7], m: 1, a: 0, d: .4, w: .015 }, poudre: { c: [1.9, 1.35, 1.42], m: 3, a: 0, d: .6, w: .05 }, jumelles: { c: [1.9, 1.5, .7], m: 2, a: 0, d: .4, w: .034 },
};
const N = 24;
export function createSillage(ctx) {
  const G = new THREE.InstancedBufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); G.setIndex([0, 1, 2, 0, 2, 3]);
  const at = (n, k) => { const x = new THREE.InstancedBufferAttribute(new Float32Array(N * k), k); x.setUsage(THREE.DynamicDrawUsage); G.setAttribute(n, x); return x; }, A = at('aA', 3), B = at('aB', 3), T = at('aT', 1); T.array.fill(-9);
  const U = { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uM: { value: 0 }, uA: { value: 0 }, uD: { value: .3 }, uW: { value: .013 } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec3 aA, aB; attribute float aT; uniform float uT, uD, uW; varying vec2 vP; varying float vK, vL;
void main() { vK = (uT - aT) / uD; vec3 d = aB - aA; vL = length(d); vec3 p = aA + d * position.x; vec4 v = viewMatrix * vec4(p, 1.); vec3 e = normalize((viewMatrix * vec4(d, 0.)).xyz + vec3(1e-5)), n = normalize(cross(e, normalize(v.xyz + vec3(0., 0., -1e-4))));
 float w = max(uW, -v.z * .0011); v.xyz += n * w * position.y; vP = vec2(position.x * vL, position.y); gl_Position = projectionMatrix * v; if (vK < 0. || vK > 1.) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: `uniform vec3 uC; uniform float uM, uA; varying vec2 vP; varying float vK, vL;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
void main() { float y = abs(vP.y), k = exp(-y * y * 5.), x = vP.x; if (uM > 2.5) k = step(.86 + .1 * vK, h(floor(vec2(x * 16., vP.y * 4. + 4.)))) * (1. - y); else if (uM > 1.5) k = exp(-pow((y - .72) * 7., 2.)); else if (uM > .5) k *= step(.5, fract(x * .55)) + step(.86, fract(x * .55 + .3)) * .8;
 k *= smoothstep(.4, 3., x) * (1. - vK) * (1. - vK); gl_FragColor = vec4(uC * k, k * uA); }` });
  const mesh = new THREE.Mesh(G, mat); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 6; mesh.name = 'sillage'; G.instanceCount = N; ctx.scene?.add(mesh);
  let i = 0, fin = -9, vu = 0, choix = 'origine', pose = null;
  function mets(a, b) { const t = ctx.clock.t; A.setXYZ(i, a.x, a.y, a.z); B.setXYZ(i, b.x, b.y, b.z); T.setX(i, t); A.needsUpdate = B.needsUpdate = T.needsUpdate = true; i = (i + 1) % N; fin = t + U.uD.value; vu = t; mesh.visible = true; }
  /** Le tir du joueur passe par ctx.vfx.tracer (viewmodel.js) : on prend sa place pour ses armes à balles, tout le reste ne change pas. Le fusil à rail garde son trait. */
  function branche() { const X = ctx.vfx; if (!X?.tracer || X.tracer === pose) return; const avant = X.tracer; X.tracer = pose = (a, b, kind) => choix !== 'origine' && (kind === 'carabine' || kind === 'pistolet') ? mets(a, b) : avant(a, b, kind); }
  return { mesh, get choix() { return choix; },
    choisir(id) { const D = DESSINS[id]; choix = D ? id : 'origine'; if (!D) { mesh.visible = false; return; } U.uC.value.fromArray(D.c); U.uM.value = D.m; U.uA.value = D.a; U.uD.value = D.d; U.uW.value = D.w; branche(); },
    update() { if (!mesh.visible) return; const t = ctx.clock.t; U.uT.value = t; const neuve = t < vu; vu = t; /* chrono reparti : les traits de la course d'avant ne reviennent pas */ if (t > fin || neuve) { T.array.fill(-9); T.needsUpdate = true; mesh.visible = false; } } };
}
