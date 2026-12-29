// Les sept masques de la fin : objets sculptés (dev/actors/bake/masques.mjs), une seule matière qui sait tout peindre, et quatre façons de passer de l'un à l'autre :
// 1 éclats (la coque se fend et tombe en morceaux), 2 sable (le vent la mange grain à grain ; à l'envers, elle se rembobine), 3 métal (elle fond, lisse, et une autre forme en sort).
// Tout dépend d'un avancement k, jamais du temps écoulé : le montage peut couper, revenir ou aller à l'envers.
import * as THREE from 'three';
import { B } from '../actors/rig.js';
const V3 = THREE.Vector3, BASE = 'assets/masques/'; export const NOMS = ['platre', 'visiere', 'gaz', 'neige', 'soudeur', 'cheche', 'miroir'];
let sd = 5; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
/** Fichier -> géométrie sans index : chaque triangle appartient à un éclat (centre, tirage) et connaît la distance au bord de l'éclat. */
export async function lire(nom, loader, eclats) {
  const f = new THREE.FileLoader(loader); f.setResponseType('arraybuffer'); const z = await f.loadAsync(BASE + nom + '.bin'), buf = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), D = new Uint8Array(buf), hl = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(D.subarray(4, 4 + hl))), n = h.nv, N = h.ni; let o = 4 + hl;
  const voie = l => { const a = D.subarray(o, o + l); o += l; return a; }, u8 = () => { const a = voie(n), r = new Uint8Array(n); let q = 0; for (let i = 0; i < n; i++) r[i] = q = (q + a[i]) & 255; return r; }, P = new Float32Array(n * 3);
  for (let k = 0; k < 3; k++) { const a = voie(n), b = voie(n); let q = 0; for (let i = 0; i < n; i++) { const v = a[i] | b[i] << 8; q = (q + (v & 1 ? -(v >> 1) - 1 : v >> 1)) & 65535; P[i * 3 + k] = h.o[k] + q / 4095 * h.e; } }
  const nx = u8(), ny = u8(), mat = u8(), ao = u8(), cav = u8(), os = h.os ? Array.from({ length: 8 }, () => voie(n)) : null, ia = voie(N), ib = voie(N), I = new Uint32Array(N); { let haut = 0; for (let i = 0; i < N; i++) { const v = haut - (ia[i] | ib[i] << 8) & 65535; /* le rangement du paquet peut nommer un sommet avant son tour : l'écart fait alors le tour des 16 bits */ I[i] = v; if (v === haut) haut++; } }
  const pos = new Float32Array(N * 3), nor = new Int8Array(N * 4), inf = new Uint8Array(N * 4), G = [];
  if (eclats) { sd = 5 + nom.length * 77; for (let i = 0; i < eclats; i++) { const k = Math.floor(rnd() * N / 3) * 3, v = I[k] * 3; G.push([P[v], P[v + 1], P[v + 2], rnd()]); } }
  const cen = eclats ? new Float32Array(N * 4) : null, d2 = (g, x, y, z) => { const a = g[0] - x, b = g[1] - y, c = g[2] - z; return a * a + b * b * .8 + c * c * .5; }; // un éclat prend toute l'épaisseur de la coque
  for (let t = 0; t < N; t += 3) {
    let g = null, cx = 0, cy = 0, cz = 0; for (let k = 0; k < 3; k++) { const v = I[t + k] * 3; cx += P[v] / 3; cy += P[v + 1] / 3; cz += P[v + 2] / 3; } if (eclats) { let m = 9; for (const q of G) { const d = d2(q, cx, cy, cz); if (d < m) { m = d; g = q; } } }
    for (let k = 0; k < 3; k++) { const i = t + k, v = I[i], x = P[v * 3], y = P[v * 3 + 1], w = P[v * 3 + 2]; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = w; let a = (nx[v] - 128) / 127, b = (ny[v] - 128) / 127; const c = 1 - Math.abs(a) - Math.abs(b); if (c < 0) { const s = a; a = (1 - Math.abs(b)) * (a < 0 ? -1 : 1); b = (1 - Math.abs(s)) * (b < 0 ? -1 : 1); } const l = 127 / Math.hypot(a, b, c); nor[i * 4] = a * l; nor[i * 4 + 1] = b * l; nor[i * 4 + 2] = c * l;
      inf[i * 4] = mat[v]; inf[i * 4 + 1] = ao[v]; inf[i * 4 + 2] = cav[v]; if (g) { cen.set(g, i * 4); const m = Math.sqrt(d2(g, x, y, w)); let e = 1; for (const q of G) if (q !== g) { const d = Math.sqrt(d2(q, x, y, w)) - m; if (d < e) e = d; } inf[i * 4 + 3] = Math.max(0, Math.min(255, e * 12000)); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('aM', new THREE.BufferAttribute(inf, 4)); if (cen) g.setAttribute('aC', new THREE.BufferAttribute(cen, 4)); if (os) { const A = new Uint8Array(N * 4), W = new Uint8Array(N * 4); for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { A[i * 4 + k] = os[k][I[i]]; W[i * 4 + k] = os[k + 4][I[i]]; } g.setAttribute('skinIndex', new THREE.BufferAttribute(A, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); } g.computeBoundingSphere(); g.boundingSphere.radius = 1.2; return g;
}
const BRUIT = /* glsl */`
float mh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float mn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(mh(i),mh(i+vec3(1,0,0)),f.x),mix(mh(i+vec3(0,1,0)),mh(i+vec3(1,1,0)),f.x),f.y),mix(mix(mh(i+vec3(0,0,1)),mh(i+vec3(1,0,1)),f.x),mix(mh(i+vec3(0,1,1)),mh(i+vec3(1,1,1)),f.x),f.y),f.z);}
const vec3 CTR=vec3(0.,1.674,-.026);
/** Seuil d'usure par le vent : le côté exposé part d'abord, par plaques puis par grains. */
float seuil(vec3 p,vec3 w){float n=mn(p*34.)*.50+mn(p*90.)*.30+mn(p*260.)*.20;return clamp(.5-dot(p-CTR,w)*3.0,0.,1.)*.60+n*.40;}`;
const DECLS = /* glsl */`uniform int uFx;uniform float uK,uT;uniform vec3 uVent;${BRUIT}`;
/** La combinaison qu'on enfile. Hauteur : 0 en bas du dos ou au poignet, 1 au cou ou à l'épaule ; au-delà de uEnf la toile n'est pas encore là. uNu : le maillot qu'elle recouvre. */
const ENFILE = /* glsl */`uniform vec3 uEnf;uniform float uZip,uNu;float enfB(vec3 p){return step(.205,abs(p.x));}float enfH(vec3 p){if(abs(p.x)>.205){vec3 w=vec3(.528,1.017,-.037),s=vec3(.185,1.44,.015),d=s-w;return clamp(dot(vec3(abs(p.x),p.yz)-w,d)/dot(d,d),0.,1.);}return clamp((p.y-.99)/.56,0.,1.);}
 float enfK(vec3 p){return abs(p.x)>.205?(p.x>0.?uEnf.y:uEnf.z):uEnf.x;}`;
/** Déplacement des sommets, partagé avec la carte d'ombre. */
const DEPL = /* glsl */`
 vP=position;vI=aM;
 #ifdef COMBI
 if(uNu>.5)transformed-=normal*.0060;else{float d=enfK(position)-enfH(position),k=exp(-d*d*(d>0.?150.:900.))*step(enfK(position),.9985);transformed+=normal*k*(.007+.020*mn(position*vec3(30.,70.,30.)));}
 #endif
 #ifdef ECLATS
 if(uFx==1){float d=clamp(distance(aC.xyz,vec3(.040,1.735,-.115))*3.6,0.,1.)*.60+aC.w*.40,a=max(0.,uK*1.75-d);vec3 q=transformed-aC.xyz,o=normalize(aC.xyz-CTR+vec3(0.,.01,-.03));
  float s=1.-smoothstep(.55,1.,a);q*=s;float r=a*(7.+16.*fract(aC.w*7.3));vec3 ax=normalize(vec3(fract(aC.w*13.7),fract(aC.w*29.1),fract(aC.w*71.3))-.5);q=q*cos(r)+cross(ax,q)*sin(r)+ax*dot(ax,q)*(1.-cos(r));
  objectNormal=objectNormal*cos(r)+cross(ax,objectNormal)*sin(r)+ax*dot(ax,objectNormal)*(1.-cos(r));
  transformed=aC.xyz+q+o*(.0014*smoothstep(-.35,0.,uK*1.75-d)+a*(.16+.42*fract(aC.w*5.1)))+uVent*a*a*.30-vec3(0.,1.35*a*a,0.);}
 #endif
 if(uFx==2){float b=seuil(position,uVent)-uK*1.22+.10;transformed+=uVent*.010*smoothstep(.16,.0,b)*mn(position*300.)+objectNormal*.0012*smoothstep(.2,.0,b)*(mn(position*420.)-.4);}
 if(uFx==3){vec3 R=vec3(.0915,.1285,.109),q=position-CTR;float h=(position.y-1.545)/.26,ret=mn(position*22.)*.30,m=smoothstep(0.,1.,(uK*2.15-(1.-h)*.45-ret-.35));vec3 e=q/max(length(q/R),.2);e.z=min(e.z,.02);
  float on=m*(1.-m)*4.;vec3 ne=normalize(e/(R*R));transformed=mix(position,CTR+e,m)+ne*on*.0050*sin(dot(position,vec3(60.,95.,40.))+uK*26.)+vec3(0.,-.012,0.)*on*mn(position*vec3(70.,9.,70.));objectNormal=normalize(mix(objectNormal,ne,smoothstep(.1,.9,m))+on*.35*vec3(cos(position.y*95.+uK*26.),sin(position.x*80.+uK*20.),0.));vN0=objectNormal;}`;
const MATIERE = /* glsl */`
 float ouvre=0.,dent=0.,bordT=0.;
 #ifdef COMBI
 if(uNu<.5){float eK=enfK(vP),eD=eK-enfH(vP)+(mn(vP*48.)-.5)*.022;if(eK<.9985){if(eD<0.)discard;bordT=smoothstep(.060,.0,eD);}
  if(vP.z<.02&&vP.y>1.0&&uZip<1.6){float w=max(0.,vP.y-uZip)*.36*smoothstep(1.66,1.50,vP.y)+.0010,ax=abs(vP.x+.0025*sin(vP.y*21.));if(vP.y>uZip&&ax<w)discard;float e=ax-(vP.y>uZip?w:0.);ouvre=smoothstep(.0135,.0110,e);dent=step(e,.0038)*step(.42,fract(vP.y*360.+(vP.x>0.?.5:0.)));}}
 #endif
 int mt=int(vI.x+.5);float ao=vI.y/255.,cav=vI.z/127.5-1.,bordE=vI.w/12000.;vec3 an=abs(vN0);an.y=an.y*.92+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.16;vec2 tu;vec3 T1,T2;if(an.z>=an.x&&an.z>=an.y){tu=vP.xy;T1=vec3(1,0,0);T2=vec3(0,1,0);}else if(an.x>=an.y){tu=vP.zy;T1=vec3(0,0,1);T2=vec3(0,1,0);}else{tu=vP.xz;T1=vec3(1,0,0);T2=vec3(0,0,1);}
 vec3 C=vec3(.02);float ru=.6,me=0.,dn=.3,dt=.4,dr=.2,poussiere=.5,lum=0.;vec2 pente=vec2(0.);int c=4;float ech=14.3;
 vec4 gr=texture(uDet,vec3(tu*2.1+.31,8.))*2.-1.,g2=texture(uDet,vec3(tu.yx*6.3+.13,8.))*2.-1.;float us=clamp(gr.b*.8+g2.b*.6,-1.,1.),n1=mn(vP*46.),arete=smoothstep(.10,.55,cav+us*.22);
 if(mt==8){ /* plâtre : pores, faïence, jus dans les creux */ C=vec3(.66,.615,.53);ru=.66;c=9;ech=16.;dn=.42;dt=.62;vec4 fa=texture(uDet,vec3(tu*4.6+.4,9.))*2.-1.;pente+=fa.xy*.22;C*=1.+fa.b*.30;C*=mix(1.,.50,smoothstep(.75,.25,ao));C=mix(C,vec3(.23,.17,.115),smoothstep(.12,-.30,cav)*.62);C=mix(C,vec3(.80,.77,.70),arete*.30);ru=mix(ru,.40,smoothstep(.1,.5,us)*.7);float co=smoothstep(.55,.85,mn(vec3(vP.x*150.,vP.y*7.,3.)))*smoothstep(1.690,1.672,vP.y)*smoothstep(1.59,1.65,vP.y)*smoothstep(.058,.03,abs(vP.x));C=mix(C,vec3(.20,.14,.09),co*.55);}
 else if(mt==7){C=uLed.rgb;if(uLed.a>0.){lum=uLed.a;C=vec3(.02);}else{c=0;dn=.35;ru=.42;C=mix(C,vec3(.50,.44,.36),smoothstep(.35,.75,arete+us*.5+n1*.2)*.8);C*=.75+.5*n1;}}
 else if(mt==3){ /* céramique blanche de l'Institut */ C=vec3(.60,.585,.55);ru=.30;c=0;dn=.10;dt=.12;C*=mix(1.,.55,smoothstep(.65,.2,ao));C=mix(C,vec3(.10,.10,.10),smoothstep(.55,.85,arete+g2.b*.25)*.75);C=mix(C,vec3(.30,.24,.17),smoothstep(.05,-.3,cav)*.5);poussiere=.55;}
 else if(mt==4){C=vec3(.50,.48,.45);ru=.34;me=1.;c=5;dn=.30;C*=mix(1.,.35,smoothstep(.7,.2,ao));C=mix(C,vec3(.12,.075,.045),smoothstep(.25,.75,us+.35-cav*.4)*.6);}
 else if(mt==19){C=vec3(.36,.345,.33);ru=.42;me=1.;c=5;dn=.36;float ro=smoothstep(.18,.62,us+n1*.35-cav*.3);C=mix(C,vec3(.20,.085,.035)*(.6+.8*n1),ro*.75);me=1.-ro*.8;ru=mix(ru,.82,ro);}
 else if(mt==2){ /* caoutchouc : blanchi aux plis, luisant où la main passe */ C=vec3(.024,.023,.022);ru=.50;c=4;ech=20.;dn=.42;dr=.3;C=mix(C,vec3(.085,.078,.068),smoothstep(.15,.6,arete+us*.4)*.55);ru-=.16*smoothstep(0.,.5,us);poussiere=1.05;}
 else if(mt==12){C=vec3(.028,.029,.031);ru=.44;c=4;ech=22.;dn=.35;C=mix(C,vec3(.12,.115,.11),arete*.45);}
 else if(mt==13){C=vec3(.0045);ru=.85;poussiere=.15;dn=.1;}
 else if(mt==6){C=uVerre;ru=.045+.10*smoothstep(-.1,.7,us)+.02*g2.a;me=.96;c=6;dn=.02;dt=.0;dr=.10;poussiere=.40;}
 else if(mt==16){ /* écran ambré, miroité */ float nv=saturate(dot(normalize(vViewPosition),normalize(vNormal)));C=mix(vec3(.95,.18,.34),vec3(1.,.42,.07),smoothstep(.25,.95,nv));ru=.05+.09*smoothstep(.0,.7,us);me=1.;c=6;dn=.0;dt=0.;dr=.08;poussiere=.35;}
 else if(mt==5){C=vec3(.055,.052,.046);ru=.82;c=2;ech=27.;dn=.75;dt=.7;C=mix(C,vec3(.16,.145,.12),arete*.5);}
 else if(mt==0){C=vec3(.040,.038,.036);ru=.95;c=8;ech=60.;dn=.35;}
 else if(mt==14){ /* laine : mailles en V, bourre, givre */ C=vec3(.062,.066,.072);ru=.93;c=7;ech=40.;dn=.30;dt=.5;float an2=atan(vP.x,-vP.z-.01)*.095;vec2 m0=vec2(an2/.0050,vP.y/.0042);
  #define MAIL(u) (sqrt(max(0.,1.-pow(fract((u).y+abs(fract((u).x)-.5)*1.25)*2.-1.,2.)))*(.35+.65*smoothstep(.5,.33,abs(fract((u).x)-.5)))*smoothstep(.0,.07,abs(fract((u).x)-.5)))
  float h0=MAIL(m0),hx=MAIL(m0+vec2(.10,0.)),hy=MAIL(m0+vec2(0.,.10)),lod=1.-smoothstep(.18,.45,fwidth(m0.x));pente-=vec2((hx-h0),(hy-h0))*3.4*lod;C*=mix(.82,.42+.70*h0,lod);float souffleG=exp(-dot((vP.xy-vec2(0.,1.615))/vec2(.040,.030),(vP.xy-vec2(0.,1.615))/vec2(.040,.030))),gi=uGivre*smoothstep(.62,1.05,h0*.45*lod+n1*.45+souffleG*.75+g2.b*.22+(cav>0.?.12:0.));C=mix(C,vec3(.66,.72,.80),gi*.88);ru=mix(ru,.55,gi);poussiere=.25;}
 else if(mt==15){ /* toile de chèche */ C=vec3(.33,.245,.155);ru=.94;c=2;ech=56.;dn=.62;dt=.8;vec4 fl=texture(uDet,vec3(tu*vec2(5.,9.),8.))*2.-1.;pente+=fl.xy*.28;C*=1.+fl.b*.22+us*.22;C*=mix(1.,.36,smoothstep(.85,.15,ao));C=mix(C,vec3(.47,.37,.25),arete*.55);poussiere=.9;}
 else if(mt==17){ /* tôle peinte, recuite près de la vitre */ C=vec3(.052,.066,.062);ru=.46;c=0;dn=.34;float ec=smoothstep(.40,.56,us*.55+n1*.40+arete*.55),br=exp(-pow(length((vP.xy-vec2(0.,1.700))/vec2(.088,.062)),6.))*.0+smoothstep(.115,.055,length((vP.xy-vec2(0.,1.700))*vec2(1.,1.35)))*.8;C=mix(C,vec3(.035,.026,.020),br*(.55+.45*n1));float cl=smoothstep(.60,.30,mn(vP*vec3(28.,28.,28.)+4.))*0.;vec3 rou=mix(vec3(.17,.065,.026),vec3(.34,.15,.055),mn(vP*180.));C=mix(C,mix(rou,vec3(.33,.31,.29),smoothstep(.62,.9,n1+arete*.4)),ec);ru=mix(ru,.80,ec);me=ec*smoothstep(.62,.9,n1+arete*.4)*.8+cl;C*=mix(1.,.55,smoothstep(.6,.2,ao));dn+=ec*.3;}
 else if(mt==18){C=vec3(.105,.112,.066);ru=.52;c=0;dn=.32;float ec=smoothstep(.45,.65,arete*.75+us*.35+n1*.15);C=mix(C,vec3(.36,.35,.33),ec);me=ec*.9;ru=mix(ru,.36,ec);C=mix(C,vec3(.045,.035,.022),smoothstep(.1,-.35,cav)*.6);}
 else if(mt==20){C=vec3(.90,.905,.92);ru=.03;me=1.;c=6;dn=0.;dt=0.;dr=.03;poussiere=.10;}
 else if(mt>=21){ /* la combinaison du joueur : sergé, empiècements, côtes */ C=mt==21?vec3(.0232,.0296,.0369):mt==22?vec3(.0116,.0152,.0194):vec3(.0060,.0070,.0086);ru=.80;c=1;ech=32.;dn=.62;dt=.75;if(mt==23){float cr=sin(vP.y*700.);pente.y+=cos(vP.y*700.)*.45;C*=.75+.35*cr;c=4;}C*=mix(1.,.45,smoothstep(.8,.15,ao));C=mix(C,C*2.1+.012,arete*.55);poussiere=.55;
  #ifdef COMBI
  if(uNu>.5){float cote=.5+.5*sin(atan(vP.x,-vP.z)*150.);C=vec3(.300,.262,.205)*(.62+.5*cote);pente.x+=(cote-.5)*.7;ru=.95;poussiere=.2;}else{C=mix(C,vec3(.020,.021,.023),ouvre);C=mix(C,vec3(.70,.64,.54),dent);me=dent;ru=mix(ru,.26,dent);C*=1.-.45*bordT;}
  #endif
 }
 vec4 de=texture(uDet,vec3(tu*ech,float(c)))*2.-1.;pente+=de.xy*dn+gr.xy*.05*float(mt!=20&&mt!=6&&mt!=16);C*=1.+de.b*dt;ru+=de.a*dr;C*=1.+us*.10;
 { vec3 Nm=normalize(vN0);float po=uSable*poussiere*(smoothstep(-.1,.9,Nm.y+n1*.5-.25)*.55+smoothstep(.75,.30,ao)*.45+smoothstep(.1,-.4,cav)*.35)*smoothstep(-.55,.45,g2.b+us*.4);po=clamp(po,0.,.85);C=mix(C,vec3(.46,.315,.195)*(.8+.4*mn(vP*900.)),po);ru=mix(ru,.95,po*.9);me*=1.-po*.9;pente*=1.-po*.4;}
 float chaud=0.;
 #ifdef ECLATS
 if(uFx==1){float d=clamp(distance(vEc.xyz,vec3(.040,1.735,-.115))*3.6,0.,1.)*.60+vEc.w*.40,q=uK*1.75-d,f=smoothstep(-.42,-.06,q);if(q>1.)discard;float l=smoothstep(.0009*f+.00004,.0,bordE)*f;C=mix(C,vec3(.006),l);ru=mix(ru,.95,l);chaud=smoothstep(.0011,.0,bordE)*smoothstep(-.10,.02,q)*smoothstep(.34,.05,q)*uBraise;}
 #endif
 if(uFx==2){float b=seuil(vP,uVent)-uK*1.22+.10;if(b<0.)discard;float e=smoothstep(.13,.0,b),gn=mh(floor(vP*2600.));C=mix(C,vec3(.50,.345,.215)*(.55+.9*gn),e);ru=mix(ru,.95,e);me*=1.-e;pente+=e*(vec2(gn,mh(floor(vP*2600.)+7.))-.5)*1.1;chaud=smoothstep(.013,.0,b)*uBraise*step(.35,gn);}
 if(uFx==4&&seuil(vP,uVent)-uK*1.22+.10>.004)discard;if(uFx==5&&distance(vP,vec3(.040,1.735,-.115))*3.6*.60+.17+n1*.12>uK*1.75)discard;
 float chrome=mt==20?1.:0.;
 if(uFx==3){float h=(vP.y-1.545)/.26,x=uK*2.15-(1.-h)*.45-mn(vP*22.)*.30+.02;chrome=max(chrome,smoothstep(.0,.13,x));float li=smoothstep(.10,.0,abs(x-.03))*uBraise;C=mix(C,vec3(.90,.905,.92),chrome);ru=mix(ru,.045,chrome);me=mix(me,1.,chrome);pente*=1.-chrome;chaud+=li*.5*(1.-chrome);ao=mix(ao,1.,chrome);lum*=1.-chrome;}
 diffuseColor.rgb=C;`;
/** Reflets du monde dans le chrome et dans la visière : le cube, regardé avec une normale adoucie pour que la figure se lise. */
export const REFLET = /* glsl */`
 vec3 reflet(vec3 vue,vec3 n,float plat,float fl){vec3 A=normalize((viewMatrix*vec4(uFace,0.)).xyz),N=normalize(mix(n,A,plat)),r=inverseTransformDirection(reflect(-normalize(vue),N),viewMatrix);return textureLod(uCube,r,fl).rgb;}`;
export async function createMasques(ctx, D) {
  const { fabric } = ctx.acteurs3d, partage = { uDet: { value: fabric }, uT: { value: 0 }, uVent: { value: new V3(1, .10, .25).normalize() }, uSable: { value: 1 }, uGivre: { value: 1 }, uCube: { value: null }, uFace: { value: new V3(0, 0, -1) }, uBraise: { value: 1 } };
  const matiere = (nom, u, eclats, combi) => {
    const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, envMapIntensity: 1.25 }), dep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.defines = { ...m.defines, ...(eclats ? { ECLATS: 1 } : {}), ...(combi ? { COMBI: 1 } : {}) }; dep.defines = { ...dep.defines, ...m.defines };
    const sommet = s => s.replace('#include <common>', `#include <common>\nattribute vec4 aM;\n#ifdef ECLATS\nattribute vec4 aC;varying vec4 vEc;\n#endif\nvarying vec3 vP,vN0;varying vec4 vI;${DECLS}${combi ? ENFILE : ''}`).replace('#include <beginnormal_vertex>', '').replace('#include <skinnormal_vertex>', '').replace('#include <begin_vertex>', `#include <begin_vertex>\nvec3 objectNormal=normal;vN0=normal;${DEPL}\n#ifdef ECLATS\nvEc=aC;\n#endif`);
    m.onBeforeCompile = s => { Object.assign(s.uniforms, partage, u);
      s.vertexShader = sommet(s.vertexShader).replace('#include <defaultnormal_vertex>', '').replace('#include <normal_vertex>', '').replace('#include <project_vertex>', '#include <skinnormal_vertex>\n#include <defaultnormal_vertex>\n#include <normal_vertex>\n#include <project_vertex>');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP,vN0;varying vec4 vI;\n#ifdef ECLATS\nvarying vec4 vEc;\n#endif\nuniform mat3 normalMatrix;uniform highp sampler2DArray uDet;uniform samplerCube uCube;uniform vec4 uLed;uniform vec3 uVerre,uFace;uniform float uSable,uGivre,uBraise;${DECLS}${combi ? ENFILE : ''}${REFLET}`)
        .replace('#include <map_fragment>', MATIERE).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(ru,.03,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=clamp(me,0.,1.);')
        .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+normalize(normalMatrix*T1)*pente.x+normalize(normalMatrix*T2)*pente.y);roughnessFactor=max(roughnessFactor,min(.8,1.3*length(pente)-.25));')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=uLed.rgb*lum+vec3(1.,.30,.07)*chaud*2.6;')
        .replace('#include <aomap_fragment>', `{float oc=mix(ao*ao,1.,.06);reflectedLight.indirectDiffuse*=oc;reflectedLight.indirectSpecular*=mix(oc,1.,.10);reflectedLight.directDiffuse*=mix(.50,1.,smoothstep(.05,.7,ao));reflectedLight.directSpecular*=smoothstep(.0,.5,ao);if(mt==15||mt==14){float fz=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.);reflectedLight.indirectDiffuse+=diffuseColor.rgb*fz*.35;reflectedLight.directDiffuse*=1.+fz*.6;}
         if(chrome>0.){vec3 R=reflet(vViewPosition,normal,mt==20||uFx==3?.50:.25,smoothstep(.0,.5,us+.1)*1.6);float f=pow(1.-saturate(dot(normalize(vViewPosition),normal)),4.);reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,R*mix(vec3(.88,.90,.93),vec3(1.),f)*(1.-.35*smoothstep(.2,.9,us)),chrome);reflectedLight.directDiffuse*=1.-chrome;}}`); };
    dep.onBeforeCompile = s => { Object.assign(s.uniforms, partage, u); s.vertexShader = sommet(s.vertexShader); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP;\n#ifdef ECLATS\nvarying vec4 vEc;\n#endif\n${DECLS}`).replace('#include <map_fragment>', 'if(uFx==2&&seuil(vP,uVent)-uK*1.22+.10<0.)discard;if(uFx==4&&seuil(vP,uVent)-uK*1.22+.10>.004)discard;'); };
    const cle = 'masque' + +!!eclats + +!!combi; m.customProgramCacheKey = () => cle; dep.customProgramCacheKey = () => cle + 'o'; return [m, dep];
  };
  const LED = { visiere: new THREE.Vector4(.55, .86, 1, 5), platre: new THREE.Vector4(.42, .045, .012, 0) }, VERRE = { visiere: [.17, .19, .22], gaz: [.10, .115, .10], soudeur: [.045, .075, .05] }, tout = {};
  const cree = async (nom, eclats) => { const g = await lire(nom, ctx.loader, eclats), u = { uFx: { value: 0 }, uK: { value: 0 }, uLed: { value: LED[nom]?.clone() ?? new THREE.Vector4() }, uVerre: { value: new THREE.Color(...(VERRE[nom] ?? [.1, .1, .1])) } }, [m, dep] = matiere(nom, nom === 'cagoule' ? Object.assign(u, { uGivre: { value: 0 } }) : u, eclats), o = new THREE.Mesh(g, m); o.customDepthMaterial = dep; o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; o.visible = false; o.name = nom; D.scene.add(o); return tout[nom] = { o, u, m, dep, g, nom }; };
  await Promise.all([...NOMS.map(n => cree(n, n === 'miroir' ? 0 : { visiere: 90, soudeur: 60 }[n] ?? 70)), ...['cagoule', 'bouclef', 'boucleh'].map(n => cree(n, 0))]);
  // --- la combinaison entière et le maillot dessous, sur le squelette de l'acteur (tenue.js)
  const gCombi = await lire('combi', ctx.loader, 0), vetement = (U, nu) => { const u = { uFx: { value: 0 }, uK: { value: 0 }, uLed: { value: new THREE.Vector4() }, uVerre: { value: new THREE.Color() }, uEnf: U.uEnf, uZip: U.uZip, uNu: { value: nu } }, [m, dep] = matiere('combi', u, 0, true); return { g: gCombi, m, dep }; };
  // --- l'ombre qui porte les masques : jamais un visage, un vide mat
  const ombre = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 30).scale(.0720, .1080, .0780).translate(0, 1.678, -.010), new THREE.MeshBasicMaterial({ color: 0 })); ombre.matrixAutoUpdate = false; ombre.visible = false; D.scene.add(ombre);
  // --- grains : tirés sur la surface de chaque masque, lancés par le même seuil que la dissolution
  const NG = { low: 5000, medium: 9000, high: 16000, ultra: 26000 }[ctx.settings.quality] ?? 16000;
  function grains(M) {
    if (M.gr) return M.gr; const P = M.g.attributes.position.array, I = M.g.attributes.aM.array, n = P.length / 9, A = new Float32Array(n); let s = 0; for (let t = 0; t < n; t++) { const o = t * 9, x = P[o + 3] - P[o], y = P[o + 4] - P[o + 1], z = P[o + 5] - P[o + 2], a = P[o + 6] - P[o], b = P[o + 7] - P[o + 1], c = P[o + 8] - P[o + 2]; s += P[o + 2] < .01 ? Math.hypot(y * c - z * b, z * a - x * c, x * b - y * a) : 0; A[t] = s; }
    const p = new Float32Array(NG * 3), r = new Float32Array(NG * 4); sd = 99; for (let i = 0; i < NG; i++) { const w = rnd() * s; let a = 0, b = n - 1; while (a < b) { const m = (a + b) >> 1; A[m] < w ? a = m + 1 : b = m; } let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const o = a * 9; for (let k = 0; k < 3; k++) p[i * 3 + k] = P[o + k] + (P[o + 3 + k] - P[o + k]) * u + (P[o + 6 + k] - P[o + k]) * v; r[i * 4] = rnd(); r[i * 4 + 1] = rnd(); r[i * 4 + 2] = rnd(); r[i * 4 + 3] = I[a * 12]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 4)); const u = { ...partage, uFx: M.u.uFx, uK: M.u.uK, uH: { value: 720 }, uLampe: { value: new V3() }, uLC: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uDos: { value: new THREE.Color() } };
    const m = new THREE.ShaderMaterial({ uniforms: u, toneMapped: false, vertexShader: /* glsl */`${DECLS}attribute vec4 aR;uniform float uH,uBraise;uniform vec3 uLampe,uLC,uAmb,uDos;varying vec3 vC;varying float vA;
     vec3 teinte(float m){return m<.5?vec3(.06):m<2.5?vec3(.05,.047,.043):m<3.5?vec3(.55,.53,.5):m<5.5?vec3(.2):m<6.5?vec3(.10,.12,.15):m<7.5?vec3(.42,.06,.02):m<8.5?vec3(.62,.57,.48):m<14.5?vec3(.13,.14,.16):m<15.5?vec3(.42,.31,.2):m<16.5?vec3(.8,.3,.12):vec3(.16,.13,.1);}
     void main(){vec3 p=position;float a;vec3 v=uVent*(.55+1.1*aR.x);
      if(uFx==2){a=(uK*1.22-.10-seuil(p,uVent))*1.9;}else{a=(uK*1.75-(clamp(distance(p,vec3(.040,1.735,-.115))*3.6,0.,1.)*.60+aR.y*.40))*(aR.x>.45?-1.:.85);v=normalize(p-CTR)*(.15+.8*aR.x*aR.x)+uVent*.3;}
      float vie=.35+.75*aR.z;vec4 w=vec4(0.);float ok=step(0.,a)*step(a,vie);
      vec3 tb=vec3(sin(p.y*95.+a*13.+aR.y*4.),sin(p.x*80.-a*11.+aR.z*5.),cos(p.y*70.+a*9.+aR.x*6.));p+=v*a*(.22+a*.95)+tb*.030*a*(.4+a)*(1.+aR.y)-vec3(0.,(uFx==2?.16:1.1)*a*a,0.);
      w=modelMatrix*vec4(p,1.);vec4 e=viewMatrix*w;gl_Position=projectionMatrix*e;float z=max(.05,-e.z),px=projectionMatrix[1][1]*uH*.5/z,s=(.00042+.00085*pow(aR.y,5.))*mix(1.,.25,a/vie)*px*2.;vA=clamp(s,.15,1.);gl_PointSize=max(s,1.25)*ok;if(ok<.5)gl_Position=vec4(2.,2.,2.,1.);
      vec3 l=uLampe-w.xyz;float d2=dot(l,l),av=dot(normalize(w.xyz-cameraPosition),normalize(l));vec3 c=mix(teinte(aR.w),vec3(.50,.345,.215),uFx==2?clamp(a*3.,0.,.7):.15)*(.6+.8*aR.z);vC=c*(uAmb+uLC*(.085/(d2+.04))*(1.+2.2*pow(max(av,0.),4.))+uDos)+vec3(1.,.32,.07)*uBraise*smoothstep(.10,.0,a)*step(.80,aR.y)*1.4;}`, fragmentShader: `varying vec3 vC;varying float vA;void main(){vec2 q=gl_PointCoord*2.-1.;if(dot(q,q)>1.)discard;if(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))>vA)discard;gl_FragColor=vec4(vC,1.);}` });
    const o = new THREE.Points(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.visible = false; D.scene.add(o); return M.gr = { o, u, m, g };
  }
  for (const n of NOMS) if (n !== 'miroir') grains(tout[n]);
  // --- cube de reflets : ce qu'on voit depuis le masque, toi compris
  const taille = { low: 256, medium: 384, high: 768, ultra: 1536 }[ctx.settings.quality] ?? 512, cube = new THREE.WebGLCubeRenderTarget(taille, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(.10, 600, cube); partage.uCube.value = cube.texture; let tour = 0; cc.coordinateSystem = null;
  /** Rend le cube depuis p. cache : ce qui ne doit pas s'y voir. Une face par image une fois le premier tour fait. */
  function reflete(p, cache, tous) {
    const R = ctx.renderer, vu = cache.map(o => o.visible), sa = R.shadowMap.autoUpdate, ac = R.autoClear; for (const o of cache) o.visible = false; for (const n in tout) { tout[n].v0 = tout[n].o.visible; tout[n].o.visible = false; if (tout[n].gr) { tout[n].g0 = tout[n].gr.o.visible; tout[n].gr.o.visible = false; } } const omb = ombre.visible; ombre.visible = false; cc.position.copy(p); R.shadowMap.autoUpdate = false; R.autoClear = true;
    if (cc.coordinateSystem !== R.coordinateSystem) { cc.coordinateSystem = R.coordinateSystem; cc.updateCoordinateSystem(); } cc.updateMatrixWorld(true); const rt = R.getRenderTarget(), F = cc.children, faces = tous ? [0, 1, 2, 3, 4, 5] : [[5, 1, 5, 4, 5, 0][tour++ % 6]]; for (const [i, f] of faces.entries()) { cube.texture.generateMipmaps = i === faces.length - 1; R.setRenderTarget(cube, f); R.render(D.scene, F[f]); } cube.texture.generateMipmaps = true; R.setRenderTarget(rt);
    cache.forEach((o, i) => { o.visible = vu[i]; }); for (const n in tout) { tout[n].o.visible = tout[n].v0; if (tout[n].gr) tout[n].gr.o.visible = tout[n].g0; } ombre.visible = omb; R.shadowMap.autoUpdate = sa; R.autoClear = ac;
  }
  const m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), q = new THREE.Quaternion(), a = new V3(), b = new V3(), un = new V3(1, 1, 1), TETE = new V3(0, 1.60, 0), MASQ = new V3(0, 1.66, -.10);
  const api = {
    tout, ombre, partage, cube, reflete, vetement,
    cache() { for (const n in tout) { const M = tout[n]; M.o.visible = false; if (M.gr) M.gr.o.visible = false; } ombre.visible = false; },
    /** Pose un masque sur un os : 'tete' ou 'main' (l'os du masque, tenu par la main). */
    met(nom, body, pos, sur = 'tete', fx = 0, k = 0, ech = 1) {
      const M = tout[nom], an = body.anim, os = sur === 'tete' ? B.head : B.mask, r = sur === 'tete' ? TETE : MASQ; q.copy(an.q[os]); a.copy(r).applyQuaternion(q).negate().add(an.p[os]).add(pos); M.o.matrix.compose(a, q, un); if (ech !== 1) M.o.matrix.multiply(m4.makeTranslation(0, 1.674, -.02).scale(b.setScalar(ech)).multiply(m5.makeTranslation(0, -1.674, .02))); M.o.matrixWorldNeedsUpdate = true; M.o.visible = !((fx === 1 || fx === 2) && k >= 1); M.u.uFx.value = fx; M.u.uK.value = k;
      if (M.gr) { M.gr.o.visible = (fx === 1 || fx === 2) && k > 0; M.gr.o.matrix.copy(M.o.matrix); M.gr.o.matrixWorldNeedsUpdate = true; if (M.gr.o.visible) { const u = M.gr.u; u.uH.value = ctx.renderer.domElement.height; u.uLampe.value.copy(D.lampe).y += .25; u.uLC.value.copy(D.lampes.cle.color).multiplyScalar(D.lampes.cle.intensity); u.uAmb.value.copy(D.lampes.voute.color).multiplyScalar(D.lampes.voute.intensity * .7); u.uDos.value.copy(D.lampes.contreT.color).multiplyScalar(D.lampes.contreT.intensity * .10); } } return M;
    },
    pose(nom, p, Q) { const M = tout[nom]; M.o.matrix.compose(p, Q, un); M.o.matrixWorldNeedsUpdate = true; M.o.visible = true; return M; },
    vide(body, pos) { const an = body.anim; q.copy(an.q[B.head]); a.copy(TETE).applyQuaternion(q).negate().add(an.p[B.head]).add(pos); ombre.matrix.compose(a, q, un); ombre.matrixWorldNeedsUpdate = true; ombre.visible = true; },
    face(Q) { partage.uFace.value.set(0, 0, -1).applyQuaternion(Q); }, temps(t) { partage.uT.value = t; },
    dispose() { for (const n in tout) { const M = tout[n]; M.g.dispose(); M.m.dispose(); M.dep.dispose(); if (M.gr) { M.gr.g.dispose(); M.gr.m.dispose(); } } gCombi.dispose(); ombre.geometry.dispose(); ombre.material.dispose(); cube.dispose(); },
  };
  return api;
}
