// Matière des engins : une seule pour toute la caisse, la famille de chaque sommet choisit teinte, rugosité et métal. Joints de tôle, saleté, neige, pluie, bosses, impacts, cadrans et lampes sont calculés ici.
import * as THREE from 'three';
import { U } from '../world/shared.js'; import { CADRE, PLAQUES, dessins } from './livree.js';
export const NBOSSES = 6, NTROUS = 8;
//             peinture peint.2 chrome noir gomme jante tissu cuir tableau phare stop cligno recul cadran bache dessous plaque alu miroir verre chaine rouille
const COULS = [[1, 1, 1], [1, 1, 1], [.72, .72, .73], [.022, .022, .024], [.026, .025, .025], [.50, .50, .50], [.085, .078, .07], [.17, .082, .042], [.034, .034, .036], [.82, .83, .80], [.32, .012, .010], [.72, .20, .012], [.70, .70, .69], [1, 1, 1], [.135, .14, .092], [.028, .027, .026], [.8, .8, .76], [.46, .46, .465], [.86, .87, .88], [.1, .12, .12], [.16, .155, .15], [.16, .075, .035]];
const RUGO = [.34, .42, .16, .56, .88, .34, .95, .52, .66, .14, .18, .2, .2, .42, .94, .9, .5, .42, .04, .03, .48, .92], METAL = [0, 0, 1, 0, 0, .85, 0, 0, 0, .55, 0, 0, .3, 0, 0, 0, 0, .95, 1, 0, .9, 0];
const v3 = a => `vec3(${a.map(x => x.toFixed(4)).join(',')})`, f = a => a.map(x => x.toFixed(3)).join(',');
const TABLES = `const vec3 COUL[22] = vec3[22](${COULS.map(v3).join(',')}); const float RUGO[22] = float[22](${f(RUGO)}), METAL[22] = float[22](${f(METAL)});`;
const mk = n => Array.from({ length: n }, () => new THREE.Vector4());
/** Uniformes propres à un engin. */
export function uniformes(type) {
  const D = dessins(type), [L, H] = CADRE[type], P = PLAQUES[type];
  return { uP1: { value: new THREE.Color() }, uP2: { value: new THREE.Color() }, uFin: { value: new THREE.Vector4(0, 0, D.signe, 0) } /* métallisé, bande, face dessinée */, uCarre: { value: D.carre }, uCadran: { value: D.cadran }, uCadre: { value: new THREE.Vector2(L, H) }, uPlaque: { value: new THREE.Vector4(P[0], P[1], P[3], P[4]) }, uPlaqueX: { value: P[2] },
    uAig: { value: new THREE.Vector3() } /* vitesse, régime, éclairage */, uFeux: { value: new THREE.Vector4() } /* phares, stop, clignotants, recul */, uSale: { value: new THREE.Vector4(.3, .26, .2, .3) } /* teinte, quantité */, uNeige: { value: 0 }, uBrule: { value: 0 }, uBraise: { value: 0 }, uCasse: { value: 0 }, uGraine: { value: Math.random() * 40 }, uEclat: { value: 0 },
    uBosse: { value: mk(NBOSSES) }, uBosseN: { value: mk(NBOSSES) }, uTrou: { value: mk(NTROUS) }, uNb: { value: new THREE.Vector2() }, uVue: { value: 0 } };
}
const DECL = /* glsl */`
#ifndef VEH
#define VEH
varying vec3 vB, vN0, vA; flat varying float vM; varying float vBos; varying float vHaut;
#endif`;
const FRAG = /* glsl */`${DECL}
${TABLES}
uniform vec3 uP1, uP2, uAig; uniform vec4 uFin, uPlaque, uFeux, uSale; uniform vec2 uCadre, uNb; uniform float uPlaqueX, uNeige, uBrule, uBraise, uCasse, uGraine, uEclat, uVue; uniform sampler2D uCarre, uCadran, uNoise; uniform vec4 uTrou[${NTROUS}]; uniform float uWet, uSnow, uTime;
float aiguille(vec2 p, float a){ vec2 d = vec2(sin(a), cos(a)); float l = dot(p, d), e = abs(p.x * d.y - p.y * d.x), w = fwidth(e) * 1.2; return smoothstep(.028 + w, .018, e + max(l, 0.) * .012) * step(-.18, l) * step(l, .82); }
vec3 bossele(vec3 pos, vec3 n, float dhx, float dhy, float sens){ vec3 sx = dFdx(pos), sy = dFdy(pos), r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1) * sens; vec3 g = sign(det) * (dhx * r1 + dhy * r2); return normalize(abs(det) * n - g); }`;
/** Caisse opaque. u : uniformes de l'engin. */
export function caisse(u, vernis) {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 1, metalness: 1, clearcoat: vernis ? 1 : 0, clearcoatRoughness: .06, envMapIntensity: 1 }); m.name = 'caisse';
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u, { uNoise: U.uNoise, uWet: U.uWet, uSnow: U.uSnow, uTime: U.uTime });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>${DECL}
      attribute vec4 aFam; uniform vec4 uBosse[${NBOSSES}], uBosseN[${NBOSSES}]; uniform vec2 uNb;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vB = position; vN0 = normal; vM = floor(aFam.x * 255. + .5); vA = vec3(aFam.y, aFam.z, aFam.w); vBos = 0.;
      if (skinIndex.x < .5) for (int i = 0; i < ${NBOSSES}; i++) { if (float(i) >= uNb.x) break; vec4 b = uBosse[i], n = uBosseN[i]; vec3 d = position - b.xyz; float q = dot(d, d) / (n.w * n.w); if (q < 1.) { float w = (1. - q) * (1. - q), pli = sin(d.x * 31. + d.y * 17.) * sin(d.z * 27. - d.y * 21.); transformed += n.xyz * b.w * w * (.85 + .3 * pli); vBos = max(vBos, w * min(1., b.w * 9.)); } }`)
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvHaut = normalize((modelMatrix * vec4(objectNormal, 0.)).xyz).y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + FRAG)
      .replace('#include <map_fragment>', /* glsl */`
      int fam = int(vM + .5); bool tole = fam < 2; float ao = vA.x; vec3 cv = COUL[fam]; float rug = RUGO[fam], met = METAL[fam], joint = 1., dessin = 0., emit = 0., cc = 0.; vec3 lueur = vec3(0.);
      vec3 an = abs(vN0); vec2 uv = vec2(0.), gx = vec2(0.), gy = vec2(0.); vec3 bx = dFdx(vB), by = dFdy(vB); float hh = clamp(vB.y / uCadre.y, 0., 1.);
      vec4 ng = texture2D(uNoise, (an.y > .6 ? vB.xz : an.x > an.z ? vB.zy : vB.xy) * .62 + uGraine), nf = texture2D(uNoise, (an.y > .6 ? vB.xz : an.x > an.z ? vB.zy : vB.xy) * 3.7);
      if (tole) {
        float uz = vB.z / uCadre.x + .5; vec2 kz = vec2(1. / uCadre.x, .375 / uCadre.y);
        if (an.x > an.y && an.x > an.z) { bool g = vN0.x < 0.; uv = g ? vec2(uz, 1. - (1. - hh) * .375) : vec2(1. - uz, .625 - (1. - hh) * .375); gx = vec2(g ? bx.z : -bx.z, bx.y) * kz; gy = vec2(g ? by.z : -by.z, by.y) * kz; vec4 t = textureGrad(uCarre, uv, gx, gy); joint = t.r; dessin = t.g; }
        else if (an.y > an.z) { if (vN0.y > 0.) { uv = vec2(uz, .125 - vB.x / 9.6); gx = vec2(bx.z / uCadre.x, -bx.x / 9.6); gy = vec2(by.z / uCadre.x, -by.x / 9.6); joint = textureGrad(uCarre, uv, gx, gy).r; } }
        else if (vN0.z * uFin.z > 0.) { uv = vec2(.75 + vB.x / 4.8, hh * .5); joint = textureGrad(uCadran, uv, vec2(bx.x / 4.8, bx.y * .5 / uCadre.y), vec2(by.x / 4.8, by.y * .5 / uCadre.y)).r; }
        cv = mix(fam == 0 ? uP1 : uP2, uP2, fam == 0 ? dessin * uFin.y : 0.); float paillette = texture2D(uNoise, vB.zy * 23. + vB.x * 17.).a; met = uFin.x * .55; cv *= 1. + uFin.x * (paillette - .5) * .5; rug = mix(rug, .42, uFin.x); cc = 1.;
        cv = mix(cv, cv * .82 + .035, smoothstep(.45, .8, ng.r) * .5); // peinture passée par endroits
      }
      if (fam == 13) { float c0 = step(.5, vA.y); vec2 p = vec2((vA.y - .25 - .5 * c0) * 4.08, (vA.z - .5) * 2.04); float t = texture2D(uCadran, vec2(vA.y, .5 + vA.z * .5)).r, k = c0 > .5 ? uAig.y : uAig.x, a = aiguille(p, -2.2 + 4.4 * clamp(k, 0., 1.04)); cv = mix(vec3(t * .8), vec3(.85, .30, .10), a); cv = mix(cv, vec3(.02), smoothstep(.13, .11, length(p))); lueur = (vec3(t) * vec3(.75, .95, .62) * .55 + a * vec3(1., .34, .12)) * uAig.z; }
      if (fam == 16) { float ar = step(0., vB.z), y0 = mix(uPlaque.x, uPlaque.y, ar); vec2 p = vec2((vB.x - uPlaqueX * ar) / uPlaque.z * mix(-1., 1., ar) + .5, (vB.y - y0) / uPlaque.w + .5); cv = vN0.z * (ar * 2. - 1.) > .6 ? vec3(texture2D(uCadran, vec2(clamp(p.x, .01, .99) * .5, .375 + clamp(p.y, .02, .98) * .125)).r) * vec3(.95, .95, .88) : vec3(.05); }
      if (fam >= 9 && fam <= 12) { vec2 q = vB.xy; float st = fam == 9 ? .5 + .5 * sin(q.x * 260.) : (.5 + .5 * sin(q.x * 420.)) * (.5 + .5 * sin(q.y * 420.)), fl = smoothstep(.9, .2, max(fwidth(q.x), fwidth(q.y)) * 260.); st = mix(.5, st, fl); cv *= .72 + .5 * st; float p = fam == 9 ? uFeux.x : fam == 10 ? uFeux.y : fam == 11 ? uFeux.z : uFeux.w; lueur = (fam == 9 ? vec3(1., .86, .62) * 9. : fam == 10 ? vec3(1., .012, .006) * 1.7 : fam == 11 ? vec3(1., .28, .01) * 2.6 : vec3(1., .95, .85) * 3.) * p * (.55 + .7 * st); }
      if (fam == 6 || fam == 7) { cv *= .82 + .36 * nf.a; rug += (ng.g - .5) * .2; }
      if (fam == 14) { float tr = sin(vB.z * 900. + vB.x * 300.) * sin(vB.y * 900.); cv *= .86 + .28 * ng.r + .04 * tr * smoothstep(.004, .0005, length(bx) + length(by)); }
      if (fam == 4) { cv *= .8 + .5 * nf.r; rug += (nf.g - .5) * .16; }
      if (fam == 3 || fam == 8) { cv *= .85 + .4 * nf.a; rug += (nf.a - .5) * .12; }
      if (fam == 2 || fam == 17 || fam == 5) { rug += (ng.g - .4) * .26; cv = mix(cv, cv * vec3(.72, .60, .46), smoothstep(.62, .8, ng.b) * .5); }
      cv *= mix(.16, 1., smoothstep(.25, .75, joint));
      // chocs : tôle à nu, éclats autour des plis ; impacts de balles
      if (vBos > .02 && fam < 6) { float r = smoothstep(.55, .75, nf.r * .55 + ng.b * .3 + vBos * .42); cv = mix(cv, mix(vec3(.30, .30, .31), vec3(.17, .10, .07), nf.g), r * .85); cc *= 1. - r; rug = mix(rug, .5, r); met = mix(met, .7, r); }
      float dtr = 9.; for (int i = 0; i < ${NTROUS}; i++) { if (float(i) >= uNb.y) break; dtr = min(dtr, length(vB - uTrou[i].xyz) + (nf.r - .5) * .008); }
      if (dtr < .05) { float b = smoothstep(.028, .018, dtr); cv = mix(cv, vec3(.34), b); met = mix(met, .85, b); cc *= 1. - b; rug = mix(rug, .4, b); cv = mix(cv, vec3(.006), smoothstep(.0105, .008, dtr)); }
      // saleté : bas de caisse, creux, éclaboussures derrière les roues, poussière sur les plats
      float bas = exp(-max(vB.y - .12, 0.) * (3.1 / max(uCadre.y * .62, .7))), pl = max(vN0.y, 0.), s = uSale.a * (bas * 1.25 + (1. - ao) * .35 + pl * .16 + (fam == 4 ? .02 : fam == 15 ? .3 : 0.)); s = smoothstep(.34, .95, s + (ng.r - .5) * .75 + (nf.r - .5) * .35) * (fam == 13 || fam == 18 ? .15 : fam >= 9 && fam <= 12 ? .45 : .86); s *= mix(1., .55, uVue);
      cv = mix(cv, uSale.rgb * (.72 + .55 * nf.a), s); rug = mix(rug, .93, s); met *= 1. - s; cc *= 1. - s; lueur *= 1. - s * .5;
      // neige posée, sauf à l'abri du toit ; pluie qui perle
      float ng2 = uNeige * smoothstep(.45, .82, vHaut + (ng.r - .5) * .5) * smoothstep(.62, .86, ao); if (ng2 > .01) { float k = smoothstep(.3, .6, ng2 + (texture2D(uNoise, vB.xz * 1.37 + .3).r - .5) * .5); cv = mix(cv, vec3(.80, .85, .90), k); rug = mix(rug, .85, k); met *= 1. - k; cc *= 1. - k; lueur *= 1. - k; }
      float mou = uWet * smoothstep(.5, .8, ao) * (1. - ng2); if (mou > .01) { cv *= 1. - .28 * mou * (fam == 4 || fam == 14 || s > .2 ? 1. : .35); rug = mix(rug, min(rug, .16), mou * .75); }
      // carcasse brûlée
      if (uBrule > .01) { float k = uBrule * smoothstep(.12, .45, uBrule + nf.r * .4 - .2 + (1. - bas) * .3); vec3 cen = mix(vec3(.018, .017, .017), mix(vec3(.085, .045, .028), vec3(.17, .162, .155), smoothstep(.55, .75, ng.b)), smoothstep(.42, .66, ng.r)); cv = mix(cv, cen * (.6 + .8 * nf.a), k); rug = mix(rug, .92, k); met *= 1. - k * .8; cc *= 1. - k; lueur = mix(lueur, vec3(1., .24, .04) * smoothstep(.80, 1.0, nf.r * .55 + ng.g * .55 + .04 * sin(uTime * 3. + vB.x * 9.)) * nf.a * uBraise * .8, k); }
      diffuseColor.rgb = cv;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rug, .03, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = met;')
      .replace('#include <normal_fragment_maps>', /* glsl */`
      { float net = smoothstep(.0022, .0007, max(length(gx), length(gy))); float ht = joint * .0016 * net + (tole ? ng.g * .0016 : fam == 7 || fam == 8 || fam == 6 ? nf.b * .0012 : fam == 14 ? ng.g * .006 : 0.); if (vBos > .02) ht += vBos * (nf.r * .010 + ng.r * .02); if (uBrule > .1) ht += nf.r * .003; if (dtr < .05) ht -= smoothstep(.022, .008, dtr) * .004; float at = smoothstep(26., 5., length(vViewPosition)); normal = bossele(-vViewPosition, normal, dFdx(ht) * at, dFdy(ht) * at, faceDirection);
        if (vBos > .05) { vec3 fn = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); normal = normalize(mix(normal, fn * sign(dot(fn, normal)), min(.8, vBos))); } }`)
      .replace('#include <clearcoat_normal_fragment_maps>', '#ifdef USE_CLEARCOAT\n clearcoatNormal = normalize(mix(clearcoatNormal, normal, .55 + .45 * step(.05, vBos)));\n#endif')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\n material.clearcoat *= cc; material.clearcoatRoughness = max(material.clearcoatRoughness, .05 + .3 * smoothstep(.5, .9, ng.b));\n#endif')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += lueur + vec3(1., .9, .8) * uEclat * .5;')
      .replace('#include <aomap_fragment>', `float ambientOcclusion = mix(1., ao, .92); reflectedLight.indirectDiffuse *= ambientOcclusion;
      #if defined( USE_ENVMAP ) && defined( STANDARD )
        float dotNV = saturate(dot(geometryNormal, geometryViewDir)), so = computeSpecularOcclusion(dotNV, ao * ao, material.roughness); reflectedLight.indirectSpecular *= so;
        #ifdef USE_CLEARCOAT
          clearcoatSpecularIndirect *= mix(1., so, .8);
        #endif
      #endif`); };
  m.customProgramCacheKey = () => 'th-engin'; return m;
}
/** Vitres : reflets pleins, teinte légère, étoiles d'impact, puis trous et tessons. */
export function vitre(u) {
  const m = new THREE.MeshStandardMaterial({ roughness: .04, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); m.name = 'vitre';
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u, { uNoise: U.uNoise, uWet: U.uWet, uSnow: U.uSnow, uTime: U.uTime });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>${DECL}\nattribute vec4 aFam;`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvB = position; vN0 = normal; vM = 19.; vA = aFam.yzw; vBos = 0.;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvHaut = normalize((modelMatrix * vec4(objectNormal, 0.)).xyz).y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + FRAG)
      .replace('#include <map_fragment>', /* glsl */`
      vec3 an = abs(vN0); vec2 q = an.y > .75 ? vB.xz : an.x > an.z ? vB.zy : vB.xy; vec4 ng = texture2D(uNoise, q * .62 + uGraine), nf = texture2D(uNoise, q * 3.7); float al = mix(.30, .045, uVue), fel = 0., givre = 0.;
      float casse = max(uCasse, uBrule), w = fwidth(q.x) + fwidth(q.y);
      for (int i = 0; i < ${NTROUS}; i++) { if (float(i) >= uNb.y) break; vec3 d3 = vB - uTrou[i].xyz; if (dot(d3, d3) > .36) continue; vec2 d = an.x > an.z ? d3.zy : d3.xy; float r = length(d), a = atan(d.y, d.x), k = float(i) * 1.7; if (r < .012 + .01 * nf.r) discard;
        float ra = abs(fract(a * 1.7507 + k + .35 * sin(a * 3. + k) + (ng.r - .5) * r * 3.) - .5) * r / 1.7507, co = abs(fract(r * 13. + .5 * sin(a * 5. + k)) - .5) / 13.; fel = max(fel, smoothstep(.0009 + w * .8, .0002, ra) * .8 * smoothstep(.55 - .2 * nf.g, .05, r)); fel = max(fel, smoothstep(.0008 + w * .8, .0002, co) * .7 * smoothstep(.22, .04, r) * step(.35, nf.r)); givre = max(givre, smoothstep(.06, .015, r)); }
      if (casse > .35) { vec2 g = q * 9. + ng.rg * 1.4, ic = floor(g); float m1 = 9., m2 = 9.; vec2 mi = ic; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = ic + vec2(x, y); vec2 o = fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 43758.5); float d = length(c + o - g); if (d < m1) { m2 = m1; m1 = d; mi = c; } else m2 = min(m2, d); }
        float h = fract(sin(dot(mi, vec2(41.3, 289.1)) + uGraine) * 9137.), k = smoothstep(.35, 1., casse), bord = m2 - m1; if (h < k * k * 1.02 - .06) discard; fel = max(fel, smoothstep(.018 + w * 8., .004, bord) * .75 * step(1. - k * 1.4, h * .6 + ng.r * .5)); }
      float bas = exp(-max(vB.y - .9, 0.) * 5.), s = uSale.a * smoothstep(.4, .9, bas * .5 + ng.r * .65 + nf.r * .2) * mix(.38, .16, uVue), nei = uNeige * smoothstep(.35, .75, vHaut * 1.3 + ng.r * .4) * (1. - uVue * .85) * .9;
      vec3 cv = mix(vec3(.018, .028, .027), uSale.rgb, s / (s + al)); al = al + s; cv = mix(cv, vec3(.8, .85, .9), nei); al = mix(al, .95, nei); cv = mix(cv, vec3(.62, .68, .68), max(fel, givre * .7)); al = mix(al, .85, max(fel * .8, givre * .7)); cv = mix(cv, vec3(.01), uBrule); al = mix(al, .8, uBrule); diffuseColor = vec4(cv * al, al); vec3 bosses = vec3(0.);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(.03 + s * .8 + nei * .8 + givre * .4 + uBrule * .5 + uWet * nf.a * .1, .03, 1.);')
      .replace('#include <normal_fragment_maps>', '{ float ht = ng.g * .0012 + fel * .0015 + uWet * smoothstep(.6, .75, nf.r) * .0012 * (1. - uVue * .4); float at = smoothstep(20., 3., length(vViewPosition)); normal = bossele(-vViewPosition, normal, dFdx(ht) * at, dFdy(ht) * at, faceDirection); }')
      .replace('#include <opaque_fragment>', `outgoingLight = totalDiffuse + totalSpecular * (uVue > .5 ? .55 : 1.); { float fr = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 4.); diffuseColor.a = mix(diffuseColor.a, 1., fr * mix(.7, .3, uVue)); }\n#include <opaque_fragment>`)
      .replace('#include <fog_fragment>', '#ifdef USE_FOG\n { vec4 tf = thFog(vFogView); gl_FragColor.rgb = mix(gl_FragColor.rgb, tf.rgb * gl_FragColor.a, tf.a); }\n#endif'); };
  m.customProgramCacheKey = () => 'th-vitre'; return m;
}
/** Engin fantôme : verre froid, lignes de balayage, dissolution. Deux passes : profondeur puis couleur. */
export function spectre(couleur = 0x9fd8e6) {
  const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uCol: { value: new THREE.Color(couleur) }, uFond: { value: 1 }, uEclat: { value: 0 }, uFeux: { value: new THREE.Vector4() }, uGraine: { value: Math.random() * 40 } }]); u.uTime = U.uTime; u.uNoise = U.uNoise;
  const vs = /* glsl */`#include <common>
    #include <skinning_pars_vertex>
    #include <fog_pars_vertex>
    #include <logdepthbuf_pars_vertex>
    varying vec3 vB, vV, vN, vP; varying float vAo; flat varying float vM; attribute vec4 aFam;
    void main() {
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      vB = position; vM = floor(aFam.x * 255. + .5); vAo = aFam.y; vN = normalMatrix * objectNormal; vec4 wp = modelMatrix * vec4(transformed, 1.); vP = wp.xyz; vec4 mvPosition = viewMatrix * wp; vV = -mvPosition.xyz; gl_Position = projectionMatrix * mvPosition;
      #include <logdepthbuf_vertex>
      #include <fog_vertex>
    }`, tete = `#include <common>\n#include <logdepthbuf_pars_fragment>\nuniform float uFond, uTime, uEclat, uGraine; uniform vec3 uCol; uniform vec4 uFeux; uniform sampler2D uNoise; varying vec3 vB, vV, vN, vP; varying float vAo; flat varying float vM;`, dis = 'float dn = texture2D(uNoise, vB.zy * .9 + vB.x * .5 + uGraine).r * .7 + texture2D(uNoise, vB.xy * 3.1 + vB.z).a * .3, cut = (1. - uFond) * 1.2 - .12; if (dn < cut) discard;';
  const fond = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: `${tete}\nvoid main() {\n#include <logdepthbuf_fragment>\n${dis} gl_FragColor = vec4(0.); }`, colorWrite: false, transparent: true, fog: false });
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, transparent: true, depthWrite: false, fog: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fragmentShader: /* glsl */`${tete}
    #include <fog_pars_fragment>
    void main() {
      #include <logdepthbuf_fragment>
      ${dis}
      vec3 N = normalize(vN), V = normalize(vV); if (!gl_FrontFacing) N = -N; float nv = saturate(dot(N, V)), fr = pow(1. - nv, 2.4), dist = length(vV); vec4 g = texture2D(uNoise, vB.zy * .8 + vB.x * .3 + vec2(0., uTime * .03));
      float up = .5 + .5 * dot(N, normalize((viewMatrix * vec4(.25, 1., .15, 0.)).xyz)), py = vP.y * 170. - uTime * 11., sc = mix(.5, .5 + .5 * sin(py), saturate(1.4 - fwidth(py) * .55)), ba = pow(saturate(1. - abs(fract(vB.z * .16 - uTime * .33 + uGraine) - .5) * 2.), 24.), verre = step(18.5, vM) * step(vM, 19.5);
      vec3 c = mix(uCol * uCol * vec3(.10, .16, .22), uCol * .20, up * up * (.25 + .75 * vAo)) * (.7 + .8 * g.r) * (.72 + .28 * sc) * (.35 + .65 * vAo) + uCol * uCol * (fr * 1.35 + ba * .5); c += uCol * pow(saturate(dot(reflect(-V, N), normalize((viewMatrix * vec4(-.4, .8, -.3, 0.)).xyz))), 40.) * .8;
      float al = saturate(.42 + .22 * vAo * up + fr * .45) * (.86 + .14 * sc) * mix(1., .3, verre); c *= mix(1., .5, verre);
      if (vM > 8.5 && vM < 9.5) { c += mix(uCol, vec3(1.), .6) * uFeux.x * 3.; al = 1.; } if (vM > 9.5 && vM < 10.5) c += uCol * (.4 + uFeux.y * 2.5);
      float e = smoothstep(.12, .0, dn - cut) * step(.02, 1. - uFond); c += mix(uCol, vec3(1.), .5) * e * 3.; al = max(al, e); c += vec3(1., .95, .9) * uEclat * (.25 + fr * 2.); float A = mix(.12, 1., smoothstep(.5, 2., dist)); vec4 o = vec4(c * A, al * A);
      #ifdef USE_FOG
        vec4 tf = thFog(vFogView); o.rgb = mix(o.rgb, tf.rgb * o.a, tf.a);
      #endif
      gl_FragColor = o;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  return { u, fond, mat };
}
