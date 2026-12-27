// Écran du téléphone : le jeu est toujours en paysage. Si le téléphone est tenu debout (ou si le navigateur refuse de tourner), toute la page est couchée d'un quart de tour.
// Les autres modules lisent ecran.L et ecran.H (taille de la page vue par le jeu), et point(e) pour la place d'un doigt.
const V = globalThis.document ? globalThis : null, veut = r => !!V?.matchMedia?.(r).matches;
export const ecran = { /** Doigt comme pointeur principal. */ mobile: veut('(pointer: coarse)') && (V.navigator.maxTouchPoints ?? 1) > 0, /** Page tournée d'un quart de tour. */ couche: false, L: V?.innerWidth ?? 1280, H: V?.innerHeight ?? 720 };
let feuille = null;
function mesurer() {
  const l = innerWidth, t = innerHeight, r = document.documentElement; ecran.couche = ecran.mobile && t > l; ecran.L = ecran.couche ? t : l; ecran.H = ecran.couche ? l : t;
  if (!ecran.mobile) return; r.classList.add('mobile'); r.classList.toggle('couche', ecran.couche); r.style.setProperty('--ecran-l', ecran.L + 'px'); r.style.setProperty('--ecran-h', ecran.H + 'px');
  // style-couche.css (fabriqué par tools/build.mjs) : la même feuille, largeur et hauteur échangées
  if (!feuille) { feuille = document.querySelector('link[href="style-couche.css"]'); if (!feuille) { feuille = document.createElement('link'); feuille.rel = 'stylesheet'; feuille.href = 'style-couche.css'; feuille.media = 'not all'; document.head.append(feuille); } } feuille.media = ecran.couche ? 'all' : 'not all'; const base = document.querySelector('link[href="style.css"]'), pret = () => { if (base) base.media = ecran.couche ? 'not all' : 'all'; }; if (!ecran.couche || feuille.sheet) pret(); else feuille.addEventListener('load', pret, { once: true });
}
/** Place d'un doigt dans la page telle que le jeu la voit. */
export function point(e, o = { x: 0, y: 0 }) { if (ecran.couche) { o.x = e.clientY; o.y = innerWidth - e.clientX; } else { o.x = e.clientX; o.y = e.clientY; } return o; }
if (V?.addEventListener) { mesurer(); addEventListener('resize', mesurer); addEventListener('orientationchange', mesurer); }
/** Page couchée : les navigateurs font mal défiler une liste tournée, on la fait donc glisser nous-mêmes, avec son élan ; les curseurs aussi. */
function defiler() {
  let e = null, id = -1, y = 0, v = 0, t = 0, part = 0, boucle = 0; const P = { x: 0, y: 0 };
  const cherche = n => { for (; n && n !== document.body; n = n.parentElement) if (n.scrollHeight > n.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return n; return null; };
  const elan = () => { boucle = 0; if (!e || id >= 0 || Math.abs(v) < .02) return; const a = e.scrollTop; e.scrollTop = a + v * 16; v *= .95; if (e.scrollTop !== a) boucle = requestAnimationFrame(elan); };
  let cur = null, doigt = -1; const regle = o => { const L = +cur.min, M = +cur.max, r = cur.getBoundingClientRect(), v = String(L + (M - L) * Math.min(1, Math.max(0, (o.clientY - r.top) / r.height))); if (cur.value === v) return; cur.value = v; cur.dispatchEvent(new Event('input', { bubbles: true })); };
  addEventListener('pointerdown', o => { if (ecran.couche && doigt < 0 && o.target.type === 'range') { cur = o.target; doigt = o.pointerId; regle(o); } }); addEventListener('pointermove', o => { if (o.pointerId === doigt) regle(o); });
  const lache = o => { if (o.pointerId !== doigt) return; doigt = -1; cur.dispatchEvent(new Event('change', { bubbles: true })); }; addEventListener('pointerup', lache); addEventListener('pointercancel', lache);
  addEventListener('pointerdown', o => { if (!ecran.couche || id >= 0 || o.target.closest?.('input, .tactile')) return; e = cherche(o.target); if (!e) return; cancelAnimationFrame(boucle); id = o.pointerId; y = part = point(o, P).y; v = 0; t = o.timeStamp; });
  addEventListener('pointermove', o => { if (o.pointerId !== id) return; point(o, P); if (part !== null && Math.abs(P.y - part) < 6) return; part = null; const d = y - P.y, dt = Math.max(1, o.timeStamp - t); e.scrollTop += d; v = v * .6 + d / dt * .4; y = P.y; t = o.timeStamp; });
  const fin = o => { if (o.pointerId !== id) return; id = -1; if (o.timeStamp - t > 80) v = 0; elan(); }; addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
}
if (ecran.mobile) defiler();
