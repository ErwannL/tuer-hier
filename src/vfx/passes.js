// Passes de lumière et de temps : relevé des normales, occlusion et lumière rebondie en espace écran, ombres de contact, assemblage, anticrénelage temporel, bokeh.
import { NOISE } from './glsl.js';

/** Outils communs. uProj = (1/P00, 1/P11, P20, P21) : de l'écran à la caméra. Profondeur rangée en deux morceaux (quart de mètre + reste) dans des demi-flottants. */
export const OUTILS = /* glsl */`
uniform vec2 uClip;uniform vec4 uProj;
float lz(float d){float z=d*2.-1.;return 2.*uClip.x*uClip.y/(uClip.y+uClip.x-z*(uClip.y-uClip.x));}
vec3 vp(vec2 u,float z){return vec3((u*2.-1.+uProj.zw)*uProj.xy*z,-z);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec2 oct(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);return n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x<0.?-1.:1.,n.y<0.?-1.:1.);}
vec3 doct(vec2 e){vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x<0.?-1.:1.,n.y<0.?-1.:1.);return normalize(n);}
`;

/** Demi-résolution : normale (octaèdre) et profondeur. La normale vient du voisin le plus proche en profondeur, donc nette aux arêtes. */
export const GEO = /* glsl */`
varying vec2 vUv;uniform sampler2D tDepth;uniform vec2 uPx;
${OUTILS}
void main(){ivec2 p=ivec2(gl_FragCoord.xy)*2,m=textureSize(tDepth,0)-1;
#define Z(o) lz(texelFetch(tDepth,clamp(p+o,ivec2(0),m),0).x)
#define P(o,z) vp((vec2(p+o)+.5)*uPx,z)
 float z=Z(ivec2(0));if(z>1900.){gl_FragColor=vec4(0.,0.,2000.,0.);return;}
 float l=Z(ivec2(-1,0)),r=Z(ivec2(1,0)),b=Z(ivec2(0,-1)),t=Z(ivec2(0,1)),l2=Z(ivec2(-2,0)),r2=Z(ivec2(2,0)),b2=Z(ivec2(0,-2)),t2=Z(ivec2(0,2));vec3 c=P(ivec2(0),z);
 vec3 dx=abs(2.*l-l2-z)<abs(2.*r-r2-z)?c-P(ivec2(-1,0),l):P(ivec2(1,0),r)-c,dy=abs(2.*b-b2-z)<abs(2.*t-t2-z)?c-P(ivec2(0,-1),b):P(ivec2(0,1),t)-c;
 vec3 n=normalize(cross(dx,dy));float h=floor(z*4.)*.25;gl_FragColor=vec4(oct(n),h,z-h);}`;

/** Occlusion par secteurs visibles (32 bits par tranche) et première lumière rebondie : chaque secteur neuf rapporte la couleur de ce qui le bouche. Demi-résolution. rgb = lumière, a = visibilité. */
export const LUEUR = /* glsl */`
varying vec2 vUv;uniform sampler2D tGeo,tA;uniform float uRayon,uF,uAsp,uMaxL;
${OUTILS}
uint bits(float a,float b){uint i=uint(clamp(a,0.,1.)*32.),n=uint(ceil(clamp(b-a,0.,1.)*32.));return n==0u||i>31u?0u:(n>31u?0xffffffffu:((1u<<n)-1u))<<i;}
float compte(uint v){v=v-((v>>1u)&0x55555555u);v=(v&0x33333333u)+((v>>2u)&0x33333333u);return float((((v+(v>>4u))&0x0f0f0f0fu)*0x01010101u)>>24u);}
float ac(float x){float y=abs(x);float r=(-.156583*y+1.570796)*sqrt(max(1.-y,0.));return x>=0.?r:3.141593-r;}
void main(){vec4 g=texture2D(tGeo,vUv);float z=g.z+g.w;if(z>420.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
 vec3 P=vp(vUv,z),V=normalize(-P),N=doct(g.xy);P+=N*(.004+z*.0012);vec2 fc=gl_FragCoord.xy;float na=ign(fc+uF*5.588),nb=fract(ign(fc.yx*1.37+uF*3.17)+uF*.618);
 float R=uRayon*clamp(z*.12,.75,3.),rp=min(R/(z*uProj.y)*.5,.30),ep=.35+z*.012;vec3 gi=vec3(0.);float ao=0.;
 for(int s=0;s<TRANCHES;s++){float a=(float(s)+na)*3.141593/float(TRANCHES);vec2 w=vec2(cos(a),sin(a));vec3 D=vec3(w,0.),O=D-dot(D,V)*V,X=normalize(cross(D,V)),Q=N-X*dot(N,X);float q=length(Q),n=sign(dot(O,Q))*ac(clamp(dot(Q,V)/max(q,1e-4),-1.,1.));uint occ=0u;
  for(int c=0;c<2;c++){float sg=c==0?1.:-1.;for(int j=0;j<PAS;j++){float t=(float(j)+nb)/float(PAS);t=t*t+.012;vec2 u=vUv+w*sg*t*rp*vec2(1./uAsp,1.);if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)break;
    vec4 h=texture2D(tGeo,u);vec3 S=vp(u,h.z+h.w)-P;float L=length(S);vec3 d=S/max(L,1e-4);if(h.z>1900.)continue;float f=ac(dot(d,V)),k=ac(dot(normalize(S-V*ep),V));vec2 e=clamp((sg*-vec2(f,k)-n+1.570796)/3.141593,0.,1.);if(e.x>e.y)e=e.yx;e=smoothstep(0.,1.,e);
    float loin=smoothstep(R*1.6,R*.7,L);uint m=bits(e.x,mix(e.x,e.y,loin)),neuf=m&~occ;occ|=m;
    #ifdef GI
    if(neuf!=0u){vec3 l=min(texture2D(tA,u).rgb,vec3(uMaxL));if(l.r+l.g+l.b<1e4){vec3 M=doct(h.xy);gi+=l*compte(neuf)*.03125*smoothstep(-.1,.35,dot(M,-d))*max(dot(N,d),0.);}}
    #endif
  }}
  ao+=1.-compte(occ)*.03125;}
 gl_FragColor=vec4(gi/float(TRANCHES)*1.6,ao/float(TRANCHES));}`;

/** Lissage bilatéral séparable (profondeur et normale), pas écartés. */
export const LISSE = /* glsl */`
varying vec2 vUv;uniform sampler2D tA,tGeo;uniform vec2 uDir;
${OUTILS}
void main(){vec4 g=texture2D(tGeo,vUv),s=texture2D(tA,vUv);float z=g.z+g.w,W=1.;vec3 N=doct(g.xy);if(z>420.){gl_FragColor=s;return;}
 for(int i=-3;i<=3;i++){if(i==0)continue;vec2 u=vUv+uDir*float(i);vec4 h=texture2D(tGeo,u);float k=exp(-float(i*i)*.12)*exp(-abs(h.z+h.w-z)/(.04+z*.018)*1.4)*pow(max(dot(N,doct(h.xy)),0.),6.);s+=texture2D(tA,u)*k;W+=k;}
 gl_FragColor=s/W;}`;

/** Ombres de contact : petite marche vers le soleil dans la profondeur, pour ce que la carte d'ombre est trop grossière pour voir. Demi-résolution, bruit lissé par le temps. */
export const CONTACT = /* glsl */`
varying vec2 vUv;uniform sampler2D tGeo;uniform vec3 uSol;uniform float uF;
${OUTILS}
void main(){vec4 g=texture2D(tGeo,vUv);float z=g.z+g.w;vec3 N=doct(g.xy);float nl=dot(N,uSol);gl_FragColor=vec4(1.);if(z>70.||nl<.02)return;
 vec3 P=vp(vUv,z)+N*(.006+z*.0022);float L=.10+z*.022,j=ign(gl_FragCoord.xy+uF*5.588),o=0.;
 for(int i=0;i<PAS;i++){float t=(float(i)+j)/float(PAS);t*=t;vec3 S=P+uSol*L*t;vec2 u=(vec2(S.xy)/(-S.z*uProj.xy)-uProj.zw)*.5+.5;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)break;vec4 h=texture2D(tGeo,u);float e=-S.z-(h.z+h.w);if(e>.003+z*.0008&&e<.10+z*.02){o=1.-t*.6;break;}}
 gl_FragColor=vec4(1.-o*smoothstep(70.,40.,z)*smoothstep(.02,.15,nl));}`;

/** Assemblage : occlusion, lumière rebondie, ombres de contact, reflets, brume éclairée. Tout ce qui est en basse résolution est agrandi en suivant la profondeur. L'alpha repart de zéro : les particules y laissent leur trace pour l'anticrénelage. */
export const ASSEMBLE = /* glsl */`
varying vec2 vUv;uniform sampler2D tA,tDepth,tGeo,tGI,tContact,tVol,tMir;uniform vec2 uH,uQ;uniform float uAO,uGI,uCt,uVolOn,uMirOn;uniform vec3 uSunE,uSol;uniform vec2 uMirPx;
${OUTILS}
void main(){vec4 s=texture2D(tA,vUv);vec3 c=s.rgb;if(!(c.r+c.g+c.b<1e6))c=vec3(0.);float d=texture2D(tDepth,vUv).x,z=lz(d);
 if(uAO>0.&&z<420.){vec2 q=vUv/uH-.5,b=floor(q),f=q-b;vec4 g=vec4(0.);float ct=0.,W=0.;vec3 N=vec3(0.);
  for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1),u=(b+o+.5)*uH;vec4 h=texture2D(tGeo,u);vec2 e=mix(1.-f,f,o);float k=e.x*e.y/(.004+abs(h.z+h.w-z)/z);k+=1e-5;g+=texture2D(tGI,u)*k;
   #ifdef CT
   ct+=texture2D(tContact,u).r*k;
   #endif
   N+=doct(h.xy)*k;W+=k;}
  g/=W;N=normalize(N);float l=dot(c,vec3(.2126,.7152,.0722)),nl=max(dot(N,uSol),0.),E=dot(uSunE,vec3(.2126,.7152,.0722))*nl*.318,net=E>1e-4?smoothstep(.05,.22,l/E):0.; // part de soleil direct, d'après l'éclat attendu
  float ao=mix(1.,g.a,uAO);vec3 a=c/max(max(c.r,max(c.g,c.b)),1e-4);ao=mix(ao,1.,net*.65);
  vec3 alb=clamp(mix(vec3(dot(a,vec3(.333))),a,.8)*.42,0.,.6);vec3 m=max(vec3(ao),((vec3(ao)*(2.0404*alb-.3324)+(-4.7951*alb+.6417))*ao+(2.7552*alb+.6903))*ao); // la matière claire renvoie une partie de la lumière bouchée
  c=c*m+alb*g.rgb*uGI*uAO*(1.-.5*net);
  #ifdef CT
  float px=.013/(z*uProj.y*2.)/uH.y; // arêtes : le béton s'use et accroche la lumière sur les angles saillants, la crasse reste dans les creux
  if(px>.55){px=min(px,5.);vec2 e=uH*max(px,1.);vec4 a=texture2D(tGeo,vUv+vec2(e.x,0.)),b=texture2D(tGeo,vUv-vec2(e.x,0.)),t=texture2D(tGeo,vUv+vec2(0.,e.y)),u=texture2D(tGeo,vUv-vec2(0.,e.y));
   float q=doct(a.xy).x-doct(b.xy).x+doct(t.xy).y-doct(u.xy).y,s=abs(a.z+a.w+b.z+b.w-2.*z)+abs(t.z+t.w+u.z+u.w-2.*z);q*=smoothstep(.10,.03,s)*smoothstep(.55,1.1,px);c*=1.+clamp(q,-.8,.9)*(q>0.?.32:.30);}
  #endif
  #ifdef CT
  c*=mix(1.,mix(1.,ct/W,uCt*net),uAO);
  #endif
 }
 if(uMirOn>0.){float m=1.-s.a;if(m>.03){vec4 r=vec4(0.);float W=0.,e=mix(3.4,1.,m);for(int i=-3;i<=3;i++){float y=float(i),k=exp(-y*y*.16);r+=(texture2D(tMir,vUv+uMirPx*vec2(-.7,y*e))+texture2D(tMir,vUv+uMirPx*vec2(.7,y*e+.5)))*k;W+=2.*k;}r/=W;c=c*(1.-r.a)+r.rgb;}} // flou étiré à la verticale : sol rugueux
 if(uVolOn>0.){vec2 q=vUv/uQ-.5,b=floor(q),f=q-b;float W=0.;vec3 v=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1),u=(b+o+.5)*uQ,e=mix(1.-f,f,o);float k=e.x*e.y/(.03+abs(lz(texture2D(tDepth,u).x)-z)/z)+1e-5;v+=texture2D(tVol,u).rgb*k;W+=k;}c+=v/W*mix(.03,1.,min(1.,s.a));}
 gl_FragColor=vec4(c,0.);}`;

/** Corps en mouvement : capsules verticales (position, rayon ; déplacement depuis l'image d'avant, hauteur). Évite une passe de vitesse. */
export const MOBILES = /* glsl */`
uniform vec4 uMob[12],uMobV[12];uniform int uNM;
vec3 bouge(vec3 w,out float dedans){dedans=0.;vec3 v=vec3(0.);for(int i=0;i<uNM;i++){vec4 m=uMob[i],q=uMobV[i];vec3 d=w-m.xyz;d.y-=clamp(d.y,0.,q.w);if(dot(d,d)<m.w*m.w){dedans=1.;v=q.xyz;}}return v;}`;

/** Anticrénelage temporel et agrandissement : l'image tremble d'une fraction de pixel, on la recompose à la taille de sortie. Historique rogné à la variance locale (YCoCg), lecture bicubique. */
export const TEMPS = /* glsl */`
varying vec2 vUv;uniform sampler2D tA,tH,tDepth,tVm;uniform vec2 uIn,uOut,uJ;uniform mat4 uInvVP,uPrevVP,uVP;uniform float uK;
${MOBILES}
vec3 T(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 iT(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),2e-3);}
vec3 Y(vec3 c){return vec3(.25*c.r+.5*c.g+.25*c.b,.5*(c.r-c.b),-.25*c.r+.5*c.g-.25*c.b);}vec3 iY(vec3 c){return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);}
vec3 histoire(vec2 u){vec2 p=u*uOut,c=floor(p-.5)+.5,f=p-c,f2=f*f,f3=f2*f,a=-.5*f3+f2-.5*f,b=1.5*f3-2.5*f2+1.,d=-1.5*f3+2.*f2+.5*f,e=.5*f3-.5*f2,g=b+d,m=(c+d/g)/uOut,l=(c-1.)/uOut,r=(c+2.)/uOut;
 vec4 s=vec4(texture2D(tH,m).rgb,1.)*g.x*g.y+vec4(texture2D(tH,vec2(m.x,l.y)).rgb,1.)*g.x*a.y+vec4(texture2D(tH,vec2(l.x,m.y)).rgb,1.)*a.x*g.y+vec4(texture2D(tH,vec2(r.x,m.y)).rgb,1.)*e.x*g.y+vec4(texture2D(tH,vec2(m.x,r.y)).rgb,1.)*g.x*e.y;return max(s.rgb/s.a,0.);}
void main(){vec2 pos=vUv*uIn+uJ;ivec2 b=ivec2(floor(pos)),mx=ivec2(uIn)-1,bp=b;float sc=max(1.,uOut.x/uIn.x),W=0.,wm=0.,re=0.,dm=2.,vm=0.;vec3 S=vec3(0.),m1=vec3(0.),m2=vec3(0.),lo=vec3(9.),hi=vec3(0.);
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ivec2 p=clamp(b+ivec2(i,j),ivec2(0),mx);vec4 t=texelFetch(tA,p,0);vec3 c=t.rgb;if(!(c.r+c.g+c.b<1e6))c=vec3(0.);c=T(c);lo=min(lo,c);hi=max(hi,c);c=Y(c);vec2 d=(vec2(p)+.5-pos)*sc;float w=exp(-2.1*dot(d,d));S+=c*w;W+=w;wm=max(wm,w);m1+=c;m2+=c*c;re=max(re,t.a);
  if(abs(i)==abs(j)){float z=texelFetch(tDepth,p,0).x;if(z<dm){dm=z;bp=p;}vm=max(vm,step(texelFetch(tVm,p,0).x,.99999));}}
 vec3 cur=S/max(W,1e-4);m1/=9.;m2=sqrt(max(m2/9.-m1*m1,0.));
 vec2 uv=vUv;float dedans=0.,al=uK;
 if(vm<.5){vec4 q=uInvVP*vec4((vec2(bp)+.5)/uIn*2.-1.,dm*2.-1.,1.);vec3 w=q.xyz/q.w,v=bouge(w,dedans);vec4 c0=uVP*vec4(w,1.),c1=uPrevVP*vec4(w-v,1.);uv=vUv-(c0.xy/c0.w-c1.xy/c1.w)*.5;if(c1.w<=0.)uv=vec2(-1.);}
 float vit=length((uv-vUv)*uOut);al=mix(al,al*2.2,clamp(vit*.05,0.,1.));if(vm>.5){al=.34;re=0.;}if(dedans>.5)al=max(al,.22);
 al*=clamp(wm*1.6,.25,1.);al=max(al,smoothstep(0.,.4,re)*.72);if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.)))||uK>=1.)al=1.;
 vec3 h=Y(T(histoire(uv)));float gm=mix(1.35,.95,clamp(vit*.15,0.,1.));vec3 r=m2*gm+vec3(.0015),dl=h-m1,k=abs(dl/r);float mm=max(k.x,max(k.y,k.z));if(mm>1.)h=m1+dl/mm;
 gl_FragColor=vec4(iT(clamp(iY(mix(h,cur,al)),lo,hi)),1.);}`;

/** Bokeh, demi-résolution : disque de Vogel, le net ne bave pas sur le flou. rgb = image floue, a = part de flou. uDof = (distance nette, ouverture, flou lointain 0..1, arme). */
export const BOKEH = /* glsl */`
varying vec2 vUv;uniform sampler2D tA,tDepth,tVm;uniform vec4 uDof;uniform vec2 uOut;uniform float uF,uVmClip;
${OUTILS}
float coc(vec2 u){float v=texture2D(tVm,u).x;if(v<.99999){float n=.012,f=12.,z=2.*n*f/(f+n-(v*2.-1.)*(f-n));vec2 c=(u-.5)*vec2(uOut.x/uOut.y,1.);return uDof.w*smoothstep(.30,.10,z)*smoothstep(.18,.55,length(c));}
 float z=lz(texture2D(tDepth,u).x),k=(z-uDof.x)/z;return clamp(k<0.?-k*uDof.y:k*uDof.y*uDof.z,0.,1.);}
void main(){float R=uOut.y*.014,c0=coc(vUv),j=ign(gl_FragCoord.xy+uF*5.588)*6.2832;vec3 s=min(texture2D(tA,vUv).rgb,vec3(30.));float W=1.,m=c0;
 for(int i=0;i<PAS;i++){float r=sqrt((float(i)+.5)/float(PAS)),a=float(i)*2.399963+j;vec2 u=vUv+vec2(cos(a),sin(a))*r*R/uOut;float c=coc(u),w=smoothstep(r-.12,r+.12,c);vec3 t=min(texture2D(tA,u).rgb,vec3(30.));s+=t*w;W+=w;m=max(m,c*w);}
 gl_FragColor=vec4(s/W,m);}`;
