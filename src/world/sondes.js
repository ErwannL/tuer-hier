// Éclairage indirect cuit au chargement de chaque époque : un volume de sondes couvre le niveau. Chaque sonde garde la part de ciel qu'elle voit
// (moyenne et direction, harmoniques d'ordre 1) et la lumière du soleil qui rebondit autour d'elle. Les blocs de three greffés par shared.js le lisent :
// toutes les matières éclairées du jeu en profitent. Général : le volume se cale sur les solides du site, aucune supposition sur le lieu.
import * as THREE from 'three';
import { SONDES } from './shared.js';
import { COUCHE_OMBRE } from './lots.js';

// x × y × z sondes, directions du ciel, côté des cartes de profondeur. Mémoire : 5 octets par sonde (medium 2, high 5, ultra 11 Mo).
const TAILLES = { medium: [112, 28, 112, 14, 512], high: [160, 36, 160, 26, 768], ultra: [216, 48, 216, 48, 1024] };
const FS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';

export function createSondes(ctx) {
  const R = ctx.renderer, scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), noir = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }); scene.overrideMaterial = noir; scene.matrixWorldAutoUpdate = false; cam.matrixAutoUpdate = true; cam.layers.set(COUCHE_OMBRE);
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quad = new THREE.Mesh(tri), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad);
  const u = { tD: { value: null }, uM: { value: new THREE.Matrix4() }, uN: { value: new THREE.Vector4() }, uLo: { value: new THREE.Vector3() }, uPas: { value: new THREE.Vector3() }, uDir: { value: new THREE.Vector4() }, uBiais: { value: 0 }, uTx: { value: 0 } };
  // une direction : chaque texel de l'atlas est une sonde ; elle voit le ciel si rien n'est plus proche de lui qu'elle
  const mAcc = new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, vertexShader: FS, fragmentShader: `uniform sampler2D tD; uniform mat4 uM; uniform vec4 uN, uDir; uniform vec3 uLo, uPas; uniform float uBiais, uTx;
    void main() { vec2 q = floor( gl_FragCoord.xy ), t = floor( q / uN.xz ), c = q - t * uN.xz; float k = t.y * uN.w + t.x; if ( k >= uN.y ) discard; vec3 p = uLo + ( vec3( c.x, k, c.y ) + 0.5 ) * uPas; vec3 s = ( uM * vec4( p, 1.0 ) ).xyz * 0.5 + 0.5; float v = 0.0;
      for ( int i = 0; i < 4; i ++ ) v += step( s.z - uBiais, texture2D( tD, s.xy + ( vec2( i & 1, i >> 1 ) - 0.5 ) * uTx ).x ); gl_FragColor = vec4( uDir.xyz, 1.0 ) * v * 0.25 * uDir.w; }` });
  // relevé : une tranche du volume ; les sondes enfermées dans un mur reprennent leurs voisines pour ne pas salir la face éclairée
  const lire = `uniform sampler2D tA; uniform vec4 uN; uniform float uK; vec4 S( vec3 c ) { c = clamp( c, vec3( 0.0 ), uN.xyz - 1.0 ); return texelFetch( tA, ivec2( c.xz + vec2( mod( c.y, uN.w ), floor( c.y / uN.w ) ) * uN.xz ), 0 ); }`;
  const ur = { tA: { value: null }, uN: u.uN, uK: { value: 0 } };
  const mCiel = new THREE.ShaderMaterial({ uniforms: ur, depthTest: false, depthWrite: false, vertexShader: FS, fragmentShader: `${lire} void main() { vec3 c = vec3( floor( gl_FragCoord.x ), uK, floor( gl_FragCoord.y ) ); vec4 a = S( c ), m = vec4( 0.0 ); float w = 0.0;
      for ( int i = 0; i < 6; i ++ ) { vec3 o = vec3( 0.0 ); o[ i >> 1 ] = float( ( i & 1 ) * 2 - 1 ); vec4 b = S( c + o ); float k = 0.02 + b.a; m += b * k; w += k; } m /= w; if ( m.a > a.a ) a = mix( a, m, 0.75 ); else a = mix( a, m, 0.2 );
      gl_FragColor = vec4( a.xyz * 0.5 + 0.5, a.a ); }` });
  const mSol = new THREE.ShaderMaterial({ uniforms: ur, depthTest: false, depthWrite: false, vertexShader: FS, fragmentShader: `${lire} void main() { vec3 c = vec3( floor( gl_FragCoord.x ), uK, floor( gl_FragCoord.y ) ); float s = 0.0, w = 0.0; for ( int z = -2; z <= 2; z ++ ) for ( int y = -1; y <= 1; y ++ ) for ( int x = -2; x <= 2; x ++ ) { vec3 o = vec3( x, y, z ); float k = exp( - dot( o, o ) * 0.28 ); s += S( c + o ).a * k; w += k; } gl_FragColor = vec4( s / w, 0.0, 0.0, 1.0 ); }` });
  let D = null, A = null, taille = null, ciel = null, sol = null; const boite = new THREE.Box3(), c = new THREE.Vector3(), t = new THREE.Vector3(), cc = new THREE.Color();
  function cibles(T) {
    if (taille === T) return; liberer(); taille = T; const [X, Y, Z, , S] = T, W = Math.ceil(Math.sqrt(Y));
    D = new THREE.WebGLRenderTarget(S, S, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); D.depthTexture = new THREE.DepthTexture(S, S, THREE.UnsignedIntType);
    A = new THREE.WebGLRenderTarget(X * W, Z * Math.ceil(Y / W), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const vol = (format, nom) => { const v = new THREE.WebGL3DRenderTarget(X, Z, Y, { depthBuffer: false, format }); Object.assign(v.texture, { name: nom, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); return v; }; ciel = vol(THREE.RGBAFormat, 'sondes.ciel'); sol = vol(THREE.RedFormat, 'sondes.soleil');
    u.uN.value.set(X, Y, Z, W); u.tD.value = D.depthTexture; u.uTx.value = 1.5 / S; ur.tA.value = A.texture;
  }
  function liberer() { SONDES.on = 0; SONDES.ciel = SONDES.soleil = null; for (const x of [D, A, ciel, sol]) { x?.depthTexture?.dispose(); x?.dispose(); } D = A = ciel = sol = taille = null; }
  const passe = m => { quad.material = m; R.render(qs, qc); };
  /** Profondeur du décor vue depuis la direction d, puis comptage dans l'atlas. poids : part de cette direction. */
  function direction(d, poids, rayon) {
    cam.left = cam.bottom = -rayon; cam.right = cam.top = rayon; cam.near = 0; cam.far = rayon * 2 + 60; cam.position.copy(c).addScaledVector(d, rayon + 30); cam.up.set(Math.abs(d.y) > .95 ? 1 : 0, Math.abs(d.y) > .95 ? 0 : 1, 0); cam.lookAt(c); cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
    R.setRenderTarget(D); R.clear(); R.render(scene, cam);
    u.uM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); u.uDir.value.set(d.x, d.y, d.z, poids); u.uBiais.value = .35 / cam.far; R.setRenderTarget(A); passe(mAcc);
  }
  /** Cuit le volume. solides : maillages à compter (niveau, relief) ; soleil : direction. Rend false en qualité basse ou sans niveau. */
  function cuire(solides, soleil, Q = ctx.settings.quality) {
    const T = TAILLES[Q]; if (!T || !solides.length) { liberer(); return false; } cibles(T); const [X, Y, Z, ND] = T;
    boite.makeEmpty(); for (const o of solides) if (o.userData.borne !== false && o.cases) { const C = o.cases; for (let i = 0; i < C.n; i++) { const k = i * 4, r = C.c[k + 3]; if (r > 60) continue; t.set(C.c[k], C.c[k + 1], C.c[k + 2]); boite.expandByPoint(t); } } if (boite.isEmpty()) { liberer(); return false; }
    boite.min.x -= 14; boite.min.z -= 14; boite.max.x += 14; boite.max.z += 14; boite.min.y -= 6; boite.max.y = Math.min(boite.max.y + 8, boite.min.y + Y * 2.4); boite.getCenter(c); boite.getSize(t); u.uLo.value.copy(boite.min); u.uPas.value.set(t.x / X, t.y / Y, t.z / Z); const rayon = t.length() / 2 + 4;
    const cible = R.getRenderTarget(), auto = R.autoClear, ca = R.getClearAlpha(), so = R.shadowMap.autoUpdate, tm = R.toneMapping, parents = solides.map(o => o.layers.mask); R.getClearColor(cc); R.autoClear = false; R.shadowMap.autoUpdate = false; R.toneMapping = THREE.NoToneMapping; R.setClearColor(0, 0);
    scene.children.length = 0; scene.children.push(...solides); for (const o of solides) o.layers.enable(COUCHE_OMBRE);
    try {
      R.setRenderTarget(A); R.clear(); const d = new THREE.Vector3(); // ciel : directions réparties sur la demi-sphère
      for (let i = 0; i < ND; i++) { const y = (i + .5) / ND, r = Math.sqrt(1 - y * y), a = i * 2.39996; d.set(Math.cos(a) * r, Math.max(.06, y), Math.sin(a) * r).normalize(); direction(d, 1 / ND, rayon); }
      const tranches = (v, m) => { for (let k = 0; k < Y; k++) { ur.uK.value = k; R.setRenderTarget(v, k); passe(m); } }; tranches(ciel, mCiel);
      R.setRenderTarget(A); R.clear(); d.copy(soleil); if (d.y > .02) direction(d.normalize(), 1, rayon); tranches(sol, mSol);
    } finally { solides.forEach((o, i) => { o.layers.mask = parents[i]; }); scene.children.length = 0; R.setRenderTarget(cible); R.setClearColor(cc, ca); R.autoClear = auto; R.shadowMap.autoUpdate = so; R.toneMapping = tm; }
    Object.assign(SONDES, { ciel: ciel.texture, soleil: sol.texture, on: 1 }); Object.assign(SONDES.lo, { x: boite.min.x, y: boite.min.y, z: boite.min.z }); Object.assign(SONDES.inv, { x: 1 / t.x, y: 1 / t.y, z: 1 / t.z }); SONDES.pas = Math.max(t.x / X, t.y / Y) * .8; return true;
  }
  return { cuire, liberer, get pret() { return !!SONDES.on; } };
}
