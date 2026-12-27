// Découpe les longs calculs : `await souffle()` rend la main au navigateur dès que la tranche en cours a trop duré, et ne coûte presque rien sinon.
// Allure (réglée par main.js) : 'vite' pendant un chargement ; 'doux' derrière un menu animé, une courte tranche par image ; 'pause' en course.
let debut = 0; const attente = [], page = typeof document !== 'undefined'; let port = null; export const allure = { mode: () => 'vite' };
if (page && typeof MessageChannel !== 'undefined') { const c = new MessageChannel(); port = c.port2; c.port1.onmessage = () => { debut = performance.now(); attente.shift()?.(); }; }
/** force : toujours rendre la main. */
export function souffle(force = false) { if (!port || !force && performance.now() - debut < (allure.mode() === 'vite' ? 9 : 4)) return null; return rendre(); }
async function rendre() {
  while (allure.mode() === 'pause') await new Promise(r => setTimeout(r, 150));
  if (allure.mode() === 'doux' && !document.hidden) await new Promise(r => { const t = setTimeout(r, 120); requestAnimationFrame(() => { clearTimeout(t); r(); }); });
  await new Promise(r => { attente.push(r); port.postMessage(0); });
}
