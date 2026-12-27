// Ciel : dôme sans profondeur, dégradé + photo HDR (moitié haute) + nuages animés éclairés + astre + étoiles + éclairs.
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { U } from './shared.js';

export function buildSky(ctx) {
  const loader = new HDRLoader(ctx.loader), hdr = {}, black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
  const v3 = () => ({ value: new THREE.Vector3() }), f = v => ({ value: v });
  const u = { uTime: U.uTime, uNoise: U.uNoise, uSun: U.uSunDir, uFlash: U.uFlash, uFlashDir: { value: new THREE.Vector3(0, 0.4, -1) }, uZ: v3(), uH: v3(), uLit: v3(), uDark: v3(), uDisc: v3(), uFogC: v3(), uGlow: v3(), uGain: v3(), uHdr: { value: black }, uHdrOn: f(0), uOff: f(0), uCover: f(0.5), uSoft: f(0.2), uScale: f(0.5), uSpeed: f(0.01), uStars: f(0), uSize: f(0.9998), uHalo: f(1), uHaze: f(1), uVoile: f(10) };
  const mat = new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: true,
    vertexShader: `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 );
      #ifdef USE_REVERSED_DEPTH_BUFFER
        gl_Position = vec4( p.xy, 0.0, p.w );
      #else
        gl_Position = p.xyww;
      #endif
    }`,
    fragmentShader: /* glsl */`
      varying vec3 vD; uniform sampler2D uNoise, uHdr; uniform vec3 uSun, uZ, uH, uLit, uDark, uDisc, uFogC, uGlow, uGain, uFlashDir; uniform float uTime, uHdrOn, uOff, uCover, uSoft, uScale, uSpeed, uStars, uSize, uHalo, uHaze, uVoile, uFlash;
      float cl( vec2 p ) { vec2 w = texture2D( uNoise, p * 0.11 + uTime * uSpeed * 0.05 ).rg - 0.5; p += w * 0.55; float t = uTime * uSpeed;
        return texture2D( uNoise, p * 0.16 + t * 0.1 ).r * 0.56 + texture2D( uNoise, p * 0.43 - t * 0.07 ).g * 0.27 + texture2D( uNoise, p * 1.17 + t * 0.05 ).r * 0.13 + texture2D( uNoise, p * 3.1 ).g * 0.04; }
      void main() {
        vec3 d = normalize( vD ); float y = max( d.y, 0.0 ), sd = max( dot( d, uSun ), 0.0 );
        vec3 c = mix( uH, uZ, 1.0 - pow( 1.0 - y, 2.6 ) );
        if ( uHdrOn > 0.0 ) { vec2 uv = vec2( atan( d.z, d.x ) * 0.15915494 + 0.5 + uOff, clamp( asin( y ) * 0.63661977, 0.004, 0.996 ) ); c = mix( c, texture2D( uHdr, uv ).rgb * uGain, uHdrOn ); }
        if ( uStars > 0.0 && d.y > 0.0 ) { vec3 q = d * 190.0, i = floor( q ); float h = fract( sin( dot( i, vec3( 12.989, 78.233, 37.719 ) ) ) * 43758.545 ); vec3 o = fract( q ) - 0.5; c += uStars * step( 0.9955, h ) * smoothstep( 0.32, 0.0, length( o ) ) * vec3( 0.7, 0.82, 1.0 ) * ( h - 0.9955 ) * 260.0; }
        // halo et disque
        vec3 disc = uDisc * smoothstep( uSize, uSize + ( 1.0 - uSize ) * 0.45, dot( d, uSun ) );
        vec3 halo = uGlow * uHalo * ( 0.45 * pow( sd, 6.0 ) + 0.9 * pow( sd, 60.0 ) + 2.2 * pow( sd, 900.0 ) );
        c += halo * 0.55;
        // nuages : densité, puis ombrage par différence vers l'astre
        if ( uSoft > 0.0 && d.y > 0.01 ) {
          vec2 p = d.xz / ( d.y + 0.16 ) / uScale; float a = cl( p ), cov = uCover - 0.05 * smoothstep( 0.5, 0.1, d.y ), dn = smoothstep( cov, cov + uSoft, a );
          vec2 l = ( uSun.xz - d.xz * max( 0.0, dot( d.xz, uSun.xz ) ) * 0.4 ) * 0.42 / uScale * 0.5; float b = cl( p + l * 0.35 ), b2 = cl( p + l );
          float sh = exp( - 3.4 * max( 0.0, smoothstep( cov, cov + uSoft, b ) * 0.6 + smoothstep( cov, cov + uSoft, b2 ) * 0.6 ) * mix( 0.55, 1.0, dn ) );
          float thin = 1.0 - dn, silver = pow( sd, 10.0 ) * ( 0.35 + 2.4 * thin );
          vec3 cc = mix( uDark, uLit, clamp( sh * 0.9 + 0.25 * thin, 0.0, 1.0 ) ) + uLit * silver * uHalo * 0.6; cc *= 0.82 + 0.36 * texture2D( uNoise, p * 0.8 ).a;
          cc += uFlash * vec3( 0.75, 0.86, 1.15 ) * ( 0.25 + 2.6 * pow( max( dot( d, normalize( uFlashDir ) ), 0.0 ), 7.0 ) ) * ( 0.35 + dn );
          float al = dn * smoothstep( 0.01, 0.14, d.y ) * mix( 1.0, 0.7, uHdrOn ); c = mix( c + disc, cc, al * 0.97 );
        } else c += disc;
        // voile d'horizon, accordé au brouillard
        vec3 fc = uFogC + uGlow * ( 0.35 * sd * sd * sd + 0.9 * pow( sd, 24.0 ) ) * uHaze;
        c = mix( c, fc, exp( - y * uVoile ) * 0.96 );
        if ( d.y < 0.0 ) c = mix( fc, fc * 0.55, smoothstep( 0.0, -0.5, d.y ) );
        c += uFlash * vec3( 0.02, 0.026, 0.036 );
        gl_FragColor = vec4( max( c, 0.0 ), 1.0 );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat); mesh.frustumCulled = false; mesh.renderOrder = -1000; mesh.matrixAutoUpdate = false; mesh.name = 'ciel';
  async function load(name) { if (!hdr[name]) { const t = hdr[name] = await loader.loadAsync(`assets/hdr/${name}.hdr`); t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; } return hdr[name]; }
  async function set(L) {
    const s = L.sky; if (s.hdr) { u.uHdr.value = await load(s.hdr); u.uHdrOn.value = 1; u.uOff.value = s.sunU - (Math.atan2(Math.sin(L.sun.az), Math.cos(L.sun.az)) / (2 * Math.PI) + 0.5); u.uGain.value.fromArray(s.gain); } else { u.uHdrOn.value = 0; u.uHdr.value = black; }
    u.uZ.value.fromArray(s.zenith); u.uH.value.fromArray(s.horizon); u.uLit.value.fromArray(s.lit); u.uDark.value.fromArray(s.dark); u.uDisc.value.fromArray(s.disc); u.uFogC.value.fromArray(L.fog.color); u.uGlow.value.fromArray(L.fog.glowColor);
    u.uCover.value = s.cover; u.uSoft.value = s.soft; u.uScale.value = s.scale; u.uSpeed.value = s.speed * 10; u.uStars.value = s.stars; u.uSize.value = s.discSize; u.uHalo.value = s.halo; u.uHaze.value = L.fog.glow; u.uVoile.value = s.voile ?? 13 - 6.5 * L.fog.glow; // voile : plus petit, l'horizon monte plus haut
  }
  return { mesh, set, load, uniforms: u };
}
