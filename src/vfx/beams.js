import * as THREE from 'three';
import { Ring } from './ring.js';
import { NOISE, SOFT } from './glsl.js';
const ADD = { transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
const hidden = (g, m, order) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.visible = false; o.renderOrder = order; return o; };

/** Traçantes : trait lumineux qui file, puis filet de vapeur. */
export function createTracers(U, cap) {
  const ring = new Ring(new THREE.PlaneGeometry(1, 2), { b0: 4, b1: 4, b2: 4 }, cap); // a+naissance, b+vitesse, couleur+largeur
  const mat = new THREE.ShaderMaterial({ ...ADD, uniforms: U, vertexShader: /* glsl */`
attribute vec4 b0,b1,b2;uniform float uTime;varying vec2 vU;varying vec3 vC;varying float vZ;varying vec3 vA;
void main(){float t=uTime-b0.w;vec3 a=b0.xyz,b=b1.xyz;float L=distance(a,b);if(t<0.||t>.34||L<.01||b1.w<=0.){gl_Position=vec4(2.,2.,2.,0.);return;}
 float u=position.x+.5;vec3 d=(b-a)/L,p=a+d*u*L;vec3 V=cameraPosition-p;float dist=length(V);vec3 s=normalize(cross(d,V));float w=max(b2.w,dist*.0011);p+=s*position.y*w;
 float head=t*b1.w;vA=vec3(u*L,head,L);vU=vec2(u,position.y);vC=b2.rgb;vec4 mv=viewMatrix*vec4(p,1.);vZ=-mv.z;gl_Position=projectionMatrix*mv;vC*=min(1.,b2.w/(dist*.0011)+.35);}`,
    fragmentShader: /* glsl */`varying vec2 vU;varying vec3 vC;varying float vZ;varying vec3 vA;uniform float uEmis,uTime;uniform vec3 uAmb;${NOISE}${SOFT}
void main(){float d=vA.y-vA.x,len=min(9.,vA.z*.4+1.);float hot=(d>0.&&d<len)?pow(1.-d/len,1.6):0.;if(d<0.)hot=0.;float y=vU.y;
 float core=exp(-y*y*9.),k=softDepth(vZ,.05);float trail=(d>0.?exp(-d*.018):0.)*exp(-y*y*2.5)*(.35+.65*vn(vec2(vA.x*3.,uTime*2.)))*smoothstep(0.,.8,vA.x)*.10;
 vec3 c=(vC*hot*core*7.+vec3(1.)*hot*pow(core,4.)*3.)*uEmis+(uAmb*2.+vC*.25)*trail;gl_FragColor=vec4(c*k,trail*.5*k);}` });
  const mesh = hidden(ring.geometry, mat, 4); mesh.matrixAutoUpdate = false;
  return { ring, mesh, put(a, b, speed, r, g, bl, w, wait = 0) { const d = ring.data; let o = ring.next(U.uTime.value + .34 + wait); d[o++] = a.x; d[o++] = a.y; d[o++] = a.z; d[o++] = U.uTime.value + wait; d[o++] = b.x; d[o++] = b.y; d[o++] = b.z; d[o++] = speed; d[o++] = r; d[o++] = g; d[o++] = bl; d[o] = w; } };
}

/** Rail : cœur, gaine ionisée et deux hélices qui se dilatent. */
export function createRails(U, n) {
  const N = 480, pos = [], idx = [];
  for (let s = 0; s < 4; s++) for (let i = 0; i <= N; i++) { pos.push(i / N, -1, s, i / N, 1, s); if (i < N) { const o = (s * (N + 1) + i) * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const proto = { ...ADD, vertexShader: /* glsl */`
uniform vec3 uA,uB;uniform float uAge;varying vec3 vU;varying float vZ;varying float vD;
void main(){vec3 d=uB-uA;float L=length(d);d/=L;float s=position.z,far=position.x*position.x*(L<70.?1.:0.)+position.x*(L<70.?0.:1.);float x=mix(position.x,far,.5)*L;
 vec3 r=normalize(cross(d,abs(d.y)>.9?vec3(1,0,0):vec3(0,1,0))),u=cross(r,d);vec3 p=uA+d*x;float w;
 if(s<.5)w=.028*exp(-uAge*5.)+.004;else if(s<1.5)w=.16+uAge*.35;else{float an=x*2.6+(s>2.5?3.1416:0.)-uAge*5.;float R=(.05+.30*(1.-exp(-uAge*3.5)))*smoothstep(0.,2.,x);p+=(r*cos(an)+u*sin(an))*R;w=.013+uAge*.012;}
 vec3 V=cameraPosition-p;float di=length(V);w=clamp(w,di*.0009,di*(s>.5&&s<1.5?.05:.012));p+=normalize(cross(d,V))*position.y*w;
 vU=vec3(x,position.y,s);vD=x/L;vec4 mv=viewMatrix*vec4(p,1.);vZ=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: /* glsl */`uniform float uAge,uEmis;uniform vec3 uCol,uAmb;varying vec3 vU;varying float vZ;varying float vD;${NOISE}${SOFT}
void main(){float y=vU.y,s=vU.z,k=softDepth(vZ,.06)*smoothstep(.15,s>.5&&s<1.5?4.:.9,vZ);float n=vn(vec2(vU.x*1.7,uAge*3.+s*9.)),br=smoothstep(uAge*1.15-.25,uAge*1.15+.1,n);vec3 c;float a=0.;
 if(s<.5)c=(vec3(1.)*pow(max(1.-abs(y),0.),1.5)*30.+uCol*8.)*exp(-uAge*13.)*(1.-y*y);
 else if(s<1.5){float f=exp(-y*y*3.5)*(1.-y*y);c=uCol*f*(1.8*exp(-uAge*9.)+.10*exp(-uAge*2.2)*(.4+n));a=f*.10*exp(-uAge*2.5)*n;c+=uAmb*a;}
 else c=uCol*(1.-y*y)*br*(5.*exp(-uAge*5.)+.7*exp(-uAge*1.8));
 float el=smoothstep(.93,1.,vn(vec2(vU.x*9.,floor(uAge*40.))))*exp(-uAge*8.)*(1.-abs(y));c+=uCol*el*3.;
 gl_FragColor=vec4(c*k*uEmis,a*k);}` };
  const list = []; for (let i = 0; i < n; i++) { const m = new THREE.ShaderMaterial({ ...proto, uniforms: { ...U, uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3(1, 0, 0) }, uAge: { value: 9 }, uCol: { value: new THREE.Color(.35, .72, .9) } } }), o = hidden(g, m, 6); o.matrixAutoUpdate = false; list.push(o); }
  let k = 0; const LIFE = 1.3;
  return { list, fire(a, b, r, g_, b_) { const o = list[k = (k + 1) % n], u = o.material.uniforms; u.uA.value.copy(a); u.uB.value.copy(b); u.uAge.value = 0; u.uCol.value.setRGB(r, g_, b_); o.visible = true; }, update(dt) { for (const o of list) if (o.visible) { o.material.uniforms.uAge.value += dt; if (o.material.uniforms.uAge.value > LIFE) o.visible = false; } }, clear() { for (const o of list) o.visible = false; } };
}

/** Lame : ruban en arc (plan XZ local, -Z devant) et entaille de lumière. */
export function createSlashes(U, n) {
  const N = 56, pos = [], idx = [];
  for (let i = 0; i <= N; i++) { pos.push(i / N, 0, 0, i / N, 1, 0); if (i < N) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const mk = () => new THREE.ShaderMaterial({ ...ADD, uniforms: { ...U, uAge: { value: 9 }, uHot: { value: 0 }, uR: { value: 2 } }, vertexShader: /* glsl */`
uniform float uR,uAge;varying vec2 vU;varying float vZ;void main(){float a=mix(-1.25,1.25,position.x);float r=uR*(mix(.52,1.,position.y)+.05*sin(a*2.));vec3 p=vec3(sin(a)*r,-(1.-position.y)*(.62*cos(a*.9)+.05)+uR*(.15*cos(a*1.15)-.10),-cos(a)*r*(1.+uAge*.25));vU=position.xy;vec4 mv=modelViewMatrix*vec4(p,1.);vZ=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: /* glsl */`uniform float uAge,uHot,uEmis;uniform vec3 uAmb,uSunCol;varying vec2 vU;varying float vZ;${NOISE}${SOFT}
void main(){float head=1.-pow(1.-clamp(uAge/.11,0.,1.),2.2);float d=head*1.05-vU.x;if(d<0.)discard;float fade=1.-smoothstep(.08,.34,uAge);float tail=exp(-d*(1.6+uAge*12.));
 float n=fbm(vec2(vU.x*3.,vU.y*22.)),e=smoothstep(.0,.2,vU.x)*smoothstep(1.,.86,vU.x);
 float edge=exp(-pow((1.-vU.y)*36.,2.)),lead=exp(-d*26.)*step(uAge,.12);float film=pow(vU.y,1.9)*smoothstep(.28,.75,n+vU.y*.25)*tail*.75;
 vec3 ice=mix(vec3(.62,.80,.86),vec3(1.,.2,.04),uHot);vec3 c=ice*film*(.35+uAmb*1.2)+(ice*edge*6.+vec3(1.)*edge*edge*7.)*tail+vec3(1.)*lead*vU.y*2.5;float k=softDepth(vZ,.1)*fade*e*smoothstep(.12,.5,vZ);
 gl_FragColor=vec4(c*k*uEmis,film*.12*k);}` });
  const list = []; for (let i = 0; i < n; i++) list.push(hidden(g, mk(), 7)); let k = 0;
  return { list, fire(p, quat, r, hot) { const o = list[k = (k + 1) % n]; o.position.copy(p); o.quaternion.copy(quat); o.updateMatrix(); o.material.uniforms.uAge.value = 0; o.material.uniforms.uR.value = r; o.material.uniforms.uHot.value = hot; o.visible = true; }, update(dt) { for (const o of list) if (o.visible) { const u = o.material.uniforms.uAge; u.value += dt; if (u.value > .36) o.visible = false; } }, clear() { for (const o of list) o.visible = false; } };
}

/** Sphère de stase (givre temporel) et front d'onde des explosions : même maillage, mode dans uMode. */
export function createDomes(U, n) {
  const g = new THREE.IcosahedronGeometry(1, 5);
  const mk = () => new THREE.ShaderMaterial({ ...ADD, uniforms: { ...U, uAge: { value: 0 }, uLife: { value: 1 }, uMode: { value: 0 } }, vertexShader: /* glsl */`
varying vec3 vN,vV,vL;varying float vZ;void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);vN=normalize(position);vV=normalize(cameraPosition-w.xyz);vec4 mv=viewMatrix*w;vZ=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: /* glsl */`uniform float uAge,uLife,uMode,uEmis,uTime;uniform vec3 uAmb,uSunCol,uSunDir;varying vec3 vN,vV,vL;varying float vZ;${NOISE}${SOFT}
vec3 vor(vec2 x){vec2 n=floor(x),f=fract(x);float d1=9.,d2=9.,id=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),o=h22(n+g),r=g+o-f;float d=dot(r,r);if(d<d1){d2=d1;d1=d;id=o.x;}else d2=min(d2,d);}return vec3(sqrt(d1),sqrt(d2),id);}
void main(){vec3 N=gl_FrontFacing?vN:-vN;float nv=abs(dot(N,vV)),k=softDepth(vZ,.45),fr=pow(1.-nv,3.);vec3 c;float a;
 if(uMode<.5){float x=uAge/uLife;vec3 q=abs(vL);vec2 p=q.x>q.y&&q.x>q.z?vL.yz/q.x:q.y>q.z?vL.xz/q.y:vL.xy/q.z;vec3 v=vor(p*3.2);float cr=smoothstep(.10,.0,v.y-v.x),fn=fbm(p*9.+v.z*5.);
  float grow=smoothstep(0.,1.,uAge*3.-v.z*.8),crack=smoothstep(.72,1.,x);vec3 ice=vec3(.345,.69,.79);
  float contact=(1.-k)*step(.001,k); // liseré à l'intersection avec le décor
  float fade=smoothstep(1.,.9,x);float gl=pow(max(dot(reflect(-vV,normalize(N+(fn-.5)*.5)),uSunDir),0.),40.);
  c=ice*(fr*(.35+1.7*fn*fn)+.02+.30*cr*(.18+fr)*(.3+1.4*fn)*(1.+4.*crack)+.10*smoothstep(.55,.85,fn)*(.3+fr))*uEmis+uAmb*fn*.22*(.25+fr)+uSunCol*gl*.5+ice*contact*1.6;a=clamp(.04+fr*.35*fn+cr*.10,0.,.6);k=mix(k,1.,contact*.6)*step(.001,k);c*=grow*fade;a*=grow*fade;
 }else{float x=uAge/uLife,f=pow(1.-nv,5.)*(1.-x)*(1.-x)*(1.-x)*smoothstep(1.,.25,nv)*.28;c=(uAmb*1.2+vec3(.10))*f;a=f*.08;}
 gl_FragColor=vec4(c*k,a*k);}` });
  const list = []; for (let i = 0; i < n; i++) { const o = hidden(g, mk(), 4); o.userData.r = 1; list.push(o); } let k = 0;
  return { list, fire(p, r, life, mode) { const o = list[k = (k + 1) % n], u = o.material.uniforms; o.position.copy(p); o.userData.r = r; u.uAge.value = 0; u.uLife.value = life; u.uMode.value = mode; o.scale.setScalar(.01); o.visible = true; return o; }, update(dt) { for (const o of list) if (o.visible) { const u = o.material.uniforms; u.uAge.value += dt; const x = u.uAge.value / u.uLife.value; if (x >= 1) { o.visible = false; continue; } o.scale.setScalar(o.userData.r * (u.uMode.value < .5 ? 1 - Math.exp(-u.uAge.value * 14) : 1 - (1 - x) ** 3)); } }, clear() { for (const o of list) o.visible = false; } };
}
