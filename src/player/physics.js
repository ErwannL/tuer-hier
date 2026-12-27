// Collisions : capsule verticale contre BVH statique (three-mesh-bvh) et boîtes mobiles (movers).
// À chaque déplacement on recueille UNE fois les triangles proches dans un tampon plat, puis tout se joue dessus :
// sous-pas courts (jamais plus de 0,4 rayon), sortie de pénétration, marches, collage au sol.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';

export const SURFACES = ['concrete', 'metal', 'glass', 'wood', 'rock', 'grass', 'snow', 'water', 'dirt'];
const WALK = 0.64;            // cosinus de la pente praticable la plus raide (~50°)
const STEP = 0.42;            // marche franchissable
const TS = 19;                // flottants par triangle : a b c (9), normale (3), boîte (6), étiquette (1)

// Résultat du dernier calcul de distance segment/triangle (évite toute allocation).
let qx = 0, qy = 0, qz = 0, rD = 0, rnx = 0, rny = 0, rnz = 0, rcy = 0;

function pointTri(T, o, px, py, pz) {
  const ax = T[o], ay = T[o + 1], az = T[o + 2], bx = T[o + 3], by = T[o + 4], bz = T[o + 5], cx = T[o + 6], cy = T[o + 7], cz = T[o + 8];
  const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az;
  let x = px - ax, y = py - ay, z = pz - az;
  const d1 = abx * x + aby * y + abz * z, d2 = acx * x + acy * y + acz * z;
  if (d1 <= 0 && d2 <= 0) { qx = ax; qy = ay; qz = az; return; }
  x = px - bx; y = py - by; z = pz - bz;
  const d3 = abx * x + aby * y + abz * z, d4 = acx * x + acy * y + acz * z;
  if (d3 >= 0 && d4 <= d3) { qx = bx; qy = by; qz = bz; return; }
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); qx = ax + abx * v; qy = ay + aby * v; qz = az + abz * v; return; }
  x = px - cx; y = py - cy; z = pz - cz;
  const d5 = abx * x + aby * y + abz * z, d6 = acx * x + acy * y + acz * z;
  if (d6 >= 0 && d5 <= d6) { qx = cx; qy = cy; qz = cz; return; }
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); qx = ax + acx * w; qy = ay + acy * w; qz = az + acz * w; return; }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); qx = bx + (cx - bx) * w; qy = by + (cy - by) * w; qz = bz + (cz - bz) * w; return; }
  const k = 1 / (va + vb + vc), v = vb * k, w = vc * k;
  qx = ax + abx * v + acx * w; qy = ay + aby * v + acy * w; qz = az + abz * v + acz * w;
}

/** Distance entre le segment vertical (px, y0..y1, pz) et le triangle o. Remplit rD, rn* (du triangle vers le segment), rcy (hauteur du contact). */
function segTri(T, o, px, y0, y1, pz) {
  const nx = T[o + 9], ny = T[o + 10], nz = T[o + 11];
  const h0 = nx * (px - T[o]) + ny * (y0 - T[o + 1]) + nz * (pz - T[o + 2]), h1 = h0 + ny * (y1 - y0);
  if (h0 * h1 < 0) { // l'axe traverse le plan : traverse-t-il le triangle ?
    const t = h0 / (h0 - h1), y = y0 + (y1 - y0) * t;
    pointTri(T, o, px, y, pz);
    if ((qx - px) ** 2 + (qy - y) ** 2 + (qz - pz) ** 2 < 1e-10) {
      const s = h0 + h1 >= 0 ? 1 : -1; // ressort du côté où se trouve le plus gros du corps
      rD = -Math.min(Math.abs(h0), Math.abs(h1)); rnx = nx * s; rny = ny * s; rnz = nz * s; rcy = qy; return;
    }
  }
  let best = Infinity, bx = 0, by = 0, bz = 0, bs = 0;
  pointTri(T, o, px, y0, pz); let dx = px - qx, dy = y0 - qy, dz = pz - qz; best = dx * dx + dy * dy + dz * dz; bx = dx; by = dy; bz = dz; bs = qy;
  pointTri(T, o, px, y1, pz); dx = px - qx; dy = y1 - qy; dz = pz - qz; let d = dx * dx + dy * dy + dz * dz; if (d < best) { best = d; bx = dx; by = dy; bz = dz; bs = qy; }
  const L = y1 - y0;
  if (L > 1e-6) for (let e = 0; e < 3; e++) { // segment vertical contre chaque arête
    const a = o + e * 3, b = o + ((e + 1) % 3) * 3;
    const ex = T[b] - T[a], ey = T[b + 1] - T[a + 1], ez = T[b + 2] - T[a + 2], wx = px - T[a], wy = y0 - T[a + 1], wz = pz - T[a + 2];
    const ee = ex * ex + ey * ey + ez * ez; if (ee < 1e-12) continue;
    const f = ex * wx + ey * wy + ez * wz, bb = L * ey, c = L * wy, den = L * L * ee - bb * bb;
    let s = den > 1e-9 ? Math.min(1, Math.max(0, (bb * f - c * ee) / den)) : 0, t = (bb * s + f) / ee;
    if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -c / (L * L))); } else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (bb - c) / (L * L))); }
    dx = wx - ex * t; dy = wy + L * s - ey * t; dz = wz - ez * t; d = dx * dx + dy * dy + dz * dz;
    if (d < best) { best = d; bx = dx; by = dy; bz = dz; bs = T[a + 1] + ey * t; }
  }
  rD = Math.sqrt(best); rcy = bs;
  if (rD > 1e-7) { const k = 1 / rD; rnx = bx * k; rny = by * k; rnz = bz * k; } else { const s = h0 + h1 >= 0 ? 1 : -1; rnx = nx * s; rny = ny * s; rnz = nz * s; }
}

/** Corps déplacé par physics.move. pos = pieds. */
export function createBody(o = {}) {
  return {
    pos: new THREE.Vector3(), vel: new THREE.Vector3(), r: 0.38, h: 1.8, grounded: false, noSnap: 0,
    normal: new THREE.Vector3(0, 1, 0), surface: 'concrete', mover: null, moverVel: new THREE.Vector3(), yawDelta: 0,
    wall: false, wallN: new THREE.Vector3(), wallMover: null, ceiling: false, landV: 0, stepDy: 0, stuck: 0, tick: -1, ...o,
  };
}

export function createPhysics(ctx) {
  let mondes = [], movers = [], tick = 0, lastT = null;
  let T = new Float32Array(1024 * TS), n = 0, movBase = 0;
  const box = new THREE.Box3(), ray = new THREE.Ray(), m4 = new THREE.Matrix4(), v = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q = new THREE.Quaternion(), m3 = new THREE.Matrix3();
  const planes = new Float32Array(15); let np = 0;

  function push(ax, ay, az, bx, by, bz, cx, cy, cz, tag) {
    if ((n + 1) * TS > T.length) { const g = new Float32Array(T.length * 2); g.set(T); T = g; }
    let nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay), ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az), nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return; nx /= l; ny /= l; nz /= l;
    const o = n * TS;
    T[o] = ax; T[o + 1] = ay; T[o + 2] = az; T[o + 3] = bx; T[o + 4] = by; T[o + 5] = bz; T[o + 6] = cx; T[o + 7] = cy; T[o + 8] = cz; T[o + 9] = nx; T[o + 10] = ny; T[o + 11] = nz;
    T[o + 12] = Math.min(ax, bx, cx); T[o + 13] = Math.min(ay, by, cy); T[o + 14] = Math.min(az, bz, cz); T[o + 15] = Math.max(ax, bx, cx); T[o + 16] = Math.max(ay, by, cy); T[o + 17] = Math.max(az, bz, cz); T[o + 18] = tag; n++;
  }
  // mondes : le décor naturel et le bâti, chacun son arbre : { bvh, vObj (objet de chaque sommet), objects, a, b (premier et dernier numéro de triangle, continus d'un monde à l'autre) }
  let base = 0; const cast = {
    intersectsBounds: b => b.intersectsBox(box),
    intersectsTriangle: (t, i) => {
      const { a, b, c } = t;
      if (Math.max(a.x, b.x, c.x) < box.min.x || Math.min(a.x, b.x, c.x) > box.max.x || Math.max(a.y, b.y, c.y) < box.min.y || Math.min(a.y, b.y, c.y) > box.max.y || Math.max(a.z, b.z, c.z) < box.min.z || Math.min(a.z, b.z, c.z) > box.max.z) return false;
      push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, base + i); return false;
    },
  };
  const FACES = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
  /** Recueille les triangles (statiques puis movers) qui touchent `box`. */
  function gather() {
    n = 0; for (let i = 0; i < mondes.length; i++) { base = mondes[i].a; mondes[i].bvh.shapecast(cast); } movBase = n;
    for (let i = 0; i < movers.length; i++) {
      const m = movers[i]; if (garde && (m.src.engin || m.src.corps) || m.src.off || !m.box.intersectsBox(box)) continue; const c = m.corners;
      for (const f of FACES) { const a = f[0] * 3, b = f[1] * 3, d = f[2] * 3, e = f[3] * 3; push(c[a], c[a + 1], c[a + 2], c[b], c[b + 1], c[b + 2], c[d], c[d + 1], c[d + 2], i); push(c[a], c[a + 1], c[a + 2], c[d], c[d + 1], c[d + 2], c[e], c[e + 1], c[e + 2], i); }
    }
  }
  // ---------- véhicules : boîtes mobiles ajoutées aux movers du niveau (src/vehicles), et contacts des coques
  let garde = null; const tas = { n: 0, L: Array.from({ length: 4 }, () => ({ x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, d: 0, surface: '', mv: null })) };
  /** Points de contact d'une boule avec les triangles déjà recueillis : le plus profond d'abord, puis ceux dont la normale diffère franchement. */
  function boule(x, y, z, r) {
    tas.n = 0; for (let i = 0; i < n; i++) {
      const o = i * TS; if (T[o + 12] > x + r || T[o + 15] < x - r || T[o + 14] > z + r || T[o + 17] < z - r || T[o + 13] > y + r || T[o + 16] < y - r) continue;
      pointTri(T, o, x, y, z); let nx = x - qx, ny = y - qy, nz = z - qz, l = Math.hypot(nx, ny, nz); if (l >= r) continue; if (l > 1e-4) { nx /= l; ny /= l; nz /= l; } else { nx = T[o + 9]; ny = T[o + 10]; nz = T[o + 11]; l = 0; }
      const d = r - l; let k = 0; for (; k < tas.n; k++) { const c = tas.L[k]; if (c.nx * nx + c.ny * ny + c.nz * nz > .8) break; } if (k < tas.n && tas.L[k].d >= d || k >= 4) continue; const c = tas.L[k]; c.x = qx; c.y = qy; c.z = qz; c.nx = nx; c.ny = ny; c.nz = nz; c.d = d; const tag = T[o + 18]; c.mv = i >= movBase ? movers[tag] : null; c.surface = c.mv ? c.mv.src.surface ?? 'metal' : info(tag).surface; if (k === tas.n) tas.n++;
    } return tas;
  }
  const info = tag => { let i = 0; while (tag >= mondes[i].b) i++; const M = mondes[i]; return M.objects[M.vObj[M.bvh.geometry.index.array[(tag - M.a) * 3]]]; };
  function placeMover(m, t) {
    m.src.at(t, m.pos, m.quat); m.mat.compose(m.pos, m.quat, v.set(1, 1, 1)); m.box.makeEmpty();
    const [sx, sy, sz] = m.src.size;
    for (let i = 0; i < 8; i++) { v.set((i & 4 ? .5 : -.5) * sx, (i & 2 ? .5 : -.5) * sy, (i & 1 ? .5 : -.5) * sz).applyMatrix4(m.mat); v.toArray(m.corners, i * 3); m.box.expandByPoint(v); }
  }

  // Résultat du dernier balayage
  const sw = { t: 1, nx: 0, ny: 0, nz: 0, cy: 0, tri: -1, faceUp: 0 };
  /** Balaye la capsule (pieds x,y,z) sur les triangles recueillis. Remplit sw ; sw.t = fraction parcourue, sw.tri = -1 si rien. */
  function sweep(x, y, z, r, h, dx, dy, dz) {
    const len = Math.hypot(dx, dy, dz); sw.t = 1; sw.tri = -1; if (len < 1e-7) return sw;
    const ux = dx / len, uy = dy / len, uz = dz / len; let s = 0;
    for (let it = 0; it < 32; it++) {
      const cx = x + ux * s, y0 = y + uy * s + r, y1 = y + uy * s + h - r, cz = z + uz * s; let best = len - s, hit = -1;
      for (let i = 0; i < n; i++) {
        const o = i * TS, m = r + best;
        if (T[o + 12] > cx + m || T[o + 15] < cx - m || T[o + 14] > cz + m || T[o + 17] < cz - m || T[o + 13] > y1 + m || T[o + 16] < y0 - m) continue;
        segTri(T, o, cx, y0, y1, cz); const ap = -(rnx * ux + rny * uy + rnz * uz); if (ap < 1e-4) continue;
        const adv = Math.max(0, (rD - r) / ap); if (adv < best) { best = adv; hit = i; sw.nx = rnx; sw.ny = rny; sw.nz = rnz; sw.cy = rcy; }
      }
      if (hit < 0) { s = len; break; }
      if (best < 2e-4 || it === 31) {
        sw.tri = hit; sw.faceUp = 0; // une arête appartient à plusieurs faces : garde la plus horizontale
        for (let i = 0; i < n; i++) { const o = i * TS, a = Math.abs(T[o + 10]); if (a <= sw.faceUp || T[o + 13] > sw.cy + .01 || T[o + 16] < sw.cy - .01) continue; segTri(T, o, cx, y0, y1, cz); if (rD - r < 4e-3 && Math.abs(rcy - sw.cy) < .01) sw.faceUp = a; }
        s += best; break;
      }
      s += best;
    }
    sw.t = Math.min(1, s / len); return sw;
  }

  /** Coupe la vitesse selon tous les plans touchés (coins compris). */
  function clip(vel, nx, ny, nz, mv) {
    if (np < 5) { planes[np * 3] = nx; planes[np * 3 + 1] = ny; planes[np * 3 + 2] = nz; np++; }
    const ox = mv ? mv.x : 0, oy = mv ? mv.y : 0, oz = mv ? mv.z : 0;
    let d = (vel.x - ox) * nx + (vel.y - oy) * ny + (vel.z - oz) * nz; if (d >= 0) return; vel.x -= nx * d; vel.y -= ny * d; vel.z -= nz * d;
    for (let i = 0; i < np - 1; i++) {
      const a = planes[i * 3], b = planes[i * 3 + 1], c = planes[i * 3 + 2]; d = vel.x * a + vel.y * b + vel.z * c; if (d >= -1e-4 || a * nx + b * ny + c * nz > .99) continue;
      const kx = b * nz - c * ny, ky = c * nx - a * nz, kz = a * ny - b * nx, l = kx * kx + ky * ky + kz * kz; // glisse le long de l'arête commune
      if (l < 1e-6) { vel.set(0, 0, 0); return; } const p = (vel.x * kx + vel.y * ky + vel.z * kz) / l; vel.set(kx * p, ky * p, kz * p);
    }
  }

  /** Repousse le corps hors des triangles. Renvoie la pénétration restante. */
  function depenetrate(b, wasGround) {
    const p = b.pos;
    for (let it = 0; it < 8; it++) {
      let best = -1e-4, hit = -1, hx = 0, hy = 0, hz = 0;
      const lo = p.y + b.r, hi = p.y + b.h - b.r;
      for (let i = 0; i < n; i++) {
        const o = i * TS; if (T[o + 12] > p.x + b.r || T[o + 15] < p.x - b.r || T[o + 14] > p.z + b.r || T[o + 17] < p.z - b.r || T[o + 13] > hi + b.r || T[o + 16] < lo - b.r) continue;
        segTri(T, o, p.x, lo, hi, p.z); if (rD - b.r < best) { best = rD - b.r; hit = i; hx = rnx; hy = rny; hz = rnz; }
      }
      if (hit < 0) return 0; if (it === 7) return -best;
      const mv = hit >= movBase ? movers[T[hit * TS + 18]] : null; let d = -best;
      if (hy < WALK && hy > .02) { const l = Math.hypot(hx, hz); d /= l; hx /= l; hz /= l; hy = 0; } // pente trop raide : un mur, jamais un tremplin
      p.x += hx * d; p.y += hy * d; p.z += hz * d;
      if (hy >= WALK) {
        const vr = b.vel.y - (mv ? mv.vel.y : 0); if (vr < 0 && !b.grounded) b.landV = Math.max(b.landV, -vr);
        if (vr <= .01 || wasGround) { b.grounded = true; b.normal.set(hx, hy, hz); setGround(b, hit); const ty = -(b.vel.x * hx + b.vel.z * hz) / hy; if (b.vel.y < ty) b.vel.y = ty; }
      } else {
        if (hy < -.3) b.ceiling = true; else if (Math.abs(hy) < .35) { b.wall = true; b.wallN.set(hx, hy, hz); b.wallMover = mv; }
        clip(b.vel, hx, hy, hz, mv?.vel);
      }
    }
    return 0;
  }
  /** Le segment a→b traverse-t-il un triangle recueilli ? */
  function crosses(ax, ay, az, bx, by, bz) {
    for (let i = 0; i < n; i++) {
      const o = i * TS, h0 = T[o + 9] * (ax - T[o]) + T[o + 10] * (ay - T[o + 1]) + T[o + 11] * (az - T[o + 2]), h1 = T[o + 9] * (bx - T[o]) + T[o + 10] * (by - T[o + 1]) + T[o + 11] * (bz - T[o + 2]);
      if (h0 * h1 >= 0) continue; const t = h0 / (h0 - h1), x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t; pointTri(T, o, x, y, z); if ((qx - x) ** 2 + (qy - y) ** 2 + (qz - z) ** 2 < 1e-9) return true;
    }
    return false;
  }
  function through(b, a) { const p = b.pos; for (let k = 0; k < 3; k++) { const y = b.r + (b.h - 2 * b.r) * k / 2; if (crosses(a.x, a.y + y, a.z, p.x, p.y + y, p.z)) return true; } return false; }
  const inner = new THREE.Box3();
  /** Recueille ce qui entoure le trajet prévu ; inner = positions des pieds couvertes. */
  function around(p, vel, dt, b) {
    inner.min.set(p.x + Math.min(0, vel.x * dt) - .1, p.y + Math.min(0, vel.y * dt) - .1, p.z + Math.min(0, vel.z * dt) - .1); inner.max.set(p.x + Math.max(0, vel.x * dt) + .1, p.y + Math.max(0, vel.y * dt) + .1, p.z + Math.max(0, vel.z * dt) + .1);
    const m = b.r + .22; box.min.set(inner.min.x - m, inner.min.y - STEP - .22, inner.min.z - m); box.max.set(inner.max.x + m, inner.max.y + b.h + STEP + .22, inner.max.z + m); gather();
  }
  function setGround(b, i) { const tag = T[i * TS + 18]; if (i >= movBase) { b.mover = movers[tag]; b.surface = b.mover.src.surface ?? 'metal'; } else { b.mover = null; b.surface = info(tag).surface; } }

  function fusionner(meshes) {
    let nv = 0, ni = 0; const objects = [], items = [];
    for (const m of meshes) {
      const g = m.geometry; if (!g?.attributes.position) continue; m.updateWorldMatrix(true, false);
      const pc = g.attributes.position.count, ic = g.index ? g.index.count : pc, k = m.isInstancedMesh ? m.count : 1; items.push([m, g, pc, ic, k]); nv += pc * k; ni += ic * k;
    }
    const P = new Float32Array(nv * 3), I = new Uint32Array(ni), vObj = new Uint32Array(nv); let a = 0, b = 0;
    for (const [m, g, pc, ic, k] of items) {
      const id = objects.push({ object: m, surface: m.userData.surface ?? 'concrete', a }) - 1, pa = g.attributes.position, ix = g.index;
      for (let j = 0; j < k; j++) {
        if (m.isInstancedMesh) { m.getMatrixAt(j, m4); m4.premultiply(m.matrixWorld); } else m4.copy(m.matrixWorld);
        for (let i = 0; i < pc; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(m4); P[(a + i) * 3] = v.x; P[(a + i) * 3 + 1] = v.y; P[(a + i) * 3 + 2] = v.z; vObj[a + i] = id; }
        const flip = m4.determinant() < 0;
        for (let i = 0; i < ic; i += 3) { const x = ix ? ix.getX(i) : i, y = ix ? ix.getX(i + 1) : i + 1, z = ix ? ix.getX(i + 2) : i + 2; I[b++] = a + x; I[b++] = a + (flip ? z : y); I[b++] = a + (flip ? y : z); }
        a += pc;
      }
    }
    if (ni) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); mondes = [{ bvh: new MeshBVH(g, { targetLeafSize: 8 }), objects, vObj }]; } else mondes = [];
  }
  const start = new THREE.Vector3(), v0 = new THREE.Vector3(), prev = new THREE.Vector3(), after = new THREE.Vector3(), va = new THREE.Vector3();
  const faire = src => ({ src, pos: new THREE.Vector3(), quat: new THREE.Quaternion(), mat: new THREE.Matrix4(), delta: new THREE.Matrix4(), prevInv: new THREE.Matrix4(), vel: new THREE.Vector3(), yaw: 0, corners: new Float32Array(24), box: new THREE.Box3() });
  const api = {
    movers, body: createBody,
    get triangles() { return mondes.at(-1)?.b ?? 0; },

    /** Fusionne les géométries statiques en un arbre ; chaque sommet garde l'objet d'origine (donc la surface). InstancedMesh accepté. */
    build(meshes = [], movs = []) {
      const pret = ctx?.level?.solide; // assemblé d'avance par solide.js
      if (pret && pret.n === meshes.length && pret.dernier === meshes.at(-1)) mondes = pret.mondes; else fusionner(meshes); let t = 0; for (const M of mondes) { M.a = t; M.b = t += M.bvh.geometry.index.count / 3; }
      movers = movs.map(faire); api.movers = movers; lastT = null; api.update(0); return api;
    },
    /** Véhicules : ajoute des boîtes mobiles après build(). src.off : absente pour l'instant ; src.engin : le véhicule ; src.corps : un gros objet arraché (voir level/casse.js), que les véhicules poussent. */
    ajouter(srcs) { for (const x of srcs) { const m = faire(x); placeMover(m, lastT ?? 0); movers.push(m); } },
    /** Rayons aveugles aux véhicules (true) ou à un seul (le sien) ; null d'ordinaire. */
    sans: null,
    /** Recueille le décor et les plateformes (sans les véhicules) dans la boîte, puis contacts(x, y, z, r) y cherche les appuis. */
    recueille(x0, y0, z0, x1, y1, z1) { box.min.set(x0, y0, z0); box.max.set(x1, y1, z1); garde = true; gather(); garde = null; return n; }, contacts: boule,

    /** Boîtes mobiles d'une mission (tram, camion) : posées au départ, retirées à la fin. src : { size, surface, at(t, pos, quat) }. */
    ajoute(src) { api.ajouter([src]); },
    retire(src) { const i = movers.findIndex(m => m.src === src); if (i >= 0) movers.splice(i, 1); },

    /** Sommets de collision [s, s + n[ de ce maillage, dans le repère du monde. */
    sommets(mesh, s, n) { for (const M of mondes) { const o = M.objects.find(o => o.object === mesh); if (o) return M.bvh.geometry.attributes.position.array.slice((o.a + s) * 3, (o.a + s + n) * 3); } return null; },
    /** Objet cassé : les triangles des sommets [s, s + n[ de ce maillage de collision s'annulent. Rend de quoi les remettre (restaure), ou null. */
    efface(mesh, s, n) { for (const M of mondes) { const o = M.objects.find(o => o.object === mesh); if (!o) continue; const P = M.bvh.geometry.attributes.position.array, a = (o.a + s) * 3, garde = P.slice(a, a + n * 3); for (let i = a; i < a + n * 3; i += 3) { P[i] = P[a]; P[i + 1] = P[a + 1]; P[i + 2] = P[a + 2]; } return { P, a, garde }; } return null; },
    restaure(x) { x.P.set(x.garde, x.a); },

    /** Place les movers au chrono t. À appeler une fois par image, avant player.update. */
    update(t) {
      const dt = lastT === null ? 0 : t - lastT, jump = lastT === null || dt < 0 || dt > .3; tick++;
      for (const m of movers) {
        m.prevInv.copy(m.mat).invert(); v2.copy(m.pos); placeMover(m, t);
        if (jump || dt === 0) { m.delta.identity(); m.vel.set(0, 0, 0); m.yaw = 0; } else { m.delta.multiplyMatrices(m.mat, m.prevInv); m.vel.subVectors(m.pos, v2).divideScalar(dt); m.yaw = Math.atan2(m.delta.elements[8], m.delta.elements[10]); }
      }
      lastT = t;
    },

    /** Déplace un corps : portage par les movers, collisions, marches, sol. b.vel est corrigée. */
    move(b, dt) {
      b.yawDelta = 0; b.landV = 0; b.stepDy = 0; b.wall = false; b.ceiling = false; b.moverVel.set(0, 0, 0);
      if (b.mover && b.grounded && b.tick !== tick) { b.pos.applyMatrix4(b.mover.delta); b.yawDelta = b.mover.yaw; }
      b.tick = tick;
      const p = b.pos, was = b.grounded && b.noSnap <= 0, vel = b.vel; start.copy(p); v0.copy(vel);
      const dy = vel.y * dt; around(p, vel, dt, b);
      b.grounded = false; np = 0;
      const steps = Math.min(64, Math.max(1, Math.ceil(vel.length() * dt / (b.r * .4)))), h = dt / steps;
      for (let i = 0; i < steps; i++) {
        prev.copy(p); p.addScaledVector(vel, h); np = 0;
        if (p.x < inner.min.x || p.x > inner.max.x || p.y < inner.min.y || p.y > inner.max.y || p.z < inner.min.z || p.z > inner.max.z) around(prev, vel, dt - i * h, b); // dévié hors de la zone recueillie
        if (depenetrate(b, was) > .03) { p.copy(prev); if (depenetrate(b, was) > .05) { p.copy(prev); vel.multiplyScalar(.5); break; } vel.multiplyScalar(.5); }
        if (through(b, prev)) { p.copy(prev); vel.set(0, 0, 0); break; } // la sortie de pénétration ne doit jamais faire franchir une paroi
      }
      if (steps > 3) around(p, vel, 0, b);
      // Marche : bloqué par un mur bas, on tente par-dessus.
      const hs = Math.hypot(v0.x, v0.z);
      if (steps <= 3 && b.wall && hs > .3 && (was || v0.y < 1.5) && b.noSnap <= 0) {
        const ux = v0.x / hs, uz = v0.z / hs, want = hs * dt, got = (p.x - start.x) * ux + (p.z - start.z) * uz;
        if (got < want * .9 && v0.x * b.wallN.x + v0.z * b.wallN.z < -hs * .15) {
          after.copy(p); va.copy(vel); const up = STEP * sweep(start.x, start.y, start.z, b.r, b.h, 0, STEP, 0).t;
          const probe = Math.max(want, .16), f = sweep(start.x, start.y + up, start.z, b.r, b.h, ux * probe, 0, uz * probe).t * probe;
          if (f > got + .004) {
            sweep(start.x + ux * f, start.y + up, start.z + uz * f, b.r, b.h, 0, -up - .05, 0);
            const top = sw.tri < 0 ? -1 : sw.faceUp > .7 && sw.ny < sw.faceUp - .05 ? sw.cy : start.y + up - (up + .05) * sw.t;
            if (sw.tri >= 0 && (sw.ny >= WALK || sw.faceUp > .7) && top > start.y + .015 && top <= start.y + up + .002) {
              const g = Math.min(f, want); p.set(start.x + ux * g, top + .001, start.z + uz * g); vel.set(v0.x, 0, v0.z); b.grounded = true; b.normal.set(0, 1, 0); setGround(b, sw.tri); b.wall = false; b.stepDy = p.y - start.y;
              if (depenetrate(b, true) > .02) { p.copy(after); vel.copy(va); b.stepDy = 0; }
            }
          }
        }
      }
      // Sol : colle aux pentes et aux marches descendantes ; au bord d'une dalle, on tient sur l'arête comme un cylindre.
      if (b.noSnap <= 0 && (was || b.grounded || vel.y <= 0)) {
        const reach = was ? STEP : .03; sweep(p.x, p.y + .02, p.z, b.r, b.h - .02, 0, -reach - .02, 0);
        if (sw.tri >= 0) {
          const y = p.y + .02 - (reach + .02) * sw.t, edge = sw.faceUp > .7 && sw.ny < sw.faceUp - .05;
          if (sw.ny >= WALK || edge) {
            const ny = edge ? sw.cy : y;
            if (ny <= p.y + .06 && ny >= p.y - reach - .01) {
              const d = ny - p.y; if (Math.abs(d) > .06 && edge) b.stepDy += d; if (!b.grounded && !was) b.landV = Math.max(b.landV, -v0.y);
              if (d < 0 || edge) p.y = ny + 2e-4; b.grounded = true; setGround(b, sw.tri);
              if (edge) b.normal.set(0, 1, 0); else b.normal.set(sw.nx, sw.ny, sw.nz);
              vel.y = -(vel.x * b.normal.x + vel.z * b.normal.z) / b.normal.y;
            }
          }
        }
      }
      if (!b.grounded && dy < -.02 && p.y - start.y > dy * .1) { if ((b.stuck += dt) > .12) { b.grounded = true; b.normal.set(0, 1, 0); vel.y = 0; } } else b.stuck = 0; // coincé entre deux pentes : on peut ressauter
      if (b.grounded && b.mover) b.moverVel.copy(b.mover.vel); if (!b.grounded) b.mover = null;
      return b;
    },

    /** Vrai si une capsule (pieds en x,y,z) tient sans rien toucher. */
    fits(x, y, z, r = .38, h = 1.8) {
      box.min.set(x - r, y, z - r); box.max.set(x + r, y + h, z + r); gather();
      for (let i = 0; i < n; i++) { segTri(T, i * TS, x, y + r, y + h - r, z); if (rD < r - .012) return false; } return true;
    },
    /** Balayage de capsule : { t 0..1, normal, surface, hit }. */
    sweepCapsule(pos, delta, r = .38, h = 1.8, out = { t: 1, hit: false, normal: new THREE.Vector3(), surface: 'concrete' }) {
      box.min.set(pos.x + Math.min(0, delta.x) - r, pos.y + Math.min(0, delta.y), pos.z + Math.min(0, delta.z) - r); box.max.set(pos.x + Math.max(0, delta.x) + r, pos.y + h + Math.max(0, delta.y), pos.z + Math.max(0, delta.z) + r); gather();
      sweep(pos.x, pos.y, pos.z, r, h, delta.x, delta.y, delta.z); out.t = sw.t; out.hit = sw.tri >= 0; if (out.hit) { out.normal.set(sw.nx, sw.ny, sw.nz); const g = T[sw.tri * TS + 18]; out.surface = sw.tri >= movBase ? movers[g].src.surface ?? 'metal' : info(g).surface; } return out;
    },

    /** Premier obstacle le long du rayon (statique et movers). out facultatif, réutilisé. dir doit être normé. */
    raycast(origin, dir, max = 500, out) {
      let dist = max, hit = null, mover = null, tag = 0;
      ray.origin.copy(origin); ray.direction.copy(dir);
      for (let i = 0; i < mondes.length; i++) { const h = mondes[i].bvh.raycastFirst(ray, THREE.DoubleSide, 0, dist); if (h && h.distance < dist + 1e-9) { hit = h; dist = h.distance; tag = mondes[i].a + h.faceIndex; v3.copy(h.face.normal); } }
      for (let i = 0; i < movers.length; i++) {
        const m = movers[i]; if (m.src.off || api.sans && (m.src.corps && api.sans === true || m.src.engin && (api.sans === true || m.src.engin === api.sans)) || !ray.intersectsBox(m.box)) continue;
        q.copy(m.quat).invert(); v.copy(origin).sub(m.pos).applyQuaternion(q); v2.copy(dir).applyQuaternion(q); const s = m.src.size;
        let t0 = 0, t1 = dist, ax = -1, sg = 0, ok = true;
        for (let k = 0; k < 3; k++) {
          const o = v.getComponent(k), d = v2.getComponent(k), e = s[k] / 2; if (Math.abs(d) < 1e-9) { if (Math.abs(o) > e) { ok = false; break; } continue; }
          let a = (-e - o) / d, b = (e - o) / d, g = -1; if (a > b) { const c = a; a = b; b = c; g = 1; } if (a > t0) { t0 = a; ax = k; sg = g; } if (b < t1) t1 = b; if (t0 > t1) { ok = false; break; }
        }
        if (ok && ax >= 0 && t0 < dist) { dist = t0; mover = m; v3.set(0, 0, 0).setComponent(ax, sg).applyQuaternion(m.quat); }
      }
      if (!hit && !mover) return null;
      out ??= { point: new THREE.Vector3(), normal: new THREE.Vector3(), distance: 0, surface: '', object: null, mover: null };
      out.distance = dist; out.point.copy(origin).addScaledVector(dir, dist); out.normal.copy(v3); if (out.normal.dot(dir) > 0) out.normal.negate();
      if (mover) { out.surface = mover.src.surface ?? 'metal'; out.object = mover.src.mesh; out.mover = mover.src; } else { const o = info(tag); out.surface = o.surface; out.object = o.object; out.mover = null; }
      return out;
    },
    /** Ligne de vue entre a et b ; le verre ne la coupe pas, ni l'objet plein que l'on vise (src.dedans). */
    los(a, b) {
      losD.subVectors(b, a); let left = losD.length(); if (left < 1e-4) return true; losD.divideScalar(left); losO.copy(a);
      for (let i = 0; i < 6; i++) { const h = api.raycast(losO, losD, left - .02, losH); if (!h || h.mover?.dedans?.(b)) return true; if (h.surface !== 'glass') return false; losO.copy(h.point).addScaledVector(losD, .02); left -= h.distance + .02; if (left <= .02) return true; }
      return false;
    },
    /** Hauteur du premier sol sous (x, yFrom, z), ou null. Le détail reste dans physics.groundHit. */
    ground(x, z, yFrom = 200) { const h = api.raycast(losO.set(x, yFrom, z), DOWN, 400, api.groundHit); return h ? h.point.y : null; },
    groundHit: { point: new THREE.Vector3(), normal: new THREE.Vector3(), distance: 0, surface: '', object: null, mover: null },
  };
  const losD = new THREE.Vector3(), losO = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0), losH = { point: new THREE.Vector3(), normal: new THREE.Vector3(), distance: 0 };
  return api;
}
