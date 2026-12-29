import * as THREE from 'three';
import { Ring } from './ring.js';
import { NOISE, BALLISTIC, RESTTIME } from './glsl.js';

/** Petits solides opaques éclairés par la scène (débris, douilles) : trajectoire, rebonds et arrêt calculés dans le shader. */
export function createSolids(U, geometry, material, cap, { lie = false } = {}) {
  const ring = new Ring(geometry, { a0: 4, a1: 4, a2: 4, a3: 3 }, cap);
  material.onBeforeCompile = s => {
    s.uniforms.uTime = U.uTime; s.uniforms.uLev = U.uLev;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 a0,a1,a2;attribute vec3 a3;uniform float uTime,uLev;varying vec3 vTint,vLoc;${NOISE}${BALLISTIC}${RESTTIME}
mat3 gR;vec3 gP;float gS;
void solve(){float t=uTime-a0.w;vTint=a3;if(t<0.||t>=a1.w||a1.w<=0.){gR=mat3(1.);gP=vec3(0,-999,0);gS=0.;return;}
 if(a1.w>1e3){ // débris du Noyau : tremble, monte, reste suspendu, retombe d'un coup. a1 = hauteur, période, phase
  vec3 h=h13(a2.y);float c=fract(uTime/a1.y+a1.z),up=smoothstep(.06,.60,c),fa=clamp((c-.86)/.09,0.,1.),y=(up+.05*sin(c*40.)*up)*(1.-fa*fa)*a1.x*uLev,tr=smoothstep(0.,.05,c)*(1.-up);
  gP=a0.xyz+vec3(sin(uTime*61.+h.x*9.)*.012*tr,y+a2.x*.4,cos(uTime*53.+h.y*9.)*.012*tr);gR=rotAxis(normalize(h-.5+vec3(.001)),a2.z*up*(1.-fa)*min(uLev,1.))*rotAxis(vec3(0,1,0),h.x*6.283);gS=a2.x;return;}
 vec3 v;ballistic(a0.xyz,a1.xyz,9.81,0.,a2.w,.36,t,gP,v);float tr=a2.w<-9e4?1e3:restTime(a0.y-a2.w,a1.y,9.81,.36);
 vec3 h=h13(a2.y);vec3 ax=normalize(h-.5+vec3(.001));float an=a2.z*max(tr-t,0.);if(a2.w<-9e4)an=a2.z*t;
 gR=rotAxis(ax,an)*rotAxis(vec3(0,1,0),h.x*6.283);${lie ? 'gR=gR*rotAxis(vec3(0,0,1),1.5708);' : ''}
 gS=a2.x*smoothstep(0.,1.4,a1.w-t)*(a2.x>.045?smoothstep(.02,.16,t):1.);}`)
      .replace('#include <beginnormal_vertex>', 'solve();vec3 objectNormal=gR*normal;')
      .replace('#include <begin_vertex>', lie ? 'vec3 transformed=gR*(position*gS)+gP;vLoc=vec3(0);' : 'vec3 fo=h13(a2.y+7.);vec3 transformed=gR*(position*gS*(a2.y>600.?vec3(.34,.26,2.6+fo.z*2.4):mix(vec3(.72,.55,.72),vec3(1.35,1.05,1.3),fo)))+gP;vLoc=position*2.3+fo*31.;' /* graine au-delà de 600 : écharde de bois */);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vTint,vLoc;${NOISE}`).replace('#include <color_fragment>', 'diffuseColor.rgb*=vTint*(.62+.76*vn(vLoc.xy+vLoc.z*1.7));');
  };
  material.customProgramCacheKey = () => 'vfx-solide' + lie;
  const mesh = new THREE.Mesh(ring.geometry, material); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.visible = false; mesh.receiveShadow = true;
  return { ring, mesh, /** Caillou soulevé en boucle par le Noyau. */
    leve(x, y, z, haut, periode, phase, size, spin, r, g, b, seed) { const d = ring.data; let o = ring.next(1e9); d[o++] = x; d[o++] = y; d[o++] = z; d[o++] = -1; d[o++] = haut; d[o++] = periode; d[o++] = phase; d[o++] = 1e9; d[o++] = size; d[o++] = seed; d[o++] = spin; d[o++] = y; d[o++] = r; d[o++] = g; d[o] = b; },
    emit(x, y, z, vx, vy, vz, life, size, spin, floor, r, g, b, echarde) {
    const d = ring.data; let o = ring.next(U.uTime.value + life);
    d[o++] = x; d[o++] = y; d[o++] = z; d[o++] = U.uTime.value; d[o++] = vx; d[o++] = vy; d[o++] = vz; d[o++] = life; d[o++] = size; d[o++] = Math.random() * 500 + (echarde ? 620 : 0); d[o++] = spin; d[o++] = floor; d[o++] = r; d[o++] = g; d[o] = b;
  } };
}
/** Éclat de béton : une pierre taillée par des cassures planes, jamais une boule. fin : 80 faces au lieu de 20. */
export function rubbleGeometry(fin = false) {
  const g = new THREE.IcosahedronGeometry(1, fin ? 1 : 0), p = g.attributes.position, COUPES = [[.9, .3, .2, .52], [-.5, .8, .3, .46], [-.7, -.5, .5, .60], [.2, -.9, -.3, .42], [.4, .3, -.85, .55], [-.3, .1, .95, .62], [.6, -.5, .6, .66]];
  if (fin) for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); for (const [a, b, c, d] of COUPES) { const l = Math.hypot(a, b, c), e = (x * a + y * b + z * c) / l - d; if (e > 0) { x -= e * a / l; y -= e * b / l; z -= e * c / l; } } p.setXYZ(i, x * 1.75, y * 1.15, z * 1.35); }
  else
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .72 + .4 * Math.abs(Math.sin(x * 12.9 + y * 78.2 + z * 37.7) * 43.7 % 1); p.setXYZ(i, x * k * 1.15, y * k * .7, z * k); }
  g.computeVertexNormals(); return g;
}
export function casingGeometry() {
  const P = (x, y) => new THREE.Vector2(x, y); // rayon 1 = 4,5 mm, posée sur son flanc
  return new THREE.LatheGeometry([P(0, -4.6), P(1.12, -4.6), P(1.12, -4.2), P(.92, -4.05), P(.92, -3.8), P(1.08, -3.6), P(1.08, 2.6), P(.82, 3.3), P(.82, 4.6), P(.7, 4.6), P(.7, -3)], 9);
}

/** Impacts collés aux surfaces : un seul appel de dessin, éclairés et ombrés comme le décor. */
export function createDecals(U, tex, cap) {
  const ring = new Ring(new THREE.PlaneGeometry(1, 1), { a0: 4, a1: 4, a2: 4 }, cap); // position+taille, quaternion, tuile, naissance, durée, force
  const mat = new THREE.MeshStandardMaterial({ map: tex.decalsC, normalMap: tex.decalsN, normalScale: new THREE.Vector2(1.3, 1.3), roughness: .88, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  mat.onBeforeCompile = s => {
    s.uniforms.uTime = U.uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 a0,a1,a2;uniform float uTime;varying vec2 vD;vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvec2 dt=(vec2(mod(a2.x,4.),3.-floor(a2.x/4.+.001))+clamp(uv,.01,.99))/4.;vMapUv=dt;vNormalMapUv=dt;float dg=uTime-a2.y;vD=vec2(a2.w*smoothstep(0.,2.5,a2.z-dg)*step(0.,dg),a2.x);')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=qr(a1,vec3(0,0,1));')
      .replace('#include <begin_vertex>', 'vec3 transformed=vD.x>0.?a0.xyz+qr(a1,position*a0.w):vec3(0,-999,0);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vD;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a*=vD.x;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(vD.y>2.5&&vD.y<4.5)roughnessFactor=.42;if(vD.y>11.5&&vD.y<12.5)roughnessFactor=.25;if(vD.y>14.5)roughnessFactor=.12;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif(vD.y>2.5&&vD.y<4.5)metalnessFactor=.8;');
  };
  mat.customProgramCacheKey = () => 'vfx-decalque';
  const mesh = new THREE.Mesh(ring.geometry, mat); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.receiveShadow = true; mesh.renderOrder = 1; mesh.visible = false;
  const n = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1), r = new THREE.Quaternion(), f = new THREE.Quaternion();
  return { ring, mesh, put(p, normal, tile, size, life = 45, force = 1, angle = Math.random() * 6.283) {
    n.copy(normal).normalize(); f.setFromUnitVectors(z, n).multiply(r.setFromAxisAngle(z, angle));
    const d = ring.data, t = U.uTime.value; let o = ring.next(t + life);
    d[o++] = p.x + n.x * .004; d[o++] = p.y + n.y * .004; d[o++] = p.z + n.z * .004; d[o++] = size; d[o++] = f.x; d[o++] = f.y; d[o++] = f.z; d[o++] = f.w; d[o++] = tile; d[o++] = t; d[o++] = life; d[o] = force;
  } };
}
