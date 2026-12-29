import { NOISE } from './glsl.js'; import { MOBILES } from './passes.js';
export const FS_VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
/** Passe principale : l'exposition mesurée est lue une fois par sommet. */
export const EXP_VERT = 'varying vec2 vUv;varying float vAuto;uniform sampler2D tExpo;void main(){vUv=uv;vAuto=texture2D(tExpo,vec2(.5)).r;gl_Position=vec4(position.xy,0.,1.);}';
export const COPY = 'varying vec2 vUv;uniform sampler2D tA;void main(){gl_FragColor=vec4(texture2D(tA,vUv).rgb,1.);}';

/** Lumière diffusée : marche dans les deux cascades de la carte d'ombre du soleil, halo des lampes proches (intégrale exacte le long du rayon) et rayons radiaux autour du disque visible. Quart de résolution, bruit lissé par le temps. */
export const VOLUME = /* glsl */`
varying vec2 vUv;uniform sampler2D tDepth;uniform mat4 uInvVP,uShadowM[2];uniform vec4 uCasc[2],uLampP[8],uLampC[8];uniform vec3 uCam,uAv,uSunDir,uSunCol;uniform vec4 uSunUv;uniform vec3 uVol;uniform float uSeed,uBaseY,uT;
#ifdef SHADOW
#ifdef SHADOW_CMP
uniform highp sampler2DShadow tShadow;
#else
uniform sampler2D tShadow;
#endif
float lit(vec3 p){float z=dot(p-uCam,uAv);if(z>=uCasc[1].y)return .8;vec4 c=(z<uCasc[0].y?uShadowM[0]:uShadowM[1])*vec4(p,1.);c.xyz/=c.w;if(any(lessThan(c.xyz,vec3(0.)))||any(greaterThan(c.xyz,vec3(1.))))return 1.;
#ifdef SHADOW_CMP
 return texture(tShadow,c.xyz);
#else
 return step(c.z,texture2D(tShadow,c.xy).x);
#endif
}
#endif
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
#ifdef BANCS
float bancs(vec3 p){vec2 q=p.xz*.052+vec2(uT*.045,uT*.02);float a=sin(q.x+1.7*sin(q.y*.83+p.y*.11))*sin(q.y*1.13+1.3*sin(q.x*.71-uT*.03)),b=sin(q.x*2.9+p.y*.34+uT*.07)*sin(q.y*3.3-p.y*.21);return .35+1.3*smoothstep(-.55,.75,a+.45*b);}
#else
#define bancs(p) 1.
#endif
void main(){
  float d=texture2D(tDepth,vUv).x;vec4 w=uInvVP*vec4(vUv*2.-1.,d*2.-1.,1.);vec3 r=w.xyz/w.w-uCam;float L=length(r);r/=L;
  float mu=dot(r,uSunDir),g=.72,ph=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*.08+.03;float j=ign(gl_FragCoord.xy+uSeed*5.588);vec3 c=vec3(0.);
  #ifdef SHADOW
  float M=min(L,120.),acc=0.,prev=0.;
  for(int i=0;i<STEPS;i++){float t=(float(i)+j)/float(STEPS);t=t*t*M;vec3 p=uCam+r*t;float rho=uVol.x*exp(-max(p.y-uBaseY,0.)*.035)*bancs(p);acc+=rho*lit(p)*(t-prev)*exp(-t*uVol.x*.8);prev=t;}
  c+=uSunCol*acc*ph;
  #endif
  for(int i=0;i<8;i++){vec4 l=uLampC[i];if(l.a<=0.)continue;vec3 q=uLampP[i].xyz-uCam;float b=dot(q,r),h=sqrt(max(dot(q,q)-b*b,.02)),R=uLampP[i].w;if(h>R)continue;float e=1.-h/R;c+=l.rgb*uVol.z*(atan((min(L,60.)-b)/h)+atan(b/h))/h*e*e;}
  if(uSunUv.z>0.){vec2 dl=(uSunUv.xy-vUv)/14.;vec2 u=vUv+dl*j;float s=0.,wt=1.;for(int i=0;i<14;i++){float k=step(.99999,texture2D(tDepth,clamp(u,0.,1.)).x);vec2 q=(u-uSunUv.xy)*vec2(uSunUv.w,1.);s+=k*wt*exp(-dot(q,q)*14.);wt*=.93;u+=dl;}c+=uSunCol*s*uVol.y*uSunUv.z*.045;}
  gl_FragColor=vec4(min(c,vec3(8.)),1.);
}`;

/** Reflets en espace écran des sols mouillés, demi-résolution. 1 - alpha de la scène = part de miroir écrite par le sol. Sortie prémultipliée. */
export const MIRROR = /* glsl */`
varying vec2 vUv;uniform sampler2D tA,tDepth;uniform mat4 uInvVP,uVP;uniform vec3 uCam;uniform vec2 uClip;uniform float uSeed,uT;
${NOISE}
float lz(float d){float z=d*2.-1.;return 2.*uClip.x*uClip.y/(uClip.y+uClip.x-z*(uClip.y-uClip.x));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
  gl_FragColor=vec4(0.);float m=1.-texture2D(tA,vUv).a;if(m<.03)return;float d=texture2D(tDepth,vUv).x;if(d>.99999)return;
  vec4 q=uInvVP*vec4(vUv*2.-1.,d*2.-1.,1.);vec3 p=q.xyz/q.w,V=p-uCam;float L=length(V);V/=L;float j=ign(gl_FragCoord.xy+uSeed*5.588);
  vec2 w=vec2(vn(p.xz*5.+uT*1.7),vn(p.zx*5.-uT*1.5+9.))-.5;vec3 N=normalize(vec3(w.x*.05,1.,w.y*.05)+vec3(j-.5,0.,fract(j*7.31)-.5)*.10*(1.-m));
  vec3 R=reflect(V,N);R.y=max(R.y,.015);float F=.05+.95*pow(1.-clamp(dot(-V,N),0.,1.),3.2);
  vec4 a=uVP*vec4(p+vec3(0.,.015+L*.0008,0.),1.),b=uVP*vec4(R,0.);float k=pow(420.,1./float(STEPS)),t=.16*mix(1.,k,j),t0=0.;vec2 uv=vUv;float ok=0.;
  for(int i=0;i<STEPS;i++){vec4 c=a+b*t;if(c.w<=.05)break;uv=c.xy/c.w*.5+.5;if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)break;float z=lz(texture2D(tDepth,uv).x),e=c.w-z;
    if(e>0.){if(e<max(.35,(t-t0)*1.4)){float lo=t0,hi=t;for(int n=0;n<5;n++){float x=.5*(lo+hi);vec4 g=a+b*x;vec2 u=g.xy/g.w*.5+.5;if(g.w>lz(texture2D(tDepth,u).x)){hi=x;uv=u;}else lo=x;}ok=1.;}break;}
    t0=t;t*=k;}
  if(ok<.5)return;vec2 ed=smoothstep(vec2(0.),vec2(.10,.12),min(uv,1.-uv));ok*=ed.x*ed.y*(1.-smoothstep(40.,65.,t));
  vec3 c=min(texture2D(tA,uv).rgb,vec3(24.));if(!(c.r+c.g+c.b<1e4))return;float o=ok*F*m;gl_FragColor=vec4(c*o,o);
}`;
/** Œil : luminance moyenne (logarithme, centre pondéré) lue dans le plus petit étage du halo, puis adaptation lente. Un seul pixel. */
export const EXPO = /* glsl */`
varying vec2 vUv;uniform sampler2D tA,tB;uniform vec4 uEye;uniform float uRate;
void main(){vec2 av=texture2D(tB,vec2(.5)).rg;bool saute=uRate>=1.||!(av.g>0.);float s=0.,W=0.;vec2 bo=saute?vec2(.0005,6.):vec2(max(av.g*.05,.0005),min(av.g*9.,6.)); // un éclair de tir ou un néon proche ne ferme pas l'œil
 for(int j=0;j<4;j++)for(int i=0;i<5;i++){vec2 u=(vec2(i,j)+.5)/vec2(5.,4.);vec2 d=u-vec2(.5,.45);float k=exp(-dot(d,d)*3.);s+=k*log(clamp(dot(texture2D(tA,u).rgb,vec3(.2126,.7152,.0722)),bo.x,bo.y));W+=k;}
 float a=exp(s/W),g=clamp(pow(uEye.x/a,uEye.y),uEye.z,uEye.w);
 if(!saute){float r=log2(g/max(av.r,.01));r=sign(r)*max(abs(r)-.05,0.);g=av.r*exp2(r*clamp(uRate*(r<0.?1.35:.8),0.,1.));a=mix(av.g,a,clamp(uRate*3.,0.,1.));} // petite zone morte : il ne respire pas à chaque pas ; il se ferme plus vite qu'il ne s'ouvre
 gl_FragColor=vec4(g,a,0.,1.);}`;

export const DOWN = /* glsl */`
varying vec2 vUv;uniform sampler2D tA;uniform vec2 uPx;
vec3 s(vec2 o){vec3 c=texture2D(tA,vUv+o*uPx).rgb;
#ifdef FIRST
c=clamp(c,0.,80.);if(!(c.r+c.g+c.b<1e4))c=vec3(0.);
#endif
return c;}
float k(vec3 c){return 1./(1.+max(c.r,max(c.g,c.b)));}
void main(){vec3 a=s(vec2(-1,-1)),b=s(vec2(1,-1)),c=s(vec2(-1,1)),d=s(vec2(1,1)),e=s(vec2(0)),n=s(vec2(0,2)),o=s(vec2(0,-2)),p=s(vec2(2,0)),q=s(vec2(-2,0));
#ifdef FIRST
float ka=k(a),kb=k(b),kc=k(c),kd=k(d),ke=k(e);gl_FragColor=vec4((a*ka+b*kb+c*kc+d*kd+e*ke)/(ka+kb+kc+kd+ke),1.);
#else
gl_FragColor=vec4((a+b+c+d)*.16+e*.16+(n+o+p+q)*.05,1.);
#endif
}`;
export const UP = /* glsl */`
varying vec2 vUv;uniform sampler2D tA,tB;uniform vec2 uPx;uniform float uMix;
void main(){vec3 c=texture2D(tA,vUv).rgb*4.;vec2 o=uPx;c+=(texture2D(tA,vUv+vec2(o.x,0)).rgb+texture2D(tA,vUv-vec2(o.x,0)).rgb+texture2D(tA,vUv+vec2(0,o.y)).rgb+texture2D(tA,vUv-vec2(0,o.y)).rgb)*2.;c+=texture2D(tA,vUv+o).rgb+texture2D(tA,vUv-o).rgb+texture2D(tA,vUv+vec2(o.x,-o.y)).rgb+texture2D(tA,vUv+vec2(-o.x,o.y)).rgb;gl_FragColor=vec4(mix(texture2D(tB,vUv).rgb,c/16.,uMix),1.);}`;

/** Passe principale : distorsions, flou de mouvement, aberration, bloom, volumétrie, états du joueur, étalonnage, AgX. */
export const UBER = /* glsl */`
varying vec2 vUv;varying float vAuto;uniform sampler2D tScene,tDepth,tVmDepth,tBloom,tFlou;uniform vec2 uRes;uniform float uAsp,uT,uExp;uniform mat4 uInvVP,uPrevVP;
uniform float uMB,uBloom,uCA,uFlouOn;uniform vec4 uShock[6];uniform vec2 uShockW[6];uniform vec4 uHeat[4];uniform vec4 uFrac;uniform float uFracAge;
uniform float uHealth,uFocus,uSpeed,uGlitch,uRewind,uScope,uDanger,uHush,uSoftFx;
uniform vec3 uLift,uGamma,uGain,uTint;uniform vec2 uSat;uniform float uVig,uLocal;
${MOBILES}
${NOISE}
vec3 agxC(vec3 x){vec3 a=x*x,b=a*a;return 15.5*b*a-40.14*b*x+31.96*b-6.868*a*x+.4298*a+.1191*x-.00232;}
/** AgX (Troy Sobotka), matrices Rec.2020 comme three.js, avec un léger renfort de contraste et de saturation. */
vec3 agx(vec3 c){
  const mat3 S=mat3(vec3(.6274,.0691,.0164),vec3(.3293,.9195,.0880),vec3(.0433,.0113,.8956));
  const mat3 T=mat3(vec3(1.6605,-.1246,-.0182),vec3(-.5876,1.1329,-.1006),vec3(-.0728,-.0083,1.1187));
  const mat3 I=mat3(vec3(.856627153315983,.137318972929847,.11189821299995),vec3(.0951212405381588,.761241990602591,.0767994186031903),vec3(.0482516061458583,.101439036467562,.811302368396859));
  const mat3 O=mat3(vec3(1.1271005818144368,-.1413297634984383,-.14132976349843826),vec3(-.11060664309660323,1.157823702216272,-.11060664309660294),vec3(-.016493938717834573,-.016493938717834257,1.2519364065950405));
  c=I*(S*c);c=clamp((log2(max(c,1e-10))+12.47393)/(4.026069+12.47393),0.,1.);c=agxC(c);
  float l=dot(c,vec3(.2126,.7152,.0722));c=pow(max(c,0.),vec3(1.12));c=l+(c-l)*1.24; // contraste et couleur rendus avec mesure
  c=O*c;c=pow(max(c,0.),vec3(2.2));return clamp(T*c,0.,1.);}
vec3 oetf(vec3 c){return mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));}
void main(){
  vec2 uv=vUv,asp=vec2(uAsp,1.);vec2 cc=(uv-.5)*asp;float rr=dot(cc,cc);float vm=step(texture2D(tVmDepth,uv).x,.99999);
  float ca=uCA*rr*(1.+uSpeed*2.+uHealth*3.+uFocus*2.+uHush*1.5);vec3 addc=vec3(0.);float dark=1.;
  if(uRewind>0.){float ln=uv.y*uRes.y*.5,tr=fract(uv.y*.7+uT*1.9),band=smoothstep(.0,.06,tr)*smoothstep(.2,.08,tr);
    uv.x+=uRewind*((vn(vec2(uv.y*220.,uT*31.))-.5)*.006+band*(.035+.06*(vn(vec2(uv.y*60.,uT*47.))-.5))+(vn(vec2(uv.y*5.,uT*6.))-.5)*.012);
    addc+=uRewind*band*step(.62,h12(vec2(floor(uv.x*uRes.x/9.),floor(ln)+floor(uT*60.))))*vec3(.35,.44,.47);ca+=.006*uRewind;}
  float gl=uGlitch;if(gl>0.){float s=floor(uT*17.);for(int i=0;i<3;i++){float f=float(i)+1.;vec2 b=floor(uv*vec2(3.*f,11.*f)+h11(s+f)*9.);float h=h12(b+s*f*1.7);if(h>1.-gl*.30/f){uv.x+=(h11(h*99.)-.5)*.13*gl;addc+=vec3(.05,.13,.16)*gl*h11(h*31.);}}ca+=gl*.010;}
  for(int i=0;i<6;i++){vec4 s=uShock[i];if(s.w==0.)continue;vec2 d=(uv-s.xy)*asp;float l=length(d),w=uShockW[i].x,x=(l-s.z)/w;float ring=exp(-x*x)*s.w;uv-=d/max(l,1e-4)/asp*ring*x*.036;ca+=ring*.006;addc+=ring*uShockW[i].y*.03;}
  for(int i=0;i<4;i++){vec4 s=uHeat[i];if(s.w==0.)continue;vec2 d=(uv-s.xy)*asp/s.z;float m=exp(-dot(d,d)*1.6)*s.w;if(m>.01)uv+=(vec2(vn(uv*vec2(48.,30.)*asp-vec2(0.,uT*2.6)),vn(uv*vec2(40.,34.)*asp+vec2(9.,-uT*3.1)))-.5)*m*.011;}
  if(uFrac.w>0.){ // espace fissuré : chaque facette voit la scène légèrement décalée
    vec2 d=(uv-uFrac.xy)*asp/uFrac.z;float l=length(d);if(l<1.3){float an=atan(d.y,d.x);vec2 p=vec2(an*2.55,log(l+.05)*1.05+an*.35*sin(an*2.)*.3);vec2 n=floor(p),f=fract(p);float d1=9.,d2=9.;vec2 id=vec2(0.);
      for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),c=n+g;c.x=mod(c.x+8.01,16.02);vec2 o=h22(floor(c)+3.),r=g+o*.86-f;float q=dot(r,r);if(q<d1){d2=d1;d1=q;id=o;}else d2=min(d2,q);}
      float grow=smoothstep(l-.08,l+.02,uFracAge*7.),m=grow*uFrac.w*smoothstep(1.3,.55,l+id.x*.35);float e=(sqrt(d2)-sqrt(d1))*l;float wl=.010+.014*(1.-l);float br=vn(uv*asp*13.+id*3.);wl*=.25+1.3*br*br+.5*(1.-l);float cr=smoothstep(wl,wl*.2,e)*m*smoothstep(.22,.48,br+.35*(1.-l));
      uv+=(id-.5)*.05*m*uFrac.z*2.;addc+=(vec3(1.,.20,.02)*2.0+vec3(1.,.5,.2)*smoothstep(.45,.0,l)*1.6)*cr*uSoftFx+vec3(1.,.20,.02)*exp(-e*45.)*m*.09;dark*=1.-.35*m*id.y;ca+=m*.004;}}
  if(uScope>0.){float r=length(cc);uv=mix(uv,.5+(uv-.5)*(1.-.035*uScope*smoothstep(.2,.47,r)*r*2.),1.);float ed=smoothstep(.435,.462,r);dark*=1.-uScope*ed;ca+=uScope*.010*smoothstep(.28,.46,r);addc+=uScope*vec3(.10,.16,.18)*exp(-pow((r-.438)*140.,2.));}
  uv=clamp(uv,.0005,.9995);
  vec2 vel=vec2(0.);
  if(uMB>0.&&vm<.5){float d=texture2D(tDepth,uv).x;vec4 w=uInvVP*vec4(uv*2.-1.,d*2.-1.,1.);vec3 wp=w.xyz/w.w;float dd;wp-=bouge(wp,dd);vec4 q=uPrevVP*vec4(wp,1.);if(q.w>0.){vel=(uv-(q.xy/q.w*.5+.5))*uMB;float l=length(vel);vel*=min(1.,.032/max(l,1e-5));}}
  vec2 rad=(uv-.5);vel+=rad*(uSpeed*.075*smoothstep(.10,.75,length(cc))+uRewind*.05*rr)*(1.-vm);vec2 cad=rad*ca*2.;
  vec3 c;
  #if TAPS>1
  if(length((vel+cad)*uRes)>.8){vec3 ws=vec3(0.);c=vec3(0.);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uT*7.);
    for(int i=0;i<TAPS;i++){float x=(float(i)+j)/float(TAPS)-.5;vec3 w=vec3(max(.0,.5-x*1.6),1.-abs(x)*1.2,max(0.,.5+x*1.6));c+=texture2D(tScene,uv+(vel+cad)*x).rgb*w;ws+=w;}c/=ws;}
  else c=texture2D(tScene,uv).rgb;
  #else
  c=vec3(texture2D(tScene,uv-cad*.5).r,texture2D(tScene,uv).g,texture2D(tScene,uv+cad*.5).b);
  #endif
  if(uFlouOn>0.){vec4 f=texture2D(tFlou,uv);c=mix(c,f.rgb,smoothstep(.04,.45,f.a)*uFlouOn);}
  if(!(c.r+c.g+c.b<1e6))c=vec3(0.);
  vec3 bl=texture2D(tBloom,uv).rgb;c=mix(c,bl,uBloom*(1.+uFocus*.4+uHush*.6));
  #if TAPS>5
  {float lb=dot(bl,vec3(.3,.5,.2))*uExp*vAuto;if(lb>.45){vec2 g=vUv*asp*7.,n=floor(g),o=h22(n+3.);float r=.08+.30*o.x*o.y,e=length(fract(g)-.5-(o-.5)*.45);float di=smoothstep(r,r*.55,e)*step(.55,h12(n+9.))*.7;g=vUv*asp*23.+4.;n=floor(g);o=h22(n);di+=smoothstep(.16*o.x+.03,.0,length(fract(g)-.5-(o-.5)*.6))*step(.7,o.y)*.6;di+=vn(vUv*asp*vec2(5.,2.)+vn(vUv*asp*9.)*2.)*.30;c+=bl*di*smoothstep(.45,3.,lb)*.10;}} // poussière sur l'objectif, seulement face à une lumière forte
  #endif
  #if TAPS>5
  {vec3 h=max(bl-c,0.);c+=h*vec3(.050,.014,.004)*smoothstep(.35,2.2,dot(bl,vec3(.3,.5,.2))*uExp*vAuto);} // halo de pellicule : la lumière forte rougit à son bord
  #endif
  c+=addc*.8/max(uExp,.05)*.7;
  // étalonnage en lumière linéaire, avant la courbe
  c*=uExp*vAuto*uTint;float lu=dot(c,vec3(.2126,.7152,.0722));
  float sat=1.-.74*uFocus-.55*uHealth-.45*uHush-.65*uRewind;vec3 g=mix(vec3(lu),c,sat*uSat.x);
  #if TAPS>5
  g*=clamp(pow((dot(bl,vec3(.2126,.7152,.0722))*uExp*vAuto+.02)/.17,-uLocal),.84,1.55); // exposition locale : l'ombre d'une porte garde sa matière, le ciel et la neige gardent leur dessin
  #endif
  g=mix(g,g*vec3(.62,.93,1.30),clamp(uFocus*.9+uRewind*.9+gl*.35,0.,1.));g=max(g,0.);
  g=.18*pow(g/.18+1e-5,vec3(uSat.y+.10*uFocus+.14*uHush+.1*uHealth));
  float v=1.-uVig*smoothstep(.12,1.05,rr*1.25);v*=1.-uFocus*.55*smoothstep(.12,.8,rr);v*=1.-uHush*.45*smoothstep(.05,.8,rr);g*=v*dark;
  if(uHealth>0.){float pulse=.75+.25*sin(uT*7.5)*uSoftFx;float n=fbm(cc*5.+vec2(0.,uT*.05));float m=smoothstep(.42-.32*uHealth,.80,length(cc)*1.02+(n-.5)*.42)*uHealth*pulse;g=mix(g,vec3(.045,.002,.001)*(.5+n)+g*vec3(.16,.012,.010),clamp(m*1.35,0.,.96));}
  if(uDanger>0.){float pu=mix(.8,.55+.45*pow(.5+.5*sin(uT*5.2),2.),uSoftFx);float n=fbm(vec2(atan(cc.y,cc.x)*3.,length(cc)*4.-uT*1.4));float m=smoothstep(.46,1.05,length(cc)+(n-.5)*.24)*uDanger*pu;g=mix(g,g*vec3(.9,.16,.05)+vec3(.62,.055,.004),clamp(m*.72,0.,.85));}
  if(uSpeed>0.){float an=atan(cc.y,cc.x)/6.2832,l=length(cc),s=0.;for(int i=0;i<2;i++){float K=90.+80.*float(i),a=an*K,id=floor(a),h=h12(vec2(mod(id,K),floor(uT*22.)+float(i)*7.));float w=.5-abs(fract(a)-.5);s+=step(.80,h)*smoothstep(.0,.35,w*l)*smoothstep(.42+.5*fract(h*37.),1.0,l);}g+=vec3(.75,.9,1.)*s*uSpeed*.16*(1.-vm);}
  vec3 t=agx(g);t=pow(max(t*uGain+uLift*(1.-t),0.),uGamma);
  if(uRewind>0.)t*=1.-uRewind*(.16+.10*sin(vUv.y*uRes.y*3.14159*.5));
  t=oetf(clamp(t,0.,1.));
  #if TAPS>1
  {vec2 q=gl_FragCoord.xy+mod(floor(uT*60.),64.)*5.588;t+=(fract(52.9829189*fract(dot(q,vec2(.06711056,.00583715))))-.5)/255.;} // l'image passe ici en 8 bits : une demi-marche de bruit, sinon le ciel et la brume font des bandes
  #endif
  gl_FragColor=vec4(t,dot(t,vec3(.299,.587,.114)));
}`;

/** Passe d'affichage à la résolution de l'écran : netteté adaptative (CAS), FXAA en qualité basse, image d'encre, éclat, grain. */
export const PRESENT = /* glsl */`
varying vec2 vUv;uniform sampler2D tA,tDepth,tBloom,tMask;uniform vec2 uPx,uClip,uScreen;uniform float uSharp,uAsp,uSeed,uGrain;uniform vec4 uFlash;
uniform float uInk,uInkMix,uInkK,uInkSeed,uHasMask;uniform vec2 uInkC;
${NOISE}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
float lz(float d){float z=d*2.-1.;return 2.*uClip.x*uClip.y/(uClip.y+uClip.x-z*(uClip.y-uClip.x));}
#ifdef FXAA
vec3 base(vec2 u){vec2 p=uPx;vec3 m=texture2D(tA,u).rgb;float M=lum(m),a=lum(texture2D(tA,u+vec2(-1,-1)*p).rgb),b=lum(texture2D(tA,u+vec2(1,-1)*p).rgb),c=lum(texture2D(tA,u+vec2(-1,1)*p).rgb),d=lum(texture2D(tA,u+vec2(1,1)*p).rgb);
 float lo=min(M,min(min(a,b),min(c,d))),hi=max(M,max(max(a,b),max(c,d)));if(hi-lo<max(.04,hi*.12))return m;vec2 r=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float q=max((a+b+c+d)*.03125,.0078);r=clamp(r/(min(abs(r.x),abs(r.y))+q),-8.,8.)*p;
 vec3 A=.5*(texture2D(tA,u-r*.1667).rgb+texture2D(tA,u+r*.1667).rgb),B=A*.5+.25*(texture2D(tA,u-r*.5).rgb+texture2D(tA,u+r*.5).rgb);float l=lum(B);return l<lo||l>hi?A:B;}
#else
vec3 base(vec2 u){vec3 e=texture2D(tA,u).rgb,b=texture2D(tA,u-vec2(0,uPx.y)).rgb,d=texture2D(tA,u-vec2(uPx.x,0)).rgb,f=texture2D(tA,u+vec2(uPx.x,0)).rgb,h=texture2D(tA,u+vec2(0,uPx.y)).rgb;
 vec3 lo=min(e,min(min(b,d),min(f,h))),hi=max(e,max(max(b,d),max(f,h)));vec3 w=-sqrt(clamp(min(lo,1.-hi)/max(hi,.004),0.,1.))*uSharp;return clamp((e+(b+d+f+h)*w)/(1.+4.*w),0.,1.);}
#endif
/** Planche d'encre : silhouettes, contours, hachures, trame, lignes de force. Renvoie 1 = papier, 0 = encre. */
float ink(vec2 uv,out float burst){
  vec2 asp=vec2(uAsp,1.),p=(uv-uInkC)*asp;float r=length(p),an=atan(p.y,p.x)/6.28318,big=uInkK;
  vec2 q=uPx*1.6;float c=lum(texture2D(tA,uv).rgb),l=lum(texture2D(tA,uv-vec2(q.x,0)).rgb),R=lum(texture2D(tA,uv+vec2(q.x,0)).rgb),u=lum(texture2D(tA,uv+vec2(0,q.y)).rgb),b=lum(texture2D(tA,uv-vec2(0,q.y)).rgb);
  float zc=lz(texture2D(tDepth,uv).x),zl=lz(texture2D(tDepth,uv-vec2(q.x,0)).x),zr=lz(texture2D(tDepth,uv+vec2(q.x,0)).x),zu=lz(texture2D(tDepth,uv+vec2(0,q.y)).x),zb=lz(texture2D(tDepth,uv-vec2(0,q.y)).x);
  float ed=smoothstep(.03,.09,abs(zl+zr+zu+zb-4.*zc)/zc);ed=max(ed,smoothstep(.10,.26,length(vec2(R-l,u-b))));
  float loc=0.;for(int i=0;i<8;i++){float a=float(i)*.785;loc+=lum(texture2D(tA,uv+vec2(cos(a),sin(a))/asp*.07).rgb);}loc=loc*.125+.02;
  float tone=c/loc;float paper=smoothstep(.70,.82,tone+(vn(uv*asp*34.)-.5)*.14);paper*=smoothstep(.02,.08,c+.03*tone);
  // hachures dans les demi-teintes, orientées vers l'impact
  float ha=an*420.+vn(p*6.+uInkSeed)*1.5;float hatch=smoothstep(.25,.45,abs(fract(ha)-.5)*2.*(.5+tone*.45));paper=mix(paper,paper*hatch,smoothstep(1.02,.86,tone));
  vec2 g=mat2(.707,-.707,.707,.707)*(uv*uScreen/max(uScreen.y/150.,4.));float dot_=length(fract(g)-.5);paper*=smoothstep(0.,.16,dot_-(.42-r*.55)*smoothstep(1.25,.9,tone)*.7);
  paper=min(paper,1.-ed*.95);
  // lignes de force : fuseaux qui s'ouvrent vers les bords
  float ln=0.;for(int i=0;i<3;i++){float K=46.+38.*float(i),a=(an+uInkSeed*.137*float(i+1))*K,id=mod(floor(a),K),h=h12(vec2(id,uInkSeed*13.+float(i))),h2=h11(h*77.+id);float st=mix(.95,.16,big)*(.55+.9*h2);float w=(.10+.42*h*h)*clamp((r-st)*1.5,0.,1.);ln=max(ln,step(.42,h)*smoothstep(w,w-.05-.02/max(r,.05)*.2,abs(fract(a)-.5))*step(st,r));}
  // éclat dentelé autour de l'impact
  float ja=an*22.+uInkSeed,sp=mix(h11(floor(ja)),h11(floor(ja)+1.),fract(ja));float sr=(.05+.23*big)*(.50+.95*abs(fract(ja)-.5)*2.*(.4+sp));burst=smoothstep(sr+.006,sr-.006,r);
  float sil=0.,rim=0.;if(uHasMask>.5){sil=texture2D(tMask,uv).r;for(int i=0;i<8;i++){float a=float(i)*.785;rim=max(rim,texture2D(tMask,uv+vec2(cos(a),sin(a))/asp*.0065).r);}}
  paper=max(paper,burst);paper=mix(paper,1.-paper,ln*step(r,9.)*(1.-burst));paper=min(paper,1.-ln*(1.-burst)*.999);
  // éclaboussures d'encre
  float bn=vn(p*9.+uInkSeed*5.)*.6+vn(p*23.+uInkSeed)*.4;paper=mix(paper,0.,smoothstep(.70,.72,bn+big*.05-abs(r-sr*1.15)*2.2)*step(.3,big));
  paper=mix(paper,1.,rim*(1.-sil));paper=mix(paper,0.,sil);return paper;
}
void main(){
  vec3 c=base(vUv);
  if(uInk>.5){float bu;float k=ink(vUv,bu);vec3 pap=vec3(.955,.94,.90),enc=vec3(.012,.012,.016),o;
    if(uInk<1.5)o=mix(enc,pap,k);else if(uInk<2.5)o=mix(pap,enc,k);else{o=mix(enc,vec3(1.,.215,.055),k);o=mix(o,pap,bu*k);}
    c=mix(c,o,uInkMix);}
  c=mix(c,uFlash.rgb,uFlash.a);
  float n=h12(gl_FragCoord.xy+fract(uSeed)*vec2(917.,613.))+h12(gl_FragCoord.xy*1.37+fract(uSeed*1.7)*431.)-1.;float L=lum(c);c+=n*uGrain*(.35+.65*(1.-abs(L*2.-1.)))+n*.003;
  gl_FragColor=vec4(c,1.);
}`;
