// Rangement serré des maillages et des reliefs dans les paquets (tools/ranger.mjs écrit, ce module relit). Le fichier d'origine de public/assets ne change pas :
// `deranger` rend des octets au même format, avec les mêmes valeurs exactes ; seul l'ordre des sommets et des triangles peut différer.
// Maillage : on fait pousser une surface triangle après triangle depuis ses bords ouverts ; chaque sommet neuf est prédit par le triangle voisin, seul l'écart est écrit.
const TYPES = { i16: Int16Array, u16: Uint16Array, i8: Int8Array, u8: Uint8Array };

/** Parcours commun à l'écriture et à la lecture. T : triangles par liste ; val(flux, v) : écrit v, ou rend la valeur lue ; E (écriture seulement) : { depart(l), voisin(l, a, b), pos(k), coin(k), pose(k, p, v) }. */
export function parcours(T, np, nv, val, E) {
  const L = T.map(n => new Uint32Array(n * 3)), sort = new Int32Array(np), entr = new Int32Array(np), sA = new Int32Array(np), sB = new Int32Array(np), sO = new Int32Array(np), tete = new Int32Array(np).fill(-1), suiv = new Int32Array(nv).fill(-1), de = new Uint32Array(nv), vu = E && new Uint8Array(np);
  const RP = new Int32Array(np * 3).fill(-1), RV = new Int32Array(nv * 3).fill(-1), IL = new Int32Array(nv).fill(-1); let P = 0, V = 0;
  const zig = d => d < 0 ? -d * 2 - 1 : d * 2, zag = z => z & 1 ? -(z + 1 >> 1) : z >> 1;
  const sommet = (p, a, b, o) => { const v = V++; de[v] = p; suiv[v] = tete[p]; tete[p] = v; RV[v * 3] = a; RV[v * 3 + 1] = b; RV[v * 3 + 2] = o; return v; }; let nil = 0;
  /** Position du coin k, connue ou neuve. */
  const lieu = (k, pres) => { const r = val('ref', E && (E.pos(k) < 0 ? 0 : zig(E.pos(k) - pres) + 1)); return r ? pres + zag(r - 1) : -1; };
  /** Sommet posé sur une position connue : celui attendu (0), un neuf (1), ou l'un des autres. */
  const coin = (k, p, prevu) => { if (prevu < 0) prevu = tete[p]; let c = 0; if (E) { const v = E.coin(k); if (v < 0) c = 1; else if (v !== prevu) { c = 2; for (let q = tete[p]; q !== v; q = suiv[q]) c++; } } c = val('coin', c); if (!c) return prevu; if (c === 1) return sommet(p, tete[p], -1, -1); let q = tete[p]; while (c-- > 2) q = suiv[q]; return q; };
  const ouvre = (p, q, a, b, o, pile) => { sort[p] = q; entr[q] = p; sA[p] = a; sB[p] = b; sO[p] = o; pile.push(p, q); }, ferme = (p, q) => { if (sort[p] === q) { sort[p] = -1; if (entr[q] === p) entr[q] = -1; return true; } return false; };
  for (let l = 0; l < T.length; l++) {
    const I = L[l], pile = []; let n = 0; sort.fill(-1); entr.fill(-1); vu?.fill(0);
    const pose = (a, b, c, k0) => { const i = IL[a] >= 0 ? IL[a] : IL[b] >= 0 ? IL[b] : IL[c] >= 0 ? IL[c] : nil++; if (IL[a] < 0) IL[a] = i; if (IL[b] < 0) IL[b] = i; if (IL[c] < 0) IL[c] = i; I[n++] = a; I[n++] = b; I[n++] = c; if (E) { E.pose(k0, de[a], a); E.pose((k0 + 1) % 3, de[b], b); E.pose((k0 + 2) % 3, de[c], c); vu[de[a]] = vu[de[b]] = vu[de[c]] = 1; } };
    while (n < I.length) {
      if (!pile.length) {
        E?.depart(l); const v = [0, 0, 0]; for (let k = 0; k < 3; k++) { let p = lieu(k, Math.max(0, P - 1)); if (p < 0) { p = P++; v[k] = sommet(p, -1, -1, -1); } else v[k] = coin(k, p, -1); E?.pose(k, p, v[k]); }
        const [a, b, c] = v, pa = de[a], pb = de[b], pc = de[c]; pose(a, b, c, 0); ouvre(pc, pa, c, a, b, pile); ouvre(pb, pc, b, c, a, pile); ouvre(pa, pb, a, b, c, pile); continue;
      }
      const b = pile.pop(), a = pile.pop(); if (sort[a] !== b) continue; const e = entr[a], f = sort[b], A = sA[a], B = sB[a], O = sO[a]; let s = 0, k0 = 0; // le voisin est (b, a, d)
      if (E) { k0 = E.voisin(l, b, a); if (k0 >= 0) { const d = E.pos((k0 + 2) % 3); s = d < 0 || !vu[d] ? 1 : d === e ? 2 : d === f ? 3 : 4; } }
      s = val('sym', s); ferme(a, b); if (!s) continue;
      let c = 0; if (E) c = (E.coin((k0 + 1) % 3) !== A ? 1 : 0) + (E.coin(k0) !== B ? 2 : 0); c = val('cout', c); let va = A, vb = B; if (c & 1) { va = coin((k0 + 1) % 3, a, -1); E?.pose((k0 + 1) % 3, a, va); } if (c & 2) { vb = coin(k0, b, -1); E?.pose(k0, b, vb); }
      const d2 = (k0 + 2) % 3; let d = s === 2 ? e : s === 3 ? f : s === 1 && !l ? -1 : lieu(d2, b), vd; if (d < 0) { d = P++; RP[d * 3] = a; RP[d * 3 + 1] = b; RP[d * 3 + 2] = de[O]; vd = sommet(d, va, vb, c ? -1 : O); } else vd = coin(d2, d, s === 2 ? sA[e] : s === 3 ? sB[b] : -1);
      pose(vb, va, vd, k0); if (!ferme(d, a)) ouvre(a, d, va, vd, vb, pile); if (!ferme(b, d)) ouvre(d, b, vd, vb, va, pile);
    }
  }
  return { L, RP, RV, de, IL, nil };
}
/** Valeur attendue du sommet i. 0 : le précédent ; 1 : le voisin ; 2 : le milieu des deux voisins ; 3 : le parallélogramme ; 4 et 5 : comme 3 et 2, sauf pour un sommet jumeau (même place, autre morceau d'atlas), qui suit le précédent. */
export const attendu = (X, R, i, m) => { const a = R[i * 3], b = R[i * 3 + 1], o = R[i * 3 + 2]; if (!m || a < 0 || (m > 3 && b < 0)) return i ? X[i - 1] : 0; return m === 1 || b < 0 ? X[a] : m === 2 || m === 5 || o < 0 ? X[a] + X[b] >> 1 : X[a] + X[b] - X[o]; };
/** Prévision par îlot : dans un même morceau d'atlas, une coordonnée est une fonction affine de la place. On ajuste cette fonction au fil des sommets déjà lus (moindres carrés récursifs, calcul identique des deux côtés). Rend { predit(i), apprend(i, v) }. */
export function ilots(IL, nil, Y) {
  const S = 20, D = new Float64Array(nil * S), [px, py, pz] = Y, g = new Float64Array(4), X = new Float64Array(4); let dernier = 0, o = 0, neuf = false; // par îlot : matrice 4 × 4 (0..15), pentes et base (16..19)
  const K0 = new Int32Array(nil).fill(-1), V0 = new Float64Array(nil);
  return {
    predit(i) { const l = IL[i], k = K0[l]; o = l * S; neuf = k < 0; if (neuf) return dernier; X[0] = px[i] - px[k]; X[1] = py[i] - py[k]; X[2] = pz[i] - pz[k]; X[3] = 1; return Math.round(V0[l] + D[o + 16] * X[0] + D[o + 17] * X[1] + D[o + 18] * X[2] + D[o + 19]); },
    apprend(i, v) {
      dernier = v; const l = IL[i]; if (neuf) { K0[l] = i; V0[l] = v; D[o] = D[o + 5] = D[o + 10] = .7; D[o + 15] = .3; return; }
      let s = .3, e = v - V0[l]; for (let a = 0; a < 4; a++) { let q = 0; for (let b = 0; b < 4; b++) q += D[o + a * 4 + b] * X[b]; g[a] = q; s += X[a] * q; e -= D[o + 16 + a] * X[a]; } for (let a = 0; a < 4; a++) { const q = g[a] / s; D[o + 16 + a] += q * e; for (let b = 0; b < 4; b++) D[o + a * 4 + b] -= q * g[b]; }
    },
  };
}
/** Normale attendue d'après les triangles autour de chaque sommet (ou de chaque place, `par` = 1), mise à l'échelle du canal : n.o = octaèdre (deux canaux) ou les trois composantes ; n.k = amplitude. */
export function normales(m, L, de, Y, par) {
  const n = m.nv, S = new Float64Array(n * 3), [ex, ey, ez] = m.n.e, [px, py, pz] = Y; for (let l = 0; l < m.n.l; l++) { const I = L[l]; for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2], ux = (px[b] - px[a]) * ex, uy = (py[b] - py[a]) * ey, uz = (pz[b] - pz[a]) * ez, vx = (px[c] - px[a]) * ex, vy = (py[c] - py[a]) * ey, vz = (pz[c] - pz[a]) * ez, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (let k = 0; k < 3; k++) { const v = (par ? de[I[t + k]] : I[t + k]) * 3; S[v] += x; S[v + 1] += y; S[v + 2] += z; } } }
  const R = Array.from({ length: m.n.o ? 2 : 3 }, () => new Int32Array(n)), K = m.n.k, D = m.n.d; for (let i = 0; i < n; i++) { const v = (par ? de[i] : i) * 3; let x = S[v], y = S[v + 1]; const z = S[v + 2]; if (m.n.o) { const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= s; y /= s; if (z < 0) { const q = x; x = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(q)) * (y < 0 ? -1 : 1); } R[0][i] = Math.round(x * K + D); R[1][i] = Math.round(y * K + D); } else { const s = K / (Math.sqrt(x * x + y * y + z * z) || 1); R[0][i] = Math.round(x * s); R[1][i] = Math.round(y * s); R[2][i] = Math.round(z * s); } } return R;
}
/** Fonction de prévision d'un canal : modes 0 à 5, attendu() ; 6, îlots ; 7 et 8, normale calculée ; 9 et 10, la même corrigée par l'erreur des voisins. */
export function previsions(m, R, Y) { // Y : positions par sommet
  const N = []; return (k, md) => { if (md < 6) return (X, i) => attendu(X, R.RV, i, md); const RV = R.RV;
    if (md === 6) { const g = ilots(R.IL, R.nil, Y); let p = -1; return (X, i) => { if (i) g.apprend(p, X[p]); p = i; return g.predit(i); }; }
    const E = (N[md - 1 & 1] ??= normales(m, R.L, R.de, Y, md - 1 & 1))[k - m.n.c]; if (md < 9) return (X, i) => E[i]; return (X, i) => { const a = RV[i * 3], b = RV[i * 3 + 1]; return a < 0 ? E[i] : b < 0 ? E[i] + X[a] - E[a] : E[i] + (X[a] - E[a] + X[b] - E[b] >> 1); }; };
}
/** Relief W × H : écart au plan des trois voisins déjà lus. */
export const plan = (X, W, i) => { const x = i % W; return i < W ? (x ? X[i - 1] : 0) : x ? X[i - 1] + X[i - W] - X[i - W - 1] : X[i - W]; };
const aligne = o => o + 3 & ~3;

/** Sorties : chaque format rend ses octets d'origine à partir des canaux et des listes de triangles. */
const SORTIES = {
  /** Personnages (src/actors/asset.js, format serré). */
  acteur(h, tete, M) {
    const { C, L } = M[0], n = M[0].nv, D = new Uint8Array(tete.length + n * 26 + L.reduce((s, l) => s + l.length * 2, 0)); D.set(tete); let o = tete.length;
    for (let k = 0; k < 9; k++) { const X = C[k]; let q = 0; for (let i = 0; i < n; i++) { const v = X[i] & 65535; let d = v - q << 16 >> 16; q = v; d = (d < 0 ? -d * 2 - 1 : d * 2) & 65535; D[o + i] = d; D[o + n + i] = d >> 8; } o += n * 2; }
    for (let k = 9; k < 17; k++) { D.set(C[k], o); o += n; } let haut = 0; for (const l of L) { const c = l.length; for (let i = 0; i < c; i++) { const v = l[i], d = haut - v; if (!d) haut++; D[o + i] = d; D[o + c + i] = d >> 8; } o += c * 2; } return D;
  },
  /** Engins (src/vehicles/moules.js). */
  engin(h, tete, M) {
    const T = []; let t = tete.length; for (const m of M) { T.push(t); t = aligne(t + m.nv * 15 + (m.L[0].length + m.L[1].length) * 2); } const D = new Uint8Array(t); D.set(tete);
    M.forEach(({ nv, C, L }, j) => { let o = T[j]; for (let k = 0; k < 4; k++, o += nv * 2) for (let i = 0; i < nv; i++) { D[o + i * 2] = C[k][i]; D[o + i * 2 + 1] = C[k][i] >> 8; } for (let k = 4; k < 11; k++, o += nv) for (let i = 0; i < nv; i++) D[o + i] = C[k][i]; const nt = (L[0].length + L[1].length) / 3; for (let k = 0; k < 3; k++) for (const l of L) for (let i = k; i < l.length; i += 3, o += 2) { D[o] = l[i]; D[o + 1] = l[i] >> 8; } if (!nt) return; }); return D;
  },
  /** Gants (src/player/hands.js) : valeurs entrelacées. */
  gants(h, tete, M) {
    const H = JSON.parse(new TextDecoder().decode(tete.subarray(4))), D = new Uint8Array(h.taille), t = tete.length; D.set(tete);
    H.forEach((g, j) => { const { C, L } = M[j]; for (let i = 0; i < g.v; i++) { for (let k = 0; k < 3; k++) { const p = t + g.p + (i * 3 + k) * 2; D[p] = C[k][i]; D[p + 1] = C[k][i] >> 8; D[t + g.o + i * 3 + k] = C[3 + k][i]; D[t + g.w + i * 3 + k] = C[6 + k][i]; } D[t + g.m + i] = C[9][i]; } const l = L[0]; for (let i = 0; i < l.length; i++) { D[t + g.x + i * 2] = l[i]; D[t + g.x + i * 2 + 1] = l[i] >> 8; } }); return D;
  },
  /** Masques du film (src/cinema/masques.js) : rendus dans une enveloppe gzip sans compression, puisque le lecteur attend du gzip. */
  masque(h, tete, M) {
    const { C, L, nv: n } = M[0], N = L[0].length, D = new Uint8Array(tete.length + n * (C.length + 3) + N * 2); D.set(tete); let o = tete.length;
    for (let k = 0; k < 3; k++) { let q = 0; for (let i = 0; i < n; i++) { let d = C[k][i] - q; q = C[k][i]; d = d < 0 ? -d * 2 - 1 : d * 2; D[o + i] = d; D[o + n + i] = d >> 8; } o += n * 2; }
    for (let k = 3; k < 8; k++) { let q = 0; for (let i = 0; i < n; i++) { D[o + i] = C[k][i] - q; q = C[k][i]; } o += n; } for (let k = 8; k < C.length; k++) { D.set(C[k], o); o += n; }
    let haut = 0; for (let i = 0; i < N; i++) { const d = haut - L[0][i]; if (!d) haut++; D[o + i] = d; D[o + N + i] = d >> 8; } return h.gz ? enveloppe(D) : D;
  },
};
function enveloppe(D) {
  const T = new Int32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? c >>> 1 ^ 0xedb88320 : c >>> 1; T[i] = c; } let c = -1; for (let i = 0; i < D.length; i++) c = c >>> 8 ^ T[(c ^ D[i]) & 255]; c = ~c;
  const nb = Math.ceil(D.length / 65535), R = new Uint8Array(18 + D.length + nb * 5); R.set([31, 139, 8, 0, 0, 0, 0, 0, 0, 255]); let o = 10; for (let i = 0; i < nb; i++) { const s = D.subarray(i * 65535, (i + 1) * 65535), l = s.length; R.set([i === nb - 1 ? 1 : 0, l & 255, l >> 8, ~l & 255, ~l >> 8 & 255], o); R.set(s, o + 5); o += 5 + l; }
  for (const v of [c, D.length]) for (let k = 0; k < 4; k++) R[o++] = v >> k * 8; return R;
}

/** Octets rangés -> octets du fichier d'origine (ArrayBuffer). */
export function deranger(buf) {
  const D = new Uint8Array(buf), hl = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(D.subarray(4, 4 + hl))); let o = 4 + hl; const prend = n => D.subarray(o, o += n);
  /** Canal d'écarts : octets forts (s'il y en a) puis faibles. */
  const canal = (n, t, predit) => { const X = new TYPES[t](n), g = t.endsWith('16') ? prend(n) : null, b = prend(n); for (let i = 0; i < n; i++) { const z = g ? b[i] | g[i] << 8 : b[i]; X[i] = predit(X, i) + (z & 1 ? -(z >> 1) - 1 : z >> 1); } return X; };
  if (h.f === 'relief') { const X = canal(h.w * h.h, 'i16', (X, i) => plan(X, h.w, i)); return X.buffer; }
  const tete = prend(h.tete).slice(), M = h.m.map(m => {
    const F = {}; for (const [k, n] of Object.entries(m.s)) { const g = [prend(n), k === 'ref' ? prend(n) : null, k === 'ref' ? prend(n) : null]; let i = 0, q = 0, r = 0; const base = k === 'sym' ? 5 : 4, par = k === 'sym' ? 3 : 4; F[k] = k === 'ref' ? () => { const v = g[0][i] | g[1][i] << 8 | g[2][i] << 16; i++; return v; } : k === 'coin' ? () => g[0][i++] : () => { if (!r) { q = g[0][i++]; r = par; } r--; const v = q % base; q = (q - v) / base; return v; }; }
    const R = parcours(m.t, m.np, m.nv, k => F[k](), null), { L, RP, de } = R, lieux = []; let P; const C = m.c.map(([t, md], k) => { if (k > 2) return canal(m.nv, t, (P ??= previsions(m, R, lieux))(k, md)); const X = canal(m.np, t, (X, i) => attendu(X, RP, i, md)), Y = new TYPES[t](m.nv); for (let i = 0; i < m.nv; i++) Y[i] = X[de[i]]; return lieux[k] = Y; });
    return { nv: m.nv, C, L };
  });
  return SORTIES[h.f](h, tete, M).buffer;
}
