import * as THREE from 'three';
import { NOISE, SOFT } from './glsl.js';

/**
 * Ondes projetées sur le décor : le front épouse sols, murs et caisses, car il est tracé d'après la profondeur de l'image.
 * genre 0 : temps (cadran gradué dont l'aiguille recule) ; 1 : cible (fêlures) ; 2 : souffle d'explosion ; 3 : pouls du Noyau.
 */
export function createOndes(U, n) {
  const g = new THREE.IcosahedronGeometry(1, 2);
  const mk = () => new THREE.ShaderMaterial({ uniforms: { ...U, uC: { value: new THREE.Vector3() }, uR: { value: 1 }, uW: { value: .3 }, uK: { value: 0 }, uAge: { value: 0 }, uDial: { value: 0 }, uMode: { value: 0 }, uCol: { value: new THREE.Vector3(1, 1, 1) } },
    transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec3 vW;varying float vZ;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vZ=-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: /* glsl */`uniform vec3 uC,uCol;uniform float uR,uW,uK,uAge,uDial,uMode,uEmis;varying vec3 vW;varying float vZ;${NOISE}${SOFT}
float trait(float d,float w,float px){return (1.-smoothstep(w,w+px*1.6,abs(d)))*min(1.,w/px+.35);}
void main(){
  if(uSoft<.5)discard;float s=linZ(texture2D(uDepth,gl_FragCoord.xy/uRes).x);if(s>uClip.y*.8)discard;
  vec3 P=cameraPosition+(vW-cameraPosition)*(s/vZ),q=P-uC;float d=length(q),x=d-uR,px=s*.0013+.001;if(x>uW*3.)discard;
  float ar=max(min(uW,.05+s*.022),px*2.),front=exp(-x*x/(ar*ar)),dans=step(x,0.),tail=dans*exp(x/(uW*9.)),c=0.,a=0.;
  float r=length(q.xz),an=atan(q.z,q.x)/6.28318+.5;
  if(uMode<.5||uMode>2.5){ // temps : front fin, ondes stationnaires, givre
    float n=vn(P.xz*2.3+P.y*1.7);n=n*.7+.3*vn(P.xz*9.+P.y*7.);c=front*(.10+.95*smoothstep(.34,.86,n))+tail*(.03+.20*pow(.5+.5*cos(x*(uMode>2.5?1.6:7.)),18.))*smoothstep(.35,.9,n);
  }else if(uMode<1.5){ // cible : la nappe se fend en rayons
    float k=vn(vec2(an*64.,3.))+.5*vn(vec2(an*170.,d*.8+uAge)),f=smoothstep(.98,1.16,k);c=front*(.7+f*1.6)+tail*(f*1.1+.05);
  }else{float n=vn(P.xz*1.1);c=front*(.5+n*.5);a=front*.10;} // souffle : une vague d'air clair, sans lumière propre
  if(uDial>0.&&r<uDial*1.06){
    vec3 nn=normalize(cross(dFdx(P),dFdy(P)));float plat=smoothstep(.75,.93,abs(nn.y))*smoothstep(1.3,.9,abs(q.y)),z=0.,sens=an-(-uAge*.55); // l'aiguille recule
    z+=trait(r-uDial,.012,px)+.7*trait(r-uDial*.93,.005,px)+.6*trait(r-uDial*.55,.006,px);
    float t60=(fract(an*60.+.5)-.5)/60.*6.28318*r,t12=(fract(an*12.+.5)-.5)/12.*6.28318*r;
    z+=trait(t60,.006,px)*step(uDial*.93,r)*step(r,uDial)+1.4*trait(t12,.012,px)*step(uDial*.82,r)*step(r,uDial);
    float w=fract(sens);z+=pow(1.-w,9.)*.34*step(r,uDial*.93)+1.5*trait(min(w,1.-w)*6.28318*r,.014,px)*step(r,uDial*.93);
    float arc=step(fract(an*3.+uAge*.4),.62);z+=arc*1.2*trait(r-uDial*.70,.018,px);
    c+=z*plat*smoothstep(0.,.12,uR/uDial-r/uDial+.02)*.62;
  }
  vec3 o=uCol*c*uK*uEmis;if(uMode>1.5&&uMode<2.5)o=uAmb2()*c*uK;
  float f=1.-fogAmt(s);gl_FragColor=vec4(o*f,a*uK*f);
}`.replace('uAmb2()', '(uAmb*1.6+uSunCol*.10+.02)').replace('uniform vec3 uC,uCol;', 'uniform vec3 uC,uCol,uAmb,uSunCol;') });
  const list = []; for (let i = 0; i < n; i++) { const o = new THREE.Mesh(g, mk()); o.visible = false; o.renderOrder = 0; o.userData = { r: 1, life: 1, k: 1, inv: false, pow: 1.5, wait: 0 }; list.push(o); }
  function place(o) { const u = o.material.uniforms, d = o.userData, x = Math.max(0, u.uAge.value) / d.life, e = d.inv ? (1 - x) ** 1.6 : 1 - (1 - x) ** 2.4; u.uR.value = d.r * e; u.uK.value = u.uAge.value < 0 ? 0 : d.k * (d.inv ? Math.min(1, x * 5) * (1 - x ** 6) : (1 - x) ** d.pow); o.scale.setScalar((Math.max(u.uR.value, u.uDial.value) + u.uW.value * 3) * 1.12); }
  return { list,
    /** r : portée, w : épaisseur, life : durée, mode : genre, dial : rayon du cadran, inv : l'onde revient vers le centre, wait : retard. */
    fire(p, { r = 10, w = .25, life = .8, k = 1, col, mode = 0, dial = 0, inv = false, pow = 1.5, wait = 0 }) {
      let o = list[0], m = -1; for (const q of list) { const v = q.visible ? q.material.uniforms.uAge.value / q.userData.life : 9; if (v > m) { m = v; o = q; } }
      const u = o.material.uniforms, d = o.userData; u.uC.value.copy(p); u.uW.value = w; u.uMode.value = mode; u.uDial.value = dial; u.uAge.value = -wait; if (col) u.uCol.value.set(col[0], col[1], col[2]); d.r = r; d.life = life; d.k = k; d.inv = inv; d.pow = pow; o.position.copy(p); place(o); o.visible = true;
    },
    update(dt) { for (const o of list) if (o.visible) { const u = o.material.uniforms.uAge; u.value += dt; if (u.value >= o.userData.life) o.visible = false; else place(o); } },
    clear() { for (const o of list) o.visible = false; } };
}
