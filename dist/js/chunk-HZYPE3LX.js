import{E as z,G as P,H as I,W as L,Y as S,aa as N,ha as m,qb as O,rb as q,sb as M,xa as G}from"./chunk-GBSASDRI.js";var U=[["beton",1.1],["metal",.9],["bois",.95],["peinture",1.9],["toile",.8],["grain",.8],["papier",.7],["gomme",.8],["brosse",.8],["eclats",2.2]],j=new N(new Uint8Array(U.length*4).fill(128),1,1,U.length);j.needsUpdate=!0;var J={tMic:{value:j},uNet:{value:1},uTime:{value:0},uSnow:{value:0},uWet:{value:0},uMirror:{value:0},uHaut:{value:1},uFlash:{value:0},uCam:{value:new S},uWind:{value:new S(1,0,.3)},uSunDir:{value:new S(0,1,0)},uSunCol:{value:new m(1,1,1)},uNoise:{value:null},uHeight:{value:null},uMask:{value:null},uPied:{value:null},uMonde:{value:new L(480,1.5)},uCoeur:{value:1},uNear:{value:null},uFar:{value:null},uGrassTint:{value:new m(1,1,1)},uGroundTint:{value:new m(1,1,1)},uRockTint:{value:new m(1,1,1)},uTreeTint:{value:new m(1,1,1)}},H={a:{x:0,y:.04,z:0,w:0},sun:{x:0,y:1,z:0},col:{x:1,y:1,z:1}},K={ciel:null,soleil:null,lo:{x:0,y:0,z:0},inv:{x:1,y:1,z:1},pas:2,on:0,oeil:J.uCam.value,rebond:{x:0,y:0,z:0}},C={thS:{value:K},thFogA:{value:H.a},thFogSun:{value:H.sun},thFogCol:{value:H.col}},te=()=>({fogColor:{value:new m},fogNear:{value:1},fogFar:{value:1e3},fogDensity:{value:0},...C}),k=!1;function oe(){if(k)return;k=!0;let e=O;e.fog_pars_vertex=`#ifdef USE_FOG
 varying float vFogDepth; varying vec3 vFogView;
#endif`,e.fog_vertex=`#ifdef USE_FOG
 vFogDepth = - mvPosition.z; vFogView = mvPosition.xyz;
#endif`,e.fog_pars_fragment=`#ifdef USE_FOG
    uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogView;
    #ifdef FOG_EXP2
      uniform float fogDensity;
    #else
      uniform float fogNear; uniform float fogFar;
    #endif
    uniform vec4 thFogA; uniform vec3 thFogSun; uniform vec3 thFogCol; // densit\xE9 basse, d\xE9croissance, altitude, lueur
    vec4 thFog( vec3 viewPos ) {
      float d = length( viewPos ); vec3 w = ( vec4( viewPos, 0.0 ) * viewMatrix ).xyz, dir = w / max( d, 1e-3 );
      #ifdef FOG_EXP2
        float od = fogDensity * d;
      #else
        float od = 3.0 * smoothstep( fogNear, fogFar, d );
      #endif
      if ( thFogA.y > 0.0 ) { float k = thFogA.y * w.y, a = thFogA.x * exp( - thFogA.y * max( cameraPosition.y - thFogA.z, -30.0 ) ); od += a * d * ( abs( k ) > 1e-3 ? ( 1.0 - exp( - k ) ) / k : 1.0 ); }
      float s = max( dot( dir, thFogSun ), 0.0 ); vec3 c = fogColor + thFogCol * thFogA.w * ( 0.35 * s * s * s + 0.9 * pow( s, 24.0 ) );
      return vec4( c, 1.0 - exp( - max( od, 0.0 ) ) );
    }
  #endif`,e.fog_fragment=`#ifdef USE_FOG
 { vec4 thF = thFog( vFogView ); gl_FragColor.rgb = mix( gl_FragColor.rgb, thF.rgb, thF.a ); }
#endif`,e.lights_fragment_begin=e.lights_fragment_begin.replace(/(#if \( NUM_POINT_LIGHTS > 0 \)[\s\S]*?)(RE_Direct\( directLight, geometryPosition[^;]*;)/,"$1if ( directLight.visible ) { $2 }"),e.lights_pars_begin+=`
  struct ThSondes { sampler3D ciel; sampler3D soleil; vec3 lo; vec3 inv; float pas; float on; vec3 oeil; vec3 rebond; }; uniform ThSondes thS;
  // x : lumi\xE8re diffuse re\xE7ue, y : reflet, par rapport \xE0 un lieu d\xE9gag\xE9 ; z : part du soleil renvoy\xE9 alentour
  vec3 thVoile( vec3 p, vec3 n, vec3 r ) {
    const vec3 libre = vec3( 1.3, 1.0, 0.0 ); vec3 q = ( thS.on > 1.5 ? thS.oeil : p + n * thS.pas ) - thS.lo; q = ( q * thS.inv ).xzy; vec3 e = smoothstep( vec3( 0.0 ), vec3( 0.04 ), min( q, 1.0 - q ) ); float dans = e.x * e.y * smoothstep( 1.0, 0.94, q.z ); if ( dans <= 0.0 ) return libre;
    vec4 s = texture( thS.ciel, q ); vec3 B = s.xyz * 2.0 - 1.0; float A = s.a, S = texture( thS.soleil, q ).r, h = 0.5 + 0.5 * n.y; if ( thS.on > 1.5 ) return mix( libre, vec3( 0.48 + 0.67 * A, 0.34 + 0.66 * A, 0.35 * S ), dans );
    float haut = clamp( ( 0.5 * A + dot( B, n ) ) / max( 0.5 + 0.5 * n.y, 0.2 ), 0.0, 1.1 ), bas = A * ( 0.45 + 0.55 * S ); // face au ciel, face au sol
    float d = pow( mix( bas, haut, h ), 0.8 ), hr = smoothstep( -0.25, 0.25, r.y ), v = clamp( ( 0.5 * A + 1.5 * dot( B, r ) ) / ( 0.5 + 0.75 * max( r.y, 0.0 ) ), 0.0, 1.0 );
    return mix( libre, vec3( 0.05 + 1.25 * d, 0.04 + 0.96 * mix( bas, v, hr ), S * ( 0.5 - 0.35 * n.y ) ), dans );
  }`,e.lights_fragment_maps+=`
  #if defined( RE_IndirectDiffuse )
  if ( thS.on > 0.5 ) {
    vec3 thP = cameraPosition + ( vec4( geometryPosition, 0.0 ) * viewMatrix ).xyz, thN = ( vec4( geometryNormal, 0.0 ) * viewMatrix ).xyz, thR = ( vec4( reflect( - geometryViewDir, geometryNormal ), 0.0 ) * viewMatrix ).xyz;
    vec3 thV = thVoile( thP, thN, thR ); irradiance = irradiance * thV.x + thS.rebond * thV.z; iblIrradiance *= thV.x;
    #if defined( RE_IndirectSpecular )
      radiance *= mix( thV.y, thV.x, material.roughness ); clearcoatRadiance *= thV.y;
    #endif
  }
  #endif`,Object.assign(q.fog,C);for(let r of Object.keys(M)){let t=M[r].uniforms;t?.fogColor&&Object.assign(t,C)}}function re(e=256){let r=new Uint8Array(e*e*4),t=91,s=()=>{t=t+1831565813|0;let a=Math.imul(t^t>>>15,1|t);return a=a+Math.imul(a^a>>>7,61|a)^a,((a^a>>>14)>>>0)/4294967296},R=(a,d)=>{let x=new Float32Array(e*e),p=.5,F=0;for(let o=0,i=a;o<d;o++,i*=2,p*=.5){let n=new Float32Array(i*i).map(s);F+=p;for(let h=0;h<e;h++){let E=h/e*i,b=E|0,g=E-b;g=g*g*g*(g*(g*6-15)+10);let T=b*i,_=(b+1)%i*i;for(let w=0;w<e;w++){let A=w/e*i,y=A|0,D=(y+1)%i,u=A-y;u=u*u*u*(u*(u*6-15)+10);let V=n[T+y]+(n[T+D]-n[T+y])*u,$=n[_+y]+(n[_+D]-n[_+y])*u;x[h*e+w]+=(V+($-V)*g)*p}}}let f=1e9,v=-1e9;for(let o of x)o<f&&(f=o),o>v&&(v=o);return x.map(o=>(o-f)/(v-f))},B=R(4,6),W=R(5,6),X=R(32,3),l=7,Y=Array.from({length:l*l},()=>[s(),s()]);for(let a=0;a<e;a++)for(let d=0;d<e;d++){let x=d/e*l,p=a/e*l,F=x|0,f=p|0,v=9;for(let i=-1;i<2;i++)for(let n=-1;n<2;n++){let h=Y[(f+i+l)%l*l+(F+n+l)%l],E=Math.hypot(F+n+h[0]-x,f+i+h[1]-p);E<v&&(v=E)}let o=a*e+d;r[o*4]=B[o]*255,r[o*4+1]=W[o]*255,r[o*4+2]=Math.min(1,v)*255,r[o*4+3]=X[o]*255}let c=new G(r,e,e);return c.wrapS=c.wrapT=z,c.magFilter=P,c.minFilter=I,c.generateMipmaps=!0,c.anisotropy=4,c.needsUpdate=!0,c}var ae=`
  uniform sampler2D uHeight; uniform vec2 uMonde;
  float groundY( vec2 p ) {
    vec2 q = clamp( ( p + uMonde.x * 0.5 ) / uMonde.y, vec2( 0.0 ), vec2( uMonde.x / uMonde.y - 0.001 ) ); ivec2 i = ivec2( q ); vec2 f = q - vec2( i );
    float a = texelFetch( uHeight, i, 0 ).r, b = texelFetch( uHeight, i + ivec2( 1, 0 ), 0 ).r, c = texelFetch( uHeight, i + ivec2( 0, 1 ), 0 ).r, d = texelFetch( uHeight, i + 1, 0 ).r;
    return f.x + f.y < 1.0 ? a + ( b - a ) * f.x + ( c - a ) * f.y : d + ( c - d ) * ( 1.0 - f.x ) + ( b - d ) * ( 1.0 - f.y );
  }`,ie=`
  uniform highp sampler2DArray tMic; uniform float uNet;
  vec4 micro( float l, vec2 p, vec2 dx, vec2 dy, float c ) { return textureGrad( tMic, vec3( p / c, l ), dx / c, dy / c ) - 0.502; }
  const mat2 MIC_R = mat2( 0.8, 0.6, -0.6, 0.8 );
  vec4 microR( float l, vec2 p, vec2 dx, vec2 dy, float c ) { vec4 a = micro( l, MIC_R * p + 0.37, MIC_R * dx, MIC_R * dy, c ); a.xy = a.xy * MIC_R; return a; } // m\xEAme lecture, tourn\xE9e : casse la r\xE9p\xE9tition entre deux \xE9chelles`,ne=e=>{let r=e|0;return()=>{r=r+1831565813|0;let t=Math.imul(r^r>>>15,1|r);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296}},le=(e,r,t)=>{let s=Math.min(1,Math.max(0,(t-e)/(r-e)));return s*s*(3-2*s)};export{U as a,J as b,H as c,K as d,te as e,oe as f,re as g,ae as h,ie as i,ne as j,le as k};
