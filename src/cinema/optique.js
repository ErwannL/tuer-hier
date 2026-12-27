// Optique de la scène de fin : poussière éclairée (marche de rayons dans l'ombre des lampes), profondeur de champ au diaphragme, poussières hors foyer.
// Branchée dans src/vfx/post.js par `post.film` : passe après la scène et l'occlusion, avant le bloom et l'étalonnage.
import * as THREE from 'three';
const FS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const COMMUN = /* glsl */`
varying vec2 vUv;uniform sampler2D tDepth;uniform vec2 uClip;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float lz(float d){float z=d*2.-1.;return 2.*uClip.x*uClip.y/(uClip.y+uClip.x-z*(uClip.y-uClip.x));}`;
const BRUME = /* glsl */`${COMMUN}
uniform highp sampler3D tBruit;uniform mat4 uInvVP;uniform vec3 uCam,uVent;uniform float uDens,uNappe,uSeed,uT,uTrouble;uniform vec3 uAmb,uAmbH;
uniform vec4 uLampe;uniform vec3 uLampeC;uniform mat4 uSM[2];uniform vec4 uSP[2];uniform vec4 uSD[2];uniform vec3 uSC[2];uniform highp sampler2DShadow tS0,tS1;
float ombre(int i,vec3 p){vec4 c=uSM[i]*vec4(p,1.);if(c.w<=0.)return 1.;c.xyz/=c.w;if(any(lessThan(c.xy,vec2(0.)))||any(greaterThan(c.xy,vec2(1.))))return 1.;c.z=min(c.z,1.)-.0004;return i==0?texture(tS0,c.xyz):texture(tS1,c.xyz);}
float hg(float mu,float g){return (1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*.0796;}
float dens(vec3 p){vec3 q=p*.17-uVent*uT*.17;float a=texture(tBruit,q).r,b=texture(tBruit,p*.71-uVent*uT*.9+a*.3).g;float n=mix(1.,smoothstep(.30,.74,a*.68+b*.32)*2.1,uTrouble);return uDens*n*(.35+.65*exp(-max(p.y,0.)*.16))+uNappe*exp(-max(p.y,0.)*2.6)*(.4+1.2*b);}
void main(){
  float d=texture2D(tDepth,vUv).x;vec4 w=uInvVP*vec4(vUv*2.-1.,d*2.-1.,1.);vec3 r=w.xyz/w.w-uCam;float L=length(r);r/=L;float M=min(L,42.);
  float j=ign(gl_FragCoord.xy+uSeed*5.588),T=1.,pv=0.;vec3 c=vec3(0.);
  float ph0=hg(dot(r,uSD[0].xyz),.70)+.02,ph1=hg(dot(r,uSD[1].xyz),.70)+.02;
  // la lampe à flamme : solution analytique le long du rayon, sans grain, puis atténuée par la brume moyenne
  for(int i=0;i<PAS;i++){float t=(float(i)+j)/float(PAS);t=t*t*M;vec3 p=uCam+r*t;float dt=t-pv;pv=t;float rho=dens(p);vec3 e=mix(uAmbH,uAmb,smoothstep(-.1,5.,p.y));
    vec3 lv=uLampe.xyz-p;float l2=dot(lv,lv);e+=uLampeC*(.10/(l2+.05))*hg(dot(r,-lv/sqrt(l2+1e-4)),.35)*4.;
    for(int k=0;k<2;k++){if(uSD[k].w<=0.)continue;vec3 v=p-uSP[k].xyz;float s2=dot(v,v),s=sqrt(s2);float co=smoothstep(uSP[k].w,mix(uSP[k].w,1.,.35),dot(v/s,uSD[k].xyz));if(co>0.)e+=uSC[k]*co*ombre(k,p)*(k==0?ph0:ph1);}
    float a=exp(-rho*dt);c+=T*(1.-a)*e;T*=a;if(T<.01)break;}
  if(L>42.){float a=exp(-uDens*.35*(min(L,400.)-42.));c+=T*(1.-a)*mix(uAmbH,uAmb,smoothstep(-.02,.30,r.y));T*=a;}
  gl_FragColor=vec4(c,T);
}`;
const POSE = /* glsl */`${COMMUN}
uniform sampler2D tV;uniform vec2 uPxV;
void main(){vec2 g=(floor(vUv/uPxV-.5)+.5)*uPxV,f=(vUv-g)/uPxV;float z0=lz(texture2D(tDepth,vUv).x),ws=0.;vec4 v=vec4(0.);
 for(int j=-1;j<=2;j++)for(int i=-1;i<=2;i++){vec2 k=vec2(i,j),p=g+k*uPxV,d=k-f;float z=lz(texture2D(tDepth,p).x);float w=exp(-dot(d,d)*.55)/(.03+abs(z-z0)/z0);v+=texture2D(tV,p)*w;ws+=w;}
 v/=ws;gl_FragColor=vec4(v.rgb,v.a);}`;
const COC = /* glsl */`${COMMUN}
uniform sampler2D tA;uniform vec2 uPx;uniform vec4 uOpt;
float coc(vec2 u){float z=lz(texture2D(tDepth,u).x);return clamp(uOpt.y*(z-uOpt.x)/z,-uOpt.z,uOpt.z);}
void main(){vec2 o=uPx*.5;vec4 A=vec4(texture2D(tA,vUv+vec2(-o.x,-o.y)).rgb,coc(vUv+vec2(-o.x,-o.y))),B=vec4(texture2D(tA,vUv+vec2(o.x,-o.y)).rgb,coc(vUv+vec2(o.x,-o.y))),C=vec4(texture2D(tA,vUv+vec2(-o.x,o.y)).rgb,coc(vUv+vec2(-o.x,o.y))),D=vec4(texture2D(tA,vUv+o).rgb,coc(vUv+o));
 float m=min(min(A.a,B.a),min(C.a,D.a)),M=max(max(A.a,B.a),max(C.a,D.a)),c=-m>M?m:M;vec4 w=vec4(1./(1.+max(A.r,max(A.g,A.b))),1./(1.+max(B.r,max(B.g,B.b))),1./(1.+max(C.r,max(C.g,C.b))),1./(1.+max(D.r,max(D.g,D.b))));
 w*=max(vec4(1e-3),1.-abs(vec4(A.a,B.a,C.a,D.a)-c)/uOpt.z*3.);vec3 s=(A.rgb*w.x+B.rgb*w.y+C.rgb*w.z+D.rgb*w.w)/(w.x+w.y+w.z+w.w);gl_FragColor=vec4(min(s,vec3(60.)),c);}`;
/** Plus grand flou d'avant-plan du voisinage, étalé : l'avant-plan déborde sur ce qui est net. */
const PRES = /* glsl */`varying vec2 vUv;uniform sampler2D tA;uniform vec2 uPx;void main(){float m=0.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++)m=min(m,texture2D(tA,vUv+vec2(i,j)*uPx).a);gl_FragColor=vec4(-m);}`;
const FLOU9 = /* glsl */`varying vec2 vUv;uniform sampler2D tA;uniform vec2 uPx;void main(){float m=0.,w=0.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){float k=exp(-float(i*i+j*j)*.28);m+=texture2D(tA,vUv+vec2(i,j)*uPx).r*k;w+=k;}gl_FragColor=vec4(m/w);}`;
const BOKEH = /* glsl */`varying vec2 vUv;uniform sampler2D tA,tN;uniform vec2 uPx;uniform float uSeed,uMax;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec4 c0=texture2D(tA,vUv);float n=texture2D(tN,vUv).r,cc=c0.a,R=max(abs(cc),n);if(R<.6){gl_FragColor=vec4(c0.rgb,0.);return;}
 vec3 s=c0.rgb,sn=vec3(0.);float w=1.,wn=0.,wt=0.;float a=ign(gl_FragCoord.xy+uSeed*3.7)*6.2832;
 vec2 q=vUv*2.-1.;float oeil=dot(q,q); // œil-de-chat : le disque se ferme vers les bords
 for(int i=0;i<PRISES;i++){float r=sqrt((float(i)+.5)/float(PRISES)),t=float(i)*2.39996+a;vec2 o=vec2(cos(t)*.80,sin(t)*1.12)*r;if(dot(o+q*.35,o+q*.35)>1.45-.12*oeil)continue;vec4 x=texture2D(tA,vUv+o*R*uPx);float d=r*R;
  float b=x.a>cc?min(abs(x.a),abs(cc)+1.):abs(x.a);float k=smoothstep(d-1.,d+.6,b)*step(x.a,1e4);float g=1.+.10*max(x.r,max(x.g,x.b))*smoothstep(.55,1.,r);k*=min(g,2.);
  if(x.a>-.8||cc<-.8){s+=x.rgb*k;w+=k;}float kn=smoothstep(d-1.,d+.6,-x.a);sn+=x.rgb*kn;wn+=kn;wt+=1.;}
 s/=w;float al=clamp(wn/max(wt,1.)*2.2,0.,1.);sn/=max(wn,1e-3);float av=smoothstep(.4,1.6,abs(cc));gl_FragColor=vec4(mix(s,sn,al),max(av,al));}`;
const NET = /* glsl */`varying vec2 vUv;uniform sampler2D tA,tB;uniform vec2 uPx;void main(){vec4 b=vec4(0.);float w=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){float k=exp(-float(i*i+j*j)*.7);b+=texture2D(tB,vUv+vec2(i,j)*uPx)*k;w+=k;}b/=w;vec4 a=texture2D(tA,vUv);float f=smoothstep(.0,.9,b.a);gl_FragColor=vec4(mix(a.rgb,b.rgb,f),mix(max(a.a,.10),.14,f));}`; // alpha : méfiance de l'accumulation temporelle. Un peu partout (des corps bougent), jamais assez pour laisser voir le tirage du flou
const COPIE = 'varying vec2 vUv;uniform sampler2D tA;void main(){gl_FragColor=texture2D(tA,vUv);}';

const QUAL = { low: [12, 4, 20], medium: [18, 3, 32], high: [26, 2, 56], ultra: [44, 2, 110] }; // pas de brume, division de sa taille, prises du flou
function bruit3(n = 32) {
  let s = 77; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const ch = f0 => { const o = new Float32Array(n ** 3); let A = 0; for (let k = 0, f = f0, a = 1; k < 3; k++, f *= 2, a *= .5) { const g = Float32Array.from({ length: f ** 3 }, rnd); A += a; const S = Float32Array.from({ length: n }, (_, i) => { const v = i / n * f, t = v - Math.floor(v); return t * t * (3 - 2 * t); }), I = Int32Array.from({ length: n }, (_, i) => Math.floor(i / n * f)); for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = I[x], Y = I[y], Z = I[z], X1 = (X + 1) % f, Y1 = (Y + 1) % f, Z1 = (Z + 1) % f, u = S[x], v = S[y], w = S[z], G = (i, j, l) => g[(l * f + j) * f + i], m = (p, q, t) => p + (q - p) * t; o[(z * n + y) * n + x] += a * m(m(m(G(X, Y, Z), G(X1, Y, Z), u), m(G(X, Y1, Z), G(X1, Y1, Z), u), v), m(m(G(X, Y, Z1), G(X1, Y, Z1), u), m(G(X, Y1, Z1), G(X1, Y1, Z1), u), v), w); } } return o.map(v => v / A); };
  const a = ch(4), b = ch(6), d = new Uint8Array(n ** 3 * 2); for (let i = 0; i < n ** 3; i++) { d[i * 2] = a[i] * 255; d[i * 2 + 1] = b[i] * 255; }
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RGFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
export function createOptique(ctx, plateau) {
  const R = ctx.renderer, u = v => ({ value: v }), V2 = () => new THREE.Vector2(), V3 = () => new THREE.Vector3(), V4 = () => new THREE.Vector4(), M4 = () => new THREE.Matrix4();
  const hf = { type: THREE.HalfFloatType, depthBuffer: false }, rt = () => { const t = new THREE.WebGLRenderTarget(4, 4, hf); t.texture.generateMipmaps = false; return t; };
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const quad = new THREE.Mesh(tri), sc = new THREE.Scene(), cam = new THREE.Camera(); quad.frustumCulled = false; sc.add(quad); sc.matrixWorldAutoUpdate = false;
  const mat = (f, U, D = {}) => new THREE.ShaderMaterial({ vertexShader: FS, fragmentShader: f, uniforms: U, defines: D, depthTest: false, depthWrite: false, toneMapped: false });
  const clip = u(V2()), prof = u(null), inv = u(M4()), VP = M4(), bn = bruit3();
  const vide = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType); vide.compareFunction = THREE.LessEqualCompare;
  const B = { tDepth: prof, uClip: clip, tBruit: u(bn), uInvVP: inv, uCam: u(V3()), uVent: u(V3()), uDens: u(.05), uNappe: u(0), uTrouble: u(1), uSeed: u(0), uT: u(0), uAmb: u(new THREE.Color()), uAmbH: u(new THREE.Color()), uLampe: u(V4()), uLampeC: u(new THREE.Color()), uSM: u([M4(), M4()]), uSP: u([V4(), V4()]), uSD: u([V4(), V4()]), uSC: u([V3(), V3()]), tS0: u(vide), tS1: u(vide) };
  const mB = mat(BRUME, B, { PAS: 26 }), mP = mat(POSE, { tDepth: prof, uClip: clip, tV: u(null), uPxV: u(V2()) }); Object.assign(mP, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const opt = u(V4()), mC = mat(COC, { tA: u(null), tDepth: prof, uClip: clip, uPx: u(V2()), uOpt: opt }), mN = mat(PRES, { tA: u(null), uPx: u(V2()) }), mF = mat(FLOU9, { tA: u(null), uPx: u(V2()) }), mK = mat(BOKEH, { tA: u(null), tN: u(null), uPx: u(V2()), uSeed: u(0), uMax: u(20) }, { PRISES: 56 }), mZ = mat(NET, { tA: u(null), tB: u(null), uPx: u(V2()) }), mO = mat(COPIE, { tA: u(null) });
  const rV = rt(), rC = rt(), rN = rt(), rN2 = rt(), rK = rt(), rF = rt(); let W = 0, H = 0, q = '', div = 2, seed = 0;
  // --- poussières : disques flous près de l'objectif, points nets au foyer
  const NP = 1400, pg = new THREE.BufferGeometry(); { const p = new Float32Array(NP * 3), g = new Float32Array(NP * 4); for (let i = 0; i < NP; i++) { p[i * 3] = Math.random(); p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = Math.random(); g[i * 4] = Math.random(); g[i * 4 + 1] = Math.random(); g[i * 4 + 2] = Math.random(); g[i * 4 + 3] = Math.random(); } pg.setAttribute('position', new THREE.BufferAttribute(p, 3)); pg.setAttribute('aG', new THREE.BufferAttribute(g, 4)); }
  const PU = { uT: B.uT, uVent: u(V3()), uCam: B.uCam, uOpt: u(V4()), uH: u(720), uLampe: B.uLampe, uLampeC: B.uLampeC, uSP: B.uSP, uSD: B.uSD, uSC: B.uSC, uAmb: B.uAmb, uForce: u(1), uDec: u(V3()) };
  const pm = new THREE.ShaderMaterial({ uniforms: PU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, vertexShader: /* glsl */`attribute vec4 aG;uniform float uT,uH,uForce;uniform vec3 uCam,uAmb,uLampeC,uDec;uniform vec4 uOpt,uLampe;uniform vec4 uSP[2];uniform vec4 uSD[2];uniform vec3 uSC[2];varying vec3 vC;varying float vF;
   float hg(float mu,float g){return (1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*.0796;}
   void main(){vec3 B=vec3(5.,3.2,5.);vec3 p=position*B+uDec*(.6+.8*aG.w)+vec3(sin(uT*.31*(1.+aG.x)+aG.y*40.),sin(uT*.23+aG.z*50.)*.6,cos(uT*.27+aG.x*40.))*.10;p=uCam+mod(p-uCam,B)-B*.5;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float z=max(-v.z,.01);
    float c=abs(uOpt.y*(z-uOpt.x)/z),s=(.0011+.0016*aG.z*aG.z)*projectionMatrix[1][1]*uH*.5/z,d=max(sqrt(s*s+c*c*4.),1.2);gl_PointSize=min(d,uH*.09);vF=smoothstep(2.,9.,d);
    vec3 r=normalize(p-uCam),e=uAmb*.25;vec3 l=uLampe.xyz-p;float l2=dot(l,l);e+=uLampeC*.10/(l2+.04)*hg(dot(r,-l/sqrt(l2)),.6)*4.;
    for(int k=0;k<2;k++){vec3 w=p-uSP[k].xyz;float s2=dot(w,w);e+=uSC[k]*step(.001,uSD[k].w)*smoothstep(uSP[k].w,mix(uSP[k].w,1.,.4),dot(w/sqrt(s2),uSD[k].xyz))*hg(dot(r,uSD[k].xyz),.78);}
    vC=e*uForce*min(1.,s*s/(d*d)*14.+.004)*(.4+1.6*aG.y*aG.y)*smoothstep(.12,.4,z)*smoothstep(5.,2.5,z);}`, fragmentShader: `varying vec3 vC;varying float vF;void main(){vec2 q=gl_PointCoord*2.-1.;q.x*=1.25;float r=length(q);float a=mix(exp(-r*r*3.),smoothstep(1.,.88,r)*(.75+.45*smoothstep(.5,.95,r)),vF);if(a<.003)discard;gl_FragColor=vec4(min(vC,vec3(6.))*a,0.);}` });
  const points = new THREE.Points(pg, pm); points.frustumCulled = false; const sP = new THREE.Scene(); sP.add(points); sP.matrixWorldAutoUpdate = false; const vd = V3();
  function dessine(m, t) { quad.material = m; R.setRenderTarget(t); R.render(sc, cam); }
  function taille(w, h) { const Q = ctx.settings.quality; if (w === W && h === H && q === Q) return; if (q !== Q) { q = Q; const [p, d, n] = QUAL[Q] ?? QUAL.high; div = d; mB.defines.PAS = p; mK.defines.PRISES = n; mB.needsUpdate = mK.needsUpdate = true; } W = w; H = h; const a = Math.ceil(w / div), b = Math.ceil(h / div), c = Math.ceil(w / 2), d = Math.ceil(h / 2); rV.setSize(a, b); mP.uniforms.uPxV.value.set(1 / a, 1 / b); rC.setSize(c, d); rK.setSize(c, d); rF.setSize(w, h); mC.uniforms.uPx.value.set(1 / w, 1 / h); mK.uniforms.uPx.value.set(1 / c, 1 / d); mZ.uniforms.uPx.value.set(1 / c, 1 / d); const e = Math.ceil(c / 5), f = Math.ceil(d / 5); rN.setSize(e, f); rN2.setSize(e, f); mN.uniforms.uPx.value.set(1 / c, 1 / d); mF.uniforms.uPx.value.set(1 / e, 1 / f); }
  /** objectif : { foyer (m), focale (mm), ouverture (f/), capteur (mm de large) }. air : réglages de brume, voir decor.js. */
  function rendre(cible, profondeur, camera, w, h) {
    taille(w, h); const A = plateau.air, O = plateau.objectif, ac = R.autoClear, sa = R.shadowMap.autoUpdate; R.autoClear = false; R.shadowMap.autoUpdate = false; prof.value = profondeur; clip.value.set(camera.near, camera.far); seed = (seed + 1) % 64; B.uSeed.value = seed; B.uT.value = A.t; mK.uniforms.uSeed.value = seed;
    VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); inv.value.copy(VP).invert(); B.uCam.value.setFromMatrixPosition(camera.matrixWorld); B.uVent.value.copy(A.vent); B.uDens.value = A.densite; B.uNappe.value = A.nappe; B.uTrouble.value = A.trouble; B.uAmb.value.copy(A.ciel); B.uAmbH.value.copy(A.horizon); B.uLampe.value.set(A.lampe.x, A.lampe.y, A.lampe.z, 1); B.uLampeC.value.copy(A.lampeC);
    plateau.spots.forEach((s, i) => { B.uSP.value[i].set(s.position.x, s.position.y, s.position.z, Math.cos(s.angle)); vd.copy(s.target.position).sub(s.position).normalize(); const on = s.intensity > .01; B.uSD.value[i].set(vd.x, vd.y, vd.z, on ? 1 : 0); B.uSC.value[i].set(s.color.r, s.color.g, s.color.b).multiplyScalar(s.intensity * (s.userData.air ?? 1)); const d = s.shadow.map?.depthTexture; B[i ? 'tS1' : 'tS0'].value = d?.compareFunction ? d : vide; B.uSM.value[i].copy(s.shadow.matrix); });
    dessine(mB, rV); mP.uniforms.tV.value = rV.texture; dessine(mP, cible);
    // diaphragme : diamètre du cercle de confusion, en pixels de la moitié de l'image
    const f = O.focale / 1000, zf = Math.max(O.foyer, f * 1.5), K = f * f / (O.ouverture * (zf - f)) / (O.capteur / 1000) * w * .25; opt.value.set(zf, K, Math.min(h * .021, 40), 0); PU.uOpt.value.set(zf, K * 2, 0, 0);
    mC.uniforms.tA.value = cible.texture; dessine(mC, rC); mN.uniforms.tA.value = rC.texture; dessine(mN, rN); mF.uniforms.tA.value = rN.texture; dessine(mF, rN2); mK.uniforms.tA.value = rC.texture; mK.uniforms.tN.value = rN2.texture; mK.uniforms.uMax.value = opt.value.z; dessine(mK, rK);
    mZ.uniforms.tA.value = cible.texture; mZ.uniforms.tB.value = rK.texture; dessine(mZ, rF); mO.uniforms.tA.value = rF.texture; dessine(mO, cible);
    PU.uH.value = h; PU.uForce.value = A.grains; PU.uDec.value.copy(A.derive); R.setRenderTarget(cible); R.render(sP, camera); R.autoClear = ac; R.shadowMap.autoUpdate = sa;
  }
  return { rendre, dispose() { for (const t of [rV, rC, rN, rN2, rK, rF]) t.dispose(); for (const m of [mB, mP, mC, mN, mF, mK, mZ, mO, pm]) m.dispose(); tri.dispose(); pg.dispose(); bn.dispose(); } };
}
