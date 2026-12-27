import * as THREE from 'three';
import { Ring } from './ring.js';
import { NOISE, SOFT, BALLISTIC } from './glsl.js';

export const TILE = { glow: 0, spark: 1, flash: 2, side: 6, speck: 8, splash: 9, frost: 10, ring: 11, sliver: 12, drop: 13, flare: 14, ember: 15, fire: 100, jet: 120, puff: 200 };
const NOFLOOR = -1e5;
/** Fiche de particule réutilisée à chaque émission. reset() puis on change ce qui compte. */
export const q = {
  x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, delay: 0, life: 1, s0: .1, s1: .1, rot: 0, rv: 0, r: 1, g: 1, b: 1, a: 1, tile: 0, add: 1, grav: 0, drag: 0, stretch: 0, floor: NOFLOOR, turb: 0, sun: 1,
  reset() { this.vx = this.vy = this.vz = this.delay = this.rv = this.grav = this.drag = this.stretch = this.turb = 0; this.life = 1; this.s0 = this.s1 = .1; this.rot = Math.random() * 6.283; this.r = this.g = this.b = this.a = this.add = 1; this.tile = 0; this.floor = NOFLOOR; return this; },
  at(p) { this.x = p.x; this.y = p.y; this.z = p.z; return this; },
  col(r, g, b, a = 1) { this.r = r; this.g = g; this.b = b; this.a = a; return this; },
};

const VERT = /* glsl */`
attribute vec4 a0,a1,a2,a3,a4,a5;
uniform float uTime;uniform vec3 uWind;uniform vec4 uLP[4];uniform vec3 uLC[4];uniform vec3 uSunDir;
varying vec2 vUv;varying vec4 vCol;varying vec4 vK;varying vec3 vSunL;varying vec3 vLocal;varying float vZ;varying vec2 vFrame;varying float vR;
${NOISE}${BALLISTIC}
void main(){
  float t=uTime-a0.w,x=t/a1.w;
  if(t<0.||x>=1.||a1.w<=0.){gl_Position=vec4(2.,2.,2.,0.);return;}
  vec3 p,v;ballistic(a0.xyz,a1.xyz,a4.z,a4.w,a5.y,a5.z>0.?.0:.42,t,p,v);
  float seed=fract(a0.w*7.13+a0.x*3.7+a0.z*5.1+a2.z);
  if(a5.z>0.){vec3 s=h13(seed*91.)*6.28;p+=a5.z*vec3(sin(t*1.7+s.x+p.y*1.3),sin(t*1.3+s.y+p.x)*.6,cos(t*1.5+s.z+p.y))*min(t*1.5,1.);}
  if(a4.w>.4&&a5.y<-9e4)p+=uWind*t*min(t*.5,1.)*.35;
  float ease=1.-pow(1.-x,2.2);
  float sz=mix(a2.x,a2.y,ease);
  vec4 mv=viewMatrix*vec4(p,1.);vZ=-mv.z;vR=clamp(sz*.8,.05,.7);
  vec2 c=position.xy;float ro=a2.z+a2.w*(1.-exp(-t*1.5));
  float ft=a4.x;bool sm=ft>=99.;
  vec3 col=a3.rgb;float al=a3.a;
  if(a5.x>0.){ // étincelle : étirée le long de sa vitesse, refroidit en virant au rouge
    sz=max(sz,vZ*.0013);vec3 vv=(viewMatrix*vec4(v,0.)).xyz;vec2 d=vv.xy;float sp=length(vv),l2=length(d);d=l2>1e-4?d/l2:vec2(1,0);
    float len=max(sz,sp*a5.x*(l2/max(sp,1e-4)+.15));mv.xy+=d*(c.x*.5-.5)*len*2.+vec2(-d.y,d.x)*c.y*sz;
    float h=1.-x;col*=vec3(h*(.4+.6*h),pow(h,2.1),pow(h,3.6));
    if(a5.y>-9e4&&gRest<1e4)col*=.75;
    al*=.7+.6*step(.5,h11(floor(t*30.)+seed*77.));
  }else{
    float cs=cos(ro),sn=sin(ro);vec2 r=vec2(cs*c.x-sn*c.y,sn*c.x+cs*c.y);mv.xy+=r*sz;
    vec3 L=(viewMatrix*vec4(uSunDir,0.)).xyz;vSunL=vec3(cs*L.x+sn*L.y,-sn*L.x+cs*L.y,L.z);
    if(sm)al*=smoothstep(0.,min(.04,.02/a1.w),x)*(ft<150.?smoothstep(1.,.35,x):pow(1.-x,1.35))*smoothstep(.15,1.1,vZ);
    else al*=pow(1.-x,a4.y>.5?1.6:.7);
  }
  vec3 loc=vec3(0.);if(sm)for(int i=0;i<4;i++){vec3 d=uLP[i].xyz-p;loc+=uLC[i]/(1.+dot(d,d)*.6);}loc=mix(vec3(dot(loc,vec3(.33))),loc,.7);
  vLocal=loc;vCol=vec4(col,al);vK=vec4(ft,a4.y,seed,a5.w);
  float nf=ft<150.?pow(x,.62)*30.99:x*30.99;vFrame=vec2(floor(nf),fract(nf));
  vUv=c*.5+.5;gl_Position=projectionMatrix*mv;
}`;
const FRAG = /* glsl */`
uniform sampler2D tSprite,tSmokeA,tSmokeB;uniform vec3 uSunCol,uAmb;uniform float uEmis;
varying vec2 vUv;varying vec4 vCol;varying vec4 vK;varying vec3 vSunL;varying vec3 vLocal;varying float vZ;varying vec2 vFrame;varying float vR;
${SOFT}
vec2 cell(float i,vec2 u){float c=mod(i,8.),r=floor(i/8.);return (vec2(c,11.-r)+clamp(u,.004,.996))/vec2(8.,12.);} // planche 8x12 : boule de feu, bouffée, gerbe de feu
void main(){
  float add=vK.y,ft=vK.x;vec3 rgb;float a;
  if(ft<99.){
    float c=mod(ft,4.),r=floor(ft/4.+.001);vec3 s=texture2D(tSprite,(vec2(c,3.-r)+clamp(vUv,.01,.99))/4.).rgb;
    a=s.r*vCol.a*softDepth(vZ,ft<.5?.35:.06);
    if(add>.5){rgb=vCol.rgb*(s.r+s.g*1.5)+vec3(dot(vCol.rgb,vec3(.33)))*s.g*.6;rgb*=uEmis;}
    else rgb=vCol.rgb*((uSunCol*vK.w*.55*(.5+.5*vSunL.z*.5+.25)+uAmb*1.3)*(.35+s.b)+s.g*(uSunCol*vK.w*.6+uAmb));
    float f=fogAmt(vZ);if(add>.5){rgb*=(1.-f)*a;a=0.;}else{rgb=mix(rgb,uFogColor,f)*a;}
  }else{
    float base=ft>150.?32.:ft>110.?64.:0.;vec2 u0=cell(base+vFrame.x,vUv);
    vec3 A=texture2D(tSmokeA,u0).rgb,B=texture2D(tSmokeB,u0).rgb;
    #ifdef BLEND_FRAMES
    vec2 u1=cell(base+min(vFrame.x+1.,31.),vUv);A=mix(A,texture2D(tSmokeA,u1).rgb,vFrame.y);B=mix(B,texture2D(tSmokeB,u1).rgb,vFrame.y);
    #endif
    vec3 l2=vSunL*vSunL;
    float sun=(vSunL.x>0.?A.r:A.g)*l2.x+(vSunL.y>0.?B.r:max(1.1-B.r,0.)*.6)*l2.y+(vSunL.z>0.?B.g:(1.-A.b)*1.5+.08)*l2.z; // le soleil derrière perce les bords fins
    a=clamp(A.b*vCol.a,0.,1.)*softDepth(vZ,vR);
    vec3 sc=mix(vec3(dot(uSunCol,vec3(.33))),uSunCol,.6);rgb=vCol.rgb*(sc*sun*vK.w+uAmb*(.45+.75*B.r)*(.4+.6*vK.w)+vLocal*(.35+.65*B.g)*(ft>150.?1.:.22));
    float e=B.b*min(add,1.35);
    rgb=mix(rgb,uFogColor,fogAmt(vZ))*a+(vec3(1.,.21,.022)*pow(e,1.55)*2.6+vec3(1.,.50,.12)*e*e*e*3.4+vec3(1.,.78,.45)*pow(e,8.)*6.)*step(ft,150.)*vCol.a*uEmis*softDepth(vZ,.7);
  }
  if(a+rgb.r+rgb.g+rgb.b<.0015)discard;
  gl_FragColor=vec4(rgb,a);
}`;

export function createParticles(U, tex, { smoke, glow, blend }) {
  const base = new THREE.PlaneGeometry(2, 2), layout = { a0: 4, a1: 4, a2: 4, a3: 4, a4: 4, a5: 4 };
  const mk = (cap, order, front) => {
    const ring = new Ring(base, layout, cap);
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, defines: blend ? { BLEND_FRAMES: 1 } : {}, uniforms: { ...U, ...(front ? { uSoft: { value: 0 } } : {}), tSprite: { value: tex.sprites }, tSmokeA: { value: tex.smokeA }, tSmokeB: { value: tex.smokeB } }, transparent: true, depthWrite: false, depthTest: !front, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(ring.geometry, mat); mesh.frustumCulled = false; mesh.renderOrder = order; mesh.matrixAutoUpdate = false; mesh.visible = false;
    return { ring, mesh, mat, emit() {
      const d = ring.data, b = U.uTime.value + q.delay; let o = ring.next(b + q.life);
      d[o++] = q.x; d[o++] = q.y; d[o++] = q.z; d[o++] = b; d[o++] = q.vx; d[o++] = q.vy; d[o++] = q.vz; d[o++] = q.life;
      d[o++] = q.s0; d[o++] = q.s1; d[o++] = q.rot; d[o++] = q.rv; d[o++] = q.r; d[o++] = q.g; d[o++] = q.b; d[o++] = q.a;
      d[o++] = q.tile; d[o++] = q.add; d[o++] = q.grav; d[o++] = q.drag; d[o++] = q.stretch; d[o++] = q.floor; d[o++] = q.turb; d[o] = q.sun;
    } };
  };
  return { smoke: mk(smoke, 1), glow: mk(glow, 5), front: mk(96, 9, true) };
}
