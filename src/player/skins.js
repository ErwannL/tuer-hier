// Finitions des armes : des teintes, un motif et une rugosité, jamais un nouveau programme. Les motifs sont dans gunkit.js (fonction finition).
// pal : réglages de matière remplacés (voir PAL) ; motif : 0 aucun, 1 camouflage, 2 givre, 3 braise, 4 courbes de niveau, 5 gravure ; a, b : couleurs du motif.
const SOBRE = { wear: .5, scratch: .2 };
export const SKINS = [
  { id: 'origine', name: 'Origine', motif: 0 },
  { id: 'sable', name: 'Sable', motif: 1, a: 0x5d5034, b: 0xb39c70, pal: { ardoise: { color: 0x8f7a52, metal: .1, rough: .72 }, anodise: { color: 0x7d6a47, metal: .1, rough: .74 }, sable: { color: 0x94805a, rough: .76 }, polymere: { color: 0x4a4030 } } },
  { id: 'givre', name: 'Givre', motif: 2, echelle: 2.6, a: 0x9aa9b2, b: 0xf4f8fa, pal: { ardoise: { color: 0xc3cdd2, metal: .1, rough: .42, bare: 0x6d7679 }, anodise: { color: 0x8e9aa1, metal: .2, rough: .4, bare: 0x565e62 }, sable: { color: 0xd4dbde, metal: .05, rough: .38, bare: 0x7c8689 }, polymere: { color: 0x3c444a } } },
  { id: 'braise', name: 'Braise', motif: 3, echelle: 1.7, a: 0x2c1712, b: 0xff5a14, lueur: 1.5, pal: { ardoise: { color: 0x17100e, metal: .2, rough: .7, ...SOBRE }, anodise: { color: 0x120e0d, metal: .3, rough: .6, ...SOBRE }, sable: { color: 0x241310, metal: .1, rough: .74, ...SOBRE }, polymere: { color: 0x120e0d } } },
  { id: 'minuit', name: 'Minuit', motif: 4, a: 0x0a1230, b: 0x8f9bb8, pal: { ardoise: { color: 0x101d4a, metal: .75, rough: .26, scratch: .1 }, anodise: { color: 0x090d1e, metal: .7, rough: .3, scratch: .1 }, sable: { color: 0x16255c, metal: .75, rough: .24, scratch: .1 }, polymere: { color: 0x0b0d16 } } },
  { id: 'or', name: 'Or', motif: 5, a: 0x1c1206, b: 0x000000, pal: { ardoise: { color: 0xd9a441, metal: 1, rough: .2, wear: .4, bare: 0xffe2a0, scratch: .25 }, anodise: { color: 0x14110d, metal: .7, rough: .24, bare: 0xd9a441 }, sable: { color: 0xc88f30, metal: 1, rough: .24, wear: .4, bare: 0xffe2a0, scratch: .25 }, polymere: { color: 0x110f0d }, noirci: { color: 0xa87a2c, metal: 1, rough: .26, bare: 0xffe2a0 } } },
  { id: 'averse', name: 'Averse', motif: 4, echelle: 5, a: 0x16211f, b: 0x7fb3a6, pal: { ardoise: { color: 0x1f3a36, metal: .6, rough: .16, scratch: .1 }, anodise: { color: 0x0f1716, metal: .6, rough: .18, scratch: .1 }, sable: { color: 0x2a4d46, metal: .55, rough: .16, scratch: .1 }, polymere: { color: 0x0f1413 } } },
  { id: 'mirage', name: 'Mirage', motif: 2, echelle: 1.1, a: 0xb5763f, b: 0xf0d2a4, pal: { ardoise: { color: 0xc48a55, metal: .15, rough: .66, ...SOBRE }, anodise: { color: 0x7d4a2c, metal: .2, rough: .6, ...SOBRE }, sable: { color: 0xdcae78, metal: .05, rough: .72, ...SOBRE }, polymere: { color: 0x4b2f20 } } },
  { id: 'zero', name: 'Zéro', motif: 5, a: 0xb9b3a6, b: 0x000000, pal: { ardoise: { color: 0xe6e1d5, metal: 0, rough: .5, bare: 0x8b867b, scratch: .15 }, anodise: { color: 0xcbc5b7, metal: 0, rough: .52, bare: 0x77736a }, sable: { color: 0xf0ece1, metal: 0, rough: .46, bare: 0x8b867b, scratch: .15 }, polymere: { color: 0x24211e } } },
];
/** Tenues : le cuir des gants et la toile des manches. Mêmes ids que TENUES dans src/game/medals.js. */
export const TENUES = [
  { id: 'service', name: 'Service', pal: {} },
  { id: 'conducteur', name: 'Conducteur', pal: { gant: { color: 0x2a2320, tint2: 0x1c2436 }, manche: { color: 0x25304a, tint2: 0x1a2238, rough: .88 } } },
  { id: 'essai', name: 'Essai', pal: { gant: { color: 0xb9b2a4, tint2: 0xd7d2c6, rough: .5 }, manche: { color: 0xd9d4c8, tint2: 0xbf5a24, rough: .7, grime: .3 } } },
  { id: 'chauffeur', name: 'Camion 0417', pal: { gant: { color: 0x7a5430, tint2: 0x5d5140, wear: .7 }, manche: { color: 0x9a7f55, tint2: 0x7b6443, grime: .7 } } },
];
/** Au volant : la manche et le gant du corps que l'on voit sur le siège. */
TENUES.push({ id: 'siege', cachee: true, pal: { gant: { color: 0x1a1b1f, tint2: 0x15181f }, manche: { color: 0x141b27, tint2: 0x10151e, rough: .85 } } });
/** Finition et tenue ensemble : une seule palette pour gunkit.js. */
export const habille = (id, tenue) => { const f = skin(id), t = TENUES.find(x => x.id === tenue) ?? TENUES[0]; return { ...f, pal: { ...f.pal, ...t.pal } }; };
export const skin = id => SKINS.find(s => s.id === id) ?? SKINS[0];
