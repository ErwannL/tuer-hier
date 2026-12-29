// Premier fichier exécuté (1 Ko) : affiche une vue du site et lance le téléchargement (paquet commun, puis celui du site) pendant que main.js arrive encore.
/* global __JEU__ */
import './core/ecran.js'; // téléphone tenu debout : la page se couche avant la première image
let era = 'nuit'; try { era = ['nuit', 'crepuscule', 'zenith', 'neige', 'aube', 'averse', 'soir', 'sables', 'tempete'][JSON.parse(localStorage.getItem('tuer-hier.sauvegarde'))?.unlocked?.[0] | 0] ?? era; } catch { /* sauvegarde absente */ }
const im = new Image(); im.alt = ''; im.id = 'affiche'; im.src = `assets/affiche/${era}.webp`; im.onerror = () => im.remove();
Object.assign(im.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none', transition: 'opacity .9s' }); document.getElementById('vue').after(im);
const pars = u => fetch(u, { priority: 'high' }).catch(() => null), site = era === 'averse' || era === 'soir' ? 'ville' : era === 'sables' || era === 'tempete' ? 'desert' : 'institut';
globalThis.thAvant = { era, affiche: im, paquets: { jeu: pars(__JEU__.jeu), [site]: pars(__JEU__[site]), objets: pars(__JEU__.objets) } };
