// Ciel : dôme sans profondeur, dégradé + photo HDR (moitié haute) + nuages animés éclairés + astre + étoiles + éclairs.
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { U } from './shared.js';

export function buildSky(ctx) {
  const loader = new HDRLoader(ctx.loader), hdr = {}, black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
  const v3 = () => ({ value: new THREE.Vector3() }), f = v => ({ value: v });
  const u = { uTime: U.uTime, uNoise: U.uNoise, uSun: U.uSunDir, uFlash: U.uFlash, uFlashDir: { value: new THREE.Vector3(0, 0.4, -1) }, uZ: v3(), uH: v3(), uLit: v3(), uDark: v3(), uDisc: v3(), uFogC: v3(), uGlow: v3(), uGain: v3(), uHdr: { value: black }, uHdrOn: f(0), uContr: f(1), uDerive: f(0), uOff: f(0), uCover: f(0.5), uSoft: f(0.2), uScale: f(0.5), uSpeed: f(0.01), uStars: f(0), uSize: f(0.9998), uHalo: f(1), uHaze: f(1), uVoile: f(10), uCi: f(0), uPas: f(0) /* tranches de nuage traversées ; 0 : nappe plate, en basse et moyenne */ };
  const mat = new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: true,
    vertexShader: `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 );
      #ifdef USE_REVERSED_DEPTH_BUFFER
        gl_Position = vec4( p.xy, 0.0, p.w );
      #else
        gl_Position = p.xyww;
      #endif
    }`,
    fragmentShader: /* glsl */`
      varying vec3 vD; uniform sampler2D uNoise, uHdr; uniform vec3 uSun, uZ, uH, uLit, uDark, uDisc, uFogC, uGlow, uGain, uFlashDir; uniform float uTime, uHdrOn, uContr, uDerive, uOff, uCover, uSoft, uScale, uSpeed, uStars, uSize, uHalo, uHaze, uVoile, uFlash, uPas, uCi;
      float gros( vec2 p, float t ) { return texture2D( uNoise, p * 0.16 + t * 0.1 ).r * 0.56 + texture2D( uNoise, p * 0.43 - t * 0.07 ).g * 0.27; }
      float cl( vec2 p ) { vec2 w = texture2D( uNoise, p * 0.11 + uTime * uSpeed * 0.05 ).rg - 0.5; p += w * 0.55; float t = uTime * uSpeed;
        return texture2D( uNoise, p * 0.16 + t * 0.1 ).r * 0.56 + texture2D( uNoise, p * 0.43 - t * 0.07 ).g * 0.27 + texture2D( uNoise, p * 1.17 + t * 0.05 ).r * 0.13 + texture2D( uNoise, p * 3.1 ).g * 0.04; }
      void main() {
        vec3 d = normalize( vD ); float y = max( d.y, 0.0 ), sd = max( dot( d, uSun ), 0.0 );
        vec3 c = mix( uH, uZ, 1.0 - pow( 1.0 - y, 2.6 ) );
        if ( uHdrOn > 0.0 ) { vec2 uv = vec2( atan( d.z, d.x ) * 0.15915494 + 0.5 + uOff + uTime * uDerive, clamp( asin( y ) * 0.63661977, 0.004, 0.996 ) ); vec3 ph = pow( texture2D( uHdr, uv ).rgb, vec3( uContr ) ) * uGain; ph *= 1.0 + uFlash * 1.6 * ( 0.35 + 2.6 * pow( max( dot( d, normalize( uFlashDir ) ), 0.0 ), 7.0 ) ); /* l'éclair allume les nuages de la photo */ c = mix( c, ph, uHdrOn ); }
        if ( uStars > 0.0 && d.y > 0.0 ) { vec3 q = d * 190.0, i = floor( q ); float h = fract( sin( dot( i, vec3( 12.989, 78.233, 37.719 ) ) ) * 43758.545 ); vec3 o = fract( q ) - 0.5; c += uStars * step( 0.9955, h ) * smoothstep( 0.32, 0.0, length( o ) ) * vec3( 0.7, 0.82, 1.0 ) * ( h - 0.9955 ) * 260.0; }
        // halo et disque
        vec3 disc = uDisc * smoothstep( uSize, uSize + ( 1.0 - uSize ) * 0.45, dot( d, uSun ) );
        vec3 halo = uGlow * uHalo * ( 0.45 * pow( sd, 6.0 ) + 0.9 * pow( sd, 60.0 ) + 2.2 * pow( sd, 900.0 ) );
        c += halo * 0.55;
        if ( uCi > 0.0 && d.y > 0.02 ) { // cirrus : voiles de glace très haut, peignés par le vent, sous les vrais nuages
          vec2 q = d.xz / ( d.y + 0.24 ), r = vec2( q.x * 0.86 + q.y * 0.5, q.y * 0.86 - q.x * 0.5 ); r += ( texture2D( uNoise, q * 0.09 + 0.4 ).rg - 0.5 ) * 0.9; float t = uTime * uSpeed * 0.3;
          float m = smoothstep( 0.44, 0.74, texture2D( uNoise, r * 0.075 + vec2( 0.17, t * 0.02 ) ).r ), f1 = texture2D( uNoise, r * vec2( 0.10, 0.62 ) + t * 0.03 ).g, f2 = texture2D( uNoise, r * vec2( 0.31, 1.9 ) + 0.3 ).r, f3 = texture2D( uNoise, r * vec2( 0.9, 4.3 ) ).g;
          float v = m * smoothstep( 0.30, 0.86, f1 * 0.5 + f2 * 0.34 + f3 * 0.2 ) * smoothstep( 0.02, 0.22, d.y ); c = mix( c, mix( uLit, c, 0.25 ) * ( 0.82 + 0.5 * pow( sd, 8.0 ) ), v * uCi ); }
        // nuages : densité, puis ombrage par différence vers l'astre
        if ( uSoft > 0.0 && d.y > 0.01 ) {
          vec2 p = d.xz / ( d.y + 0.16 ) / uScale; float cov = uCover - 0.05 * smoothstep( 0.5, 0.1, d.y ), al; vec3 cc;
          vec2 l = ( uSun.xz - d.xz * max( 0.0, dot( d.xz, uSun.xz ) ) * 0.4 ) * 0.42 / uScale * 0.5; float silver = pow( sd, 10.0 );
          if ( uPas > 0.5 ) { // nuages en volume : on traverse la couche, bosses arrondies en haut, base plus plate ; chaque tranche reçoit sa lumière à travers celles qui la séparent de l'astre
            cov += 0.035 + 0.10 * pow( sd, 30.0 ) * smoothstep( 0.24, 0.36, uCover ) + 0.25 * smoothstep( 0.7, 0.84, uCover ) /* grand beau : pas de miettes de nuage */; float ep = min( 0.30, 0.85 / max( length( p ), 0.1 ) ), couvert = smoothstep( 0.62, 0.3, uCover ) * ( 0.4 + 0.6 * smoothstep( 0.05, 0.45, uCover ) ), t = uTime * uSpeed, T = 1.0, S = 0.0, pas = 1.0 / uPas, j = fract( 52.9829189 * fract( dot( gl_FragCoord.xy + 5.588 * floor( mod( uTime * 60.0, 64.0 ) ), vec2( 0.06711056, 0.00583715 ) ) ) );
            vec2 w = ( texture2D( uNoise, p * 0.11 + t * 0.05 ).rg - 0.5 ) * 0.55; float larg = max( uSoft * 0.6, 0.085 ), A = 0.0;
            for ( int i = 0; i < 16; i++ ) { if ( float( i ) >= uPas || T < 0.03 ) break;
              float h = ( float( i ) + j ) * pas; vec2 q = p * ( 1.0 + ep * h ) + w; float g = gros( q, t ), seuil = cov + 0.17 * h * h + 0.05 * smoothstep( 0.22, 0.0, h ) - 0.02;
              if ( g + 0.20 < seuil ) continue; // rien à cette hauteur : pas de détail à lire
              float x = g + ( 0.62 - texture2D( uNoise, q * 0.47 + vec2( t * 0.05 + h * 0.10, h * 0.07 ) ).b ) * 0.17 + 0.055 + ( 0.6 - texture2D( uNoise, q * 1.31 + vec2( - h * 0.23, h * 0.17 ) ).b ) * 0.085 + 0.035 + /* cellules retournées : bourgeons ronds */ ( texture2D( uNoise, q * 8.3 + vec2( h * 1.9, - h * 1.3 ) ).g - 0.5 ) * 0.075 - 0.024 + ( texture2D( uNoise, q * 19.0 - h ).r - 0.5 ) * 0.035, dn = smoothstep( seuil, seuil + larg, x ); if ( dn <= 0.0 ) continue;
              float o1 = smoothstep( seuil + 0.02, seuil + 0.02 + larg, gros( q + l * 0.22, t ) + 0.10 ), o2 = smoothstep( cov + 0.06, cov + 0.06 + larg * 1.3, gros( q + l * 0.85, t ) + 0.085 );
              float tau = ( 1.35 * o1 + 1.6 * o2 ) * ( 1.0 - 0.55 * h ) + dn * ( 1.0 - h ) * 1.5, li = 0.86 * exp( - 1.7 * tau ) + 0.14 * exp( - 0.4 * tau ); // diffusion multiple : une part de la lumière va loin
              li *= mix( 1.0, 1.0 - exp( - 5.0 * dn ), 0.4 ); li += 0.10 * h + 0.30 * couvert * exp( - 6.5 * max( x - seuil, 0.0 ) ); // creux moins éclairés que les bosses ; le dessus voit le ciel ; sous un plafond d'orage, les ventres minces laissent passer le jour
              float a = 1.0 - exp( - dn * 13.0 * pas ); S += T * a * li; A += T * a; T *= 1.0 - a; }
            float sh = A > 0.0 ? S / A : 0.0; al = smoothstep( 0.0, 0.94, A ); cc = mix( uDark, uLit, clamp( sh * 1.75, 0.0, 1.15 ) ) + uLit * silver * uHalo * 0.6 * ( 0.35 + 2.4 * T ) * ( 0.4 + 0.9 * sh );
            cc += uFlash * vec3( 0.75, 0.86, 1.15 ) * ( 0.25 + 2.6 * pow( max( dot( d, normalize( uFlashDir ) ), 0.0 ), 7.0 ) ) * ( 0.25 + sh + 0.5 * al );
          } else {
            float a = cl( p ), dn = smoothstep( cov, cov + uSoft, a ), b = cl( p + l * 0.35 ), b2 = cl( p + l );
            float sh = exp( - 3.4 * max( 0.0, smoothstep( cov, cov + uSoft, b ) * 0.6 + smoothstep( cov, cov + uSoft, b2 ) * 0.6 ) * mix( 0.55, 1.0, dn ) ), thin = 1.0 - dn;
            cc = mix( uDark, uLit, clamp( sh * 0.9 + 0.25 * thin, 0.0, 1.0 ) ) + uLit * silver * ( 0.35 + 2.4 * thin ) * uHalo * 0.6; cc *= 0.82 + 0.36 * texture2D( uNoise, p * 0.8 ).a;
            cc += uFlash * vec3( 0.75, 0.86, 1.15 ) * ( 0.25 + 2.6 * pow( max( dot( d, normalize( uFlashDir ) ), 0.0 ), 7.0 ) ) * ( 0.35 + dn ); al = dn;
          }
          al *= smoothstep( 0.01, 0.14, d.y ) * mix( 1.0, 0.7, uHdrOn ); c = mix( c + disc, cc, al * 0.97 );
        } else c += disc;
        // voile d'horizon, accordé au brouillard
        vec3 fc = uFogC + uGlow * ( 0.35 * sd * sd * sd + 0.9 * pow( sd, 24.0 ) ) * uHaze;
        c = mix( c, fc, exp( - y * uVoile ) );
        if ( d.y < 0.0 ) c = mix( fc, fc * 0.55, smoothstep( 0.0, -0.5, d.y ) );
        c += uFlash * vec3( 0.02, 0.026, 0.036 );
        gl_FragColor = vec4( max( c, 0.0 ), 1.0 );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat); mesh.frustumCulled = false; mesh.renderOrder = 1000; /* après tout l'opaque : on ne calcule que le ciel visible */ mesh.matrixAutoUpdate = false; mesh.name = 'ciel';
  async function load(name) { if (!hdr[name]) { const t = hdr[name] = await loader.loadAsync(`assets/hdr/${name}.hdr`); t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; } return hdr[name]; }
  async function set(L) {
    const s = L.sky; if (s.hdr) { u.uHdr.value = await load(s.hdr); u.uHdrOn.value = 1; u.uOff.value = s.sunU - (Math.atan2(Math.sin(L.sun.az), Math.cos(L.sun.az)) / (2 * Math.PI) + 0.5); u.uGain.value.fromArray(s.gain); u.uContr.value = s.contraste ?? 1; u.uDerive.value = s.derive ?? 0; } else { u.uHdrOn.value = 0; u.uHdr.value = black; }
    u.uZ.value.fromArray(s.zenith); u.uH.value.fromArray(s.horizon); u.uLit.value.fromArray(s.lit); u.uDark.value.fromArray(s.dark); u.uDisc.value.fromArray(s.disc); u.uFogC.value.fromArray(L.fog.color); u.uGlow.value.fromArray(L.fog.glowColor);
    u.uCover.value = s.cover; u.uSoft.value = s.soft; u.uScale.value = s.scale; u.uSpeed.value = s.speed * 10; u.uStars.value = s.stars; u.uSize.value = s.discSize; u.uHalo.value = s.halo; u.uHaze.value = L.fog.glow; u.uCi.value = s.cirrus ?? 0; u.uVoile.value = s.voile ?? 13 - 6.5 * L.fog.glow; // voile : plus petit, l'horizon monte plus haut
  }
  return { mesh, set, load, uniforms: u, qualite(q) { u.uPas.value = { high: 9, ultra: 16 }[q] ?? 0; } };
}
