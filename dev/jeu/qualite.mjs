// Premier lancement sans #essai : qualité d'après la carte, mesure sur l'écran titre, compteur F3, perte puis retour de la carte graphique.
export default async ({ open }) => {
  const p = await open(''), regl = () => p.evaluate(() => { const s = JSON.parse(localStorage.getItem('tuer-hier.reglages')); return [s.quality, s.qualityFrom, s.showFps].join(' '); }); console.log('au titre :', await regl());
  await p.keyboard.press('F3'); await p.waitForTimeout(9000); const box = () => p.evaluate(() => [...document.body.children].at(-1).innerText.replace('\n', ' / ')); console.log('compteur :', await box(), '| réglages :', await regl()); await p.screenshot({ path: 'shots/jeu/qualite.jpg', type: 'jpeg' });
  await p.waitForFunction(() => /mesure/.test(localStorage.getItem('tuer-hier.reglages')), null, { timeout: 90000 }); console.log('après mesure :', await regl(), '|', await box());
  await p.evaluate(() => { window.jeton = 1; window.ext = document.getElementById('vue').getContext('webgl2').getExtension('WEBGL_lose_context'); ext.loseContext(); }); await p.waitForTimeout(1500); console.log('carte perdue :', await p.evaluate(() => document.documentElement.dataset.ecran + ' : ' + document.body.innerText.replace(/\s+/g, ' ').slice(0, 160)));
  await p.evaluate(() => ext.restoreContext()); await p.waitForFunction(() => !window.jeton && document.documentElement.dataset.ecran === 'title'); console.log('page repartie :', await regl());
};
