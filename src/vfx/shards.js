import * as THREE from 'three';
import { Ring } from './ring.js';
import { NOISE, SOFT, RESTTIME } from './glsl.js';
import { FANTOME, VIOLET, REMANENCE } from '../world/couleurs.js';

// Éclats de corps. genre 0 : fantôme (verre bleu glace : éclate, gèle en l'air, remonte le temps, s'efface).
// genre 1 : cible (obsidienne fissurée d'orange : se fige, implose vers un point, puis souffle).
// ECHO : une silhouette d'éclats se condense, glisse et se défait, comme une chronophotographie. BLEU (trace), CHAUD (cible), VIOLET (trace défaillante).
// ECHO.VERT : image rémanente du lieu. Deux fois plus lente, et coupée en tranches horizontales qui sautent de côté : on la reconnaît sans la couleur.
// genre VERRE_VIOLET : le même verre que le genre 0, pour une trace défaillante.
export const GHOST_LIFE = 1.75, TARGET_LIFE = 3.4, IMPLODE = .17, ECHO_LIFE = 1.05, REMANENCE_LIFE = 2.1, ECHO = { BLEU: 2, CHAUD: 3, VERT: 4, VIOLET: 5 }, VERRE_VIOLET = .3;
const glsl = c => `vec3(${new THREE.Color(c).toArray().map(v => v.toFixed(3))})`; // linéaire
const VERT = /* glsl */`
attribute vec4 s0,s1,s2,s3;attribute vec3 bary;uniform float uTime;
varying vec3 vP;varying vec3 vB;varying float vZ;varying vec4 vS;${NOISE}${RESTTIME}
void main(){
  float t=uTime-s0.w,seed=s2.w;bool tg=s1.w>.5,ec=s1.w>1.5,rem=s1.w>3.5&&s1.w<4.5;float life=rem?${REMANENCE_LIFE.toFixed(2)}:ec?${ECHO_LIFE.toFixed(2)}:tg?${TARGET_LIFE.toFixed(2)}:${GHOST_LIFE.toFixed(2)};
  if(t<0.||t>=life||s3.w<=0.){gl_Position=vec4(2.,2.,2.,0.);return;}
  vec3 h=h13(seed*913.),o=s0.xyz,n=s2.xyz,ce=s1.xyz,p;float sp=0.,vis=1.,heat=0.;vec3 out_=normalize(o-ce+n*.25+vec3(1e-3));
  if(ec){
    if(rem)t*=${(ECHO_LIFE / REMANENCE_LIFE).toFixed(3)};
    float k=1.-exp(-t*11.),e=smoothstep(.55,1.05,t+.18*h.z);p=mix(ce,o,.25+.75*k)+s3.xyz*(1.-exp(-3.2*t))/3.2+(h-.5)*(1.-k)*.7+(h-.5)*e*.8+vec3(0,e*e*.9,0);sp=(1.-k)*5.+e*4.;vis=smoothstep(0.,.05,t)*(1.-smoothstep(.62,1.05,t+(h.x-.5)*.25));heat=exp(-t*3.);
    if(rem){float y=(o.y-ce.y+1.)*6.5,b=floor(y),k5=floor(uTime*5.);vis*=step(fract(y),.68);p.x+=(h11(b+k5*7.)-.5)*.5*step(.86,h11(b*3.1+k5));}
  }else if(!tg){
    vec3 v=s3.xyz*(.5+h.x*1.1)+out_*(1.2+5.5*h.y*h.y)+(h-.5)*1.6+vec3(0,1.1*h.z,0);
    float far=(1.-exp(-min(t,.34)*7.))/7.*2.2;
    float hov=max(min(t,.8)-.2,0.);
    float back=clamp((t-.78-.22*h.z)/(.62),0.,1.);back=back*back*(3.-2.*back);
    float d=far*(1.-back);p=o+v*d+vec3(0,-.55*min(t,.34)*min(t,.34)*(1.-back),0)+(h-.5)*hov*.07*(1.-back)+vec3(0,back*.12,0);
    sp=(9.+16.*h.x)*d+hov*.5*(1.-back);vis=smoothstep(0.,.02,t)*(1.-smoothstep(.72,1.,(t-1.05)/.7+ (h.x-.5)*.5));
    heat=back*(1.-back)*4.+exp(-t*16.)*1.5;
  }else{
    float I=${IMPLODE.toFixed(2)};
    if(t<I){float k=clamp((t-.035)/(I-.035),0.,1.);k=k*k*k;vec3 r=o-ce;float an=k*(2.5+2.*h.x);r.xz=mat2(cos(an),sin(an),-sin(an),cos(an))*r.xz;p=ce+r*(1.-.965*k)+n*.05*min(t/.035,1.);sp=k*9.;heat=.5+k*3.;}
    else{float q=t-I;vec3 dir=normalize(h-.5+out_*.35+vec3(0,.12,0));float v0=4.+20.*h.y*h.y;float dr=(1.-exp(-3.4*q))/3.4;p=ce+dir*v0*dr*(.6+h.z*.8)+vec3(0,-.42*q*q*(.4+h.x),0);sp=9.+q*(7.+9.*h.z)*exp(-q*.7);heat=3.4*exp(-q*(1.7+4.5*h.x*h.x));
      float a=clamp((q-1.05-.55*h.z)/1.45,0.,1.);a=a*a*a;vec3 N0=vec3(0,33.,0),dN=N0-p;float an=a*(1.-a)*5.*(h.y-.5);dN.xz=mat2(cos(an),sin(an),-sin(an),cos(an))*dN.xz;p+=dN*a+vec3(0,sin(a*3.14)*4.*h.x,0);heat+=smoothstep(0.,.25,a)*2.2;vis=1.-smoothstep(.62,1.,a);if(q>2.95)vis=0.;} // puis le Noyau rappelle les éclats : la cible rentre dans la boucle
  }
  vec3 ref=abs(n.y)>.9?vec3(1,0,0):vec3(0,1,0),tx=normalize(cross(ref,n)),ty=cross(n,tx);
  mat3 B=rotAxis(n,h.x*6.28)*mat3(tx,ty,n);B=rotAxis(normalize(h-.5+vec3(.01)),sp)*B;
  vec3 lp=position;float el=h11(seed*577.);lp.xy*=vec2(.35+h.x*.75,.55+el*el*1.9);lp.x+=lp.y*(h.y-.5)*.9;lp.z*=.12;
  p+=B*(lp*s3.w*vis);vP=p;vB=bary;vS=vec4(s1.w,heat,seed,vis);vec4 mv=viewMatrix*vec4(p,1.);vZ=-mv.z;gl_Position=projectionMatrix*mv;
}`;
// s3.xyz sert d'élan (direction du coup) ; s3.w = taille.
const FRAG = /* glsl */`
uniform vec3 uSunCol,uAmb,uSunDir;uniform float uEmis;varying vec3 vP;varying vec3 vB;varying float vZ;varying vec4 vS;
${NOISE}${SOFT}
vec3 envl(vec3 d,vec3 s){float y=d.y*.5+.5;vec3 c=mix(uAmb*.35,uAmb*2.2,smoothstep(.3,.75,y));float k=max(dot(d,uSunDir),0.);return c+s*(pow(k,90.)*5.+pow(k,8.)*.35);}
void main(){
  float dv=softDepth(vZ,.03);if(dv<=0.)discard;
  vec3 N=normalize(cross(dFdx(vP),dFdy(vP))),V=normalize(cameraPosition-vP);if(dot(N,V)<0.)N=-N;
  float nv=max(dot(N,V),0.),F=.05+.95*pow(1.-nv,4.);vec3 R=reflect(-V,N);
  float e=min(min(vB.x,vB.y),vB.z),w=fwidth(e)*1.3+.012,edge=1.-smoothstep(w*.4,w*2.4,e);
  vec3 col;float a;vec3 sunc=uSunCol;
  if(vS.x>1.5){float g=.12+edge*(.62+vS.y*1.5)+F*.25;
    if(vS.x>3.5&&vS.x<4.5){float jour=smoothstep(.05,.35,dot(uAmb,vec3(.33)));col=mix(${glsl(REMANENCE)},vec3(.01,.46,.12),jour)*g*mix(1.5,1.25,jour)*uEmis+uAmb*F*.12;a=mix(.24+edge*.32,.62+edge*.3,jour);} // sur la neige et le sable, l'éclat couvre le fond au lieu de s'y ajouter
    else{vec3 cc=vS.x>4.5?${glsl(VIOLET)}:vS.x>2.5?vec3(1.,.17,.02):${glsl(FANTOME)};col=cc*g*uEmis+uAmb*F*.3;a=.16+edge*.3;}}
  else if(vS.x<.5){
    vec3 ice=vS.x>.2?${glsl(VIOLET)}:${glsl(FANTOME)};
    vec3 thru=envl(normalize(-V+N*.45),sunc)*ice;
    col=envl(R,sunc)*F*vec3(.85,.97,1.)*1.6+thru*.55+ice*(.10+.9*edge+vS.y*(.35+1.4*edge))*uEmis*.55;
    a=clamp(.34+F*.5+edge*.3,0.,.92);
  }else{
    float h=vS.y;vec3 hot=vec3(1.,.20,.02);float nz=vn(vP.xy*31.+vP.z*23.+vS.z*50.);edge=edge*smoothstep(.12,.7,nz+h*.16)+exp(-e*7.)*.10*min(h,1.);
    col=vec3(.012,.011,.012)*uAmb*3.+envl(R,sunc)*F*.8+max(dot(N,uSunDir),0.)*sunc*.012;
    col+=(hot*(edge*1.9+.05*h)*h+vec3(1.,.42,.12)*(edge+.10)*max(h-1.7,0.)*.75)*uEmis;a=.97;
  }
  col=mix(col,uFogColor,fogAmt(vZ)*.9);a*=dv;gl_FragColor=vec4(col*a,a);
}`;
function shardGeometry() {
  // Lame triangulaire irrégulière : deux faces et trois tranches biseautées, sommets non partagés.
  const A = [[-.62, -.5, 1], [.78, -.34, 1], [-.05, .86, 1]], B = A.map(([x, y]) => [x * 1.16, y * 1.16, -1]), t = [];
  t.push(A[0], A[1], A[2], B[0], B[2], B[1]);
  for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; t.push(A[i], B[i], B[j], A[i], B[j], A[j]); }
  const g = new THREE.BufferGeometry(), b = [];
  t.forEach((_, i) => b.push(+(i % 3 === 0), +(i % 3 === 1), i < 6 || (i - 6) % 6 < 3 ? +(i % 3 === 2) : +(i % 3 === 2)));
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(t.flat()), 3)); g.setAttribute('bary', new THREE.BufferAttribute(new Float32Array(b), 3));
  return g;
}

/** Tirage uniforme de points sur la surface déformée d'un personnage. Les aires sont mises en cache par géométrie. */
const areas = new WeakMap(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), s = new THREE.Vector3();
function areaTable(g) {
  let T = areas.get(g); if (T) return T;
  const p = g.attributes.position, ix = g.index, m = (ix ? ix.count : p.count) / 3 | 0, cum = new Float32Array(m); let s = 0;
  for (let i = 0; i < m; i++) {
    const I = ix ? ix.getX(i * 3) : i * 3, J = ix ? ix.getX(i * 3 + 1) : i * 3 + 1, K = ix ? ix.getX(i * 3 + 2) : i * 3 + 2;
    a.fromBufferAttribute(p, I); b.fromBufferAttribute(p, J).sub(a); c.fromBufferAttribute(p, K).sub(a); s += b.cross(c).length(); cum[i] = s;
  }
  T = { cum, total: s }; areas.set(g, T); return T;
}
const meshes = [], weights = [];
/** Appelle put(point, normale) count fois. Renvoie false si aucun maillage exploitable (l'appelant se replie sur une capsule). */
export function sampleBody(root, count, put) {
  if (!root?.traverse) return false;
  meshes.length = weights.length = 0; let sum = 0;
  root.updateWorldMatrix(true, true);
  root.traverse(o => { if (!o.isMesh || !o.visible || !o.geometry?.attributes?.position || o.isInstancedMesh || o.userData.noShatter || o.material?.transparent && o.material.opacity < .05) return; const T = areaTable(o.geometry), k = o.matrixWorld.getMaxScaleOnAxis(); sum += T.total * k * k; meshes.push(o); weights.push(sum); });
  if (!meshes.length || !(sum > 0)) return false;
  for (let k = 0; k < count; k += 2) { // deux éclats par triangle : la déformation du squelette est le poste coûteux
    const r = Math.random() * sum; let mi = 0; while (weights[mi] < r) mi++;
    const o = meshes[mi], g = o.geometry, T = areaTable(g), ix = g.index, target = Math.random() * T.total; let lo = 0, hi = T.cum.length - 1;
    while (lo < hi) { const mid = lo + hi >> 1; if (T.cum[mid] < target) lo = mid + 1; else hi = mid; }
    const I = ix ? ix.getX(lo * 3) : lo * 3, J = ix ? ix.getX(lo * 3 + 1) : lo * 3 + 1, K = ix ? ix.getX(lo * 3 + 2) : lo * 3 + 2;
    o.getVertexPosition(I, a).applyMatrix4(o.matrixWorld); o.getVertexPosition(J, b).applyMatrix4(o.matrixWorld); o.getVertexPosition(K, c).applyMatrix4(o.matrixWorld); // déformation du squelette comprise
    b.sub(a); c.sub(a); n.crossVectors(b, c); if (n.lengthSq() < 1e-14) n.set(0, 1, 0); else n.normalize();
    for (let j = 0; j < 2; j++) { let u = Math.random(), v = Math.random(); if (u + v > 1) { u = 1 - u; v = 1 - v; } s.copy(a).addScaledVector(b, u).addScaledVector(c, v); put(s, n); }
  }
  return true;
}

export function createShards(U, cap) {
  const ring = new Ring(shardGeometry(), { s0: 4, s1: 4, s2: 4, s3: 4 }, cap);
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U, transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  const mesh = new THREE.Mesh(ring.geometry, mat); mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.matrixAutoUpdate = false; mesh.visible = false;
  const pt = new THREE.Vector3(), nn = new THREE.Vector3();
  const pose = new Float32Array(420 * 6); let poseN = 0; const garde = (p, m) => { if (poseN < 420) { const o = poseN++ * 6; pose[o] = p.x; pose[o + 1] = p.y; pose[o + 2] = p.z; pose[o + 3] = m.x; pose[o + 4] = m.y; pose[o + 5] = m.z; } };
  return { ring, mesh, mat,
    /** Relève la silhouette d'un corps (monde), réutilisée par echo(). Renvoie false s'il n'y a rien à relever. */
    releve(root, count = 420) { poseN = 0; return sampleBody(root, count, garde) && poseN > 0; },
    /** Pose un écho de la silhouette relevée : tournée de yaw autour de (ox,oy,oz) puis portée en (x,y,z). vx.. : glissement ; genre : ECHO. */
    echo(ox, oy, oz, x, y, z, yaw, vx, vy, vz, wait = 0, genre = ECHO.BLEU, size = .05) {
      const vie = genre === ECHO.VERT ? REMANENCE_LIFE : ECHO_LIFE, t = U.uTime.value + wait, c = Math.cos(yaw), s = Math.sin(yaw), d = ring.data;
      for (let i = 0; i < poseN; i++) { const k = i * 6, dx = pose[k] - ox, dz = pose[k + 2] - oz, nx = pose[k + 3], nz = pose[k + 5]; let o = ring.next(t + vie);
        d[o++] = x + dx * c + dz * s; d[o++] = y + pose[k + 1] - oy; d[o++] = z - dx * s + dz * c; d[o++] = t; d[o++] = x; d[o++] = y + 1; d[o++] = z; d[o++] = genre; d[o++] = nx * c + nz * s; d[o++] = pose[k + 4]; d[o++] = -nx * s + nz * c; d[o++] = (i * .61803 + .37) % 1; d[o++] = vx; d[o++] = vy; d[o++] = vz; d[o] = size * (.6 + (i * .37 % 1) * .9); }
    },
    /** Remplit count éclats depuis l'acteur (ou une capsule). center : point de convergence ; push : élan. */
    burst(actor, kind, count, center, push, size) {
      const t = U.uTime.value, end = t + (kind > .5 ? TARGET_LIFE : GHOST_LIFE);
      const put = (p, m) => {
        const d = ring.data; let o = ring.next(end);
        d[o++] = p.x; d[o++] = p.y; d[o++] = p.z; d[o++] = t; d[o++] = center.x; d[o++] = center.y; d[o++] = center.z; d[o++] = kind;
        d[o++] = m.x; d[o++] = m.y; d[o++] = m.z; d[o++] = Math.random(); d[o++] = push.x; d[o++] = push.y; d[o++] = push.z; d[o] = size * (.45 + Math.random() ** 2 * 1.5);
      };
      if (!sampleBody(actor?.object3D, count, put)) for (let i = 0; i < count; i++) {
        const y = Math.random() * 1.78, A = Math.random() * 6.283, r = y < .9 ? .17 : y < 1.5 ? .25 : .13, cap = Math.min(1, Math.sqrt(Math.max(0, 1.78 - y) / .18) + .1);
        nn.set(Math.cos(A), 0, Math.sin(A)); pt.set(center.x + nn.x * r * cap, center.y - .95 + y, center.z + nn.z * r * cap); put(pt, nn);
      }
    } };
}
