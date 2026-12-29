/** Les dix vues témoins du rendu : [époque, position, visée, champ, visée du mur à 50 cm]. Une par époque, plus une intérieure. Avec banc.mjs : `await dix(B, 'avant')`. */
export const DIX = {
  nuit: ['nuit', [-34, 22, -26], [30, 25, 22], 75, [-40, 21.6, -30]], crepuscule: ['crepuscule', [30, 27.7, 12], [0, 34, 0], 80, [0, 26, 0]],
  zenith: ['zenith', [-26, 22, 32], [20, 24, -14], 75, [-60, 22, 20]], neige: ['neige', [-34, 22, -26], [30, 25, 22], 75, [-40, 21.6, -30]], aube: ['aube', [-6, 3.8, 169], [2, 14, 120], 75, [2, 3.8, 100]],
  averse: ['averse', [-30, 9.9, 28], [10, 13, -20], 75, [-60, 9.9, 28]], soir: ['soir', [-60, 7.2, 114], [40, 9, 124], 75, [-60, 7.2, 90]],
  sables: ['sables', [34, 3, 34], [0, 5, 0], 75, [0, 3, 0]], tempete: ['tempete', [0, 1.8, 30], [0, 6, -20], 75, [-20, 1.8, 30]], dedans: ['zenith', [112, 13.7, 112], [140, 15, 132], 80, [112, 13.7, 90]],
};
/** Place la caméra à `d` mètres de la surface vue depuis `pos` dans la direction de `but`, un peu de biais. Rend [pos, but, champ]. */
export const colle = (p, pos, but, d = .5) => p.evaluate(([q, b, d]) => { const V = __T.Vector3, o = new V(...q), v = new V(...b).sub(o).normalize(), h = TH.physics.raycast(o, v, 90); if (!h) return null; const n = h.normal ?? v.clone().negate(), P = h.point.clone().addScaledVector(n, d), t = new V(-n.z, 0, n.x).normalize(); P.addScaledVector(t, -d * .45); return [P.toArray(), h.point.clone().addScaledVector(t, d * .35).toArray(), 70, h.surface ?? h.tag ?? null]; }, [pos, but, d]);
export async function dix(B, nom, { que, pres = true, loin = true, N = 8 } = {}) {
  for (const [k, [e, pos, but, fov, mur]] of Object.entries(DIX)) { if (que && !que.includes(k)) continue; await B.ere(e); if (loin) await B.vue(e, [pos, but, fov], `${nom}-${k}`, N); if (pres) { const v = await colle(B.p, pos, mur); if (v) { console.log(k, JSON.stringify(v)); await B.vue(e, v, `${nom}-${k}-mur`, N); } else console.log(k, 'pas de mur'); } }
}
