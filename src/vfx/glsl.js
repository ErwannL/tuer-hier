// Fonctions GLSL partagées par les effets.
export const NOISE = /* glsl */`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
vec3 h13(float p){vec3 q=fract(vec3(p)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.)*.27+vn(p*4.1+3.)*.15+vn(p*8.3+1.)*.08;}
`;
/** Test de profondeur manuel, brouillard, éclairage bref : tout ce qui se dessine après l'occlusion ambiante. */
export const SOFT = /* glsl */`
uniform sampler2D uDepth;uniform vec2 uRes;uniform vec2 uClip;uniform float uSoft;
uniform vec3 uFogColor;uniform vec3 uFogP;
float linZ(float d){float z=d*2.-1.;return 2.*uClip.x*uClip.y/(uClip.y+uClip.x-z*(uClip.y-uClip.x));}
/** 1 = devant la scène, fondu sur range mètres. uSoft=0 : le test matériel suffit. */
float softDepth(float vz,float range){if(uSoft<.5)return 1.;float s=linZ(texture2D(uDepth,gl_FragCoord.xy/uRes).x);return clamp((s-vz)/range,0.,1.);}
float fogAmt(float vz){return uFogP.x<.5?0.:uFogP.x<1.5?smoothstep(uFogP.y,uFogP.z,vz):1.-exp(-uFogP.y*uFogP.y*vz*vz);}
`;
/** Trajectoire exacte avec frottement, ou rebonds sur un plan horizontal. Aucun calcul côté processeur. */
export const BALLISTIC = /* glsl */`
float gRest;
void ballistic(vec3 p0,vec3 v0,float g,float k,float fl,float e,float t,out vec3 p,out vec3 v){
  gRest=1e5;
  if(fl<-9e4){k=max(k,.02);float x=exp(-k*t);vec3 G=vec3(0,-g/k,0);v=G+(v0-G)*x;p=p0+G*t+(v0-G)*(1.-x)/k;return;}
  p=p0;v=v0;float acc=0.;if(p.y<fl)p.y=fl;
  for(int i=0;i<5;i++){
    float th=(v.y+sqrt(max(v.y*v.y+2.*g*(p.y-fl),0.)))/g;
    if(t-acc<th){float q=t-acc;p+=v*q-vec3(0,.5*g*q*q,0);v.y-=g*q;return;}
    p+=v*th;p.y=fl;v.y=(-(v.y-g*th))*e;v.xz*=.62;acc+=th;gRest=acc;
  }
  float q=t-acc;p.xz+=v.xz*(1.-exp(-9.*q))/9.;v=vec3(v.x,0,v.z)*exp(-9.*q);
}`;
/** Durée totale des rebonds, pour finir la rotation pile à l'arrêt. */
export const RESTTIME = /* glsl */`
float restTime(float h,float vy,float g,float e){float th=(vy+sqrt(max(vy*vy+2.*g*max(h,0.),0.)))/g,a=th,u=(g*th-vy)*e;for(int i=0;i<4;i++){a+=2.*u/g;u*=e;}return a;}
mat3 rotAxis(vec3 a,float t){float s=sin(t),c=cos(t),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.z*a.x-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s,o*a.z*a.x+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c);}
`;
