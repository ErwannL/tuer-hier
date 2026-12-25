// Contrôles du relief : vitesse, zones plates, pentes le long des sentiers, bord infranchissable ; écrit une carte ombrée (PGM).
import { terrainHeight as H, PATHS, pathDistance, padDistance } from '../../src/world/heightmap.js';
import { PADS, SPAWNS } from '../../src/world/layout.js';
import { writeFileSync } from 'node:fs';
let t=performance.now(); for(let i=0;i<2e5;i++)H(Math.random()*480-240,Math.random()*480-240); console.log('µs/appel',((performance.now()-t)/200).toFixed(2));
for(const p of PADS){let m=0;for(let x=-240;x<240;x+=2)for(let z=-240;z<240;z+=2)if(padDistance(p,x,z)<=0&&!(p.id==='noyau'))m=Math.max(m,Math.abs(H(x,z)-p.y));console.log(p.id,'écart max',m.toFixed(3));}
for(const [k,s] of Object.entries(SPAWNS))console.log(k,'sol',H(s.pos[0],s.pos[2]).toFixed(2),'spawn',s.pos[1]);
const S=(x,z)=>{const e=.75;return Math.atan(Math.hypot(H(x+e,z)-H(x-e,z),H(x,z+e)-H(x,z-e))/(2*e))*57.3};
PATHS.forEach((p,i)=>{let m=0,at;for(let k=1;k<p.length;k++)for(let q=0;q<=1;q+=.02)for(const o of[-2,0,2]){const x=p[k-1][0]+(p[k][0]-p[k-1][0])*q+o,z=p[k-1][1]+(p[k][1]-p[k-1][1])*q;const a=S(x,z);if(a>m){m=a;at=[x|0,z|0]}}console.log('sentier',i,'pente max',m.toFixed(1),at)});
// bord : pente cumulée la plus faible entre 190 et 240
const W=+(process.argv[2]||480),n=960;const a=new Uint8Array(n*n*3);const L=[-.5,.62,-.6];
for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=(i/n-.5)*W,z=(j/n-.5)*W,e=W/n;const h=H(x,z);let nx=H(x-e,z)-H(x+e,z),nz=H(x,z-e)-H(x,z+e),l=Math.hypot(nx,2*e,nz);const d=Math.max(0,(nx*L[0]+2*e*L[1]+nz*L[2])/l);const sl=Math.acos(2*e/l)*57.3;const o=(j*n+i)*3;let c=[d*220,d*220,d*220];if(sl>45)c=[d*255,d*170,d*130];if(h<0&&z>150)c=[40,80,140+h*8];if(pathDistance(x,z)<1.5)c=[250,220,40];a.set(c,o)}
writeFileSync('/tmp/relief.ppm',Buffer.concat([Buffer.from(`P6\n${n} ${n}\n255\n`),a]));
