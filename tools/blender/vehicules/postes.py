# Petites pièces des postes de conduite, vues de près par le conducteur. rx négatif : la pièce regarde vers l'œil et vers le haut. Le détail ne vit qu'au premier niveau (lod 0).
from commun import *

def repere(c, rx=0, ry=0): return Matrix.Translation(c) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')
def dans(M, f):
    """Tout ce que f bâtit est posé dans le repère M ; rien n'y est allégé."""
    n0 = len(PIECES); f()
    for o in PIECES[n0:]: o.data.transform(M); o['net'] = 1
def net(f):
    n0 = len(PIECES); f()
    for o in PIECES[n0:]: o['net'] = 1
def avec(part, f):
    n0 = len(PIECES); f()
    for o in PIECES[n0:]: o['part'] = part
def vis(x, y, z=0, r=.0042): disque(r, .004, 'alu', 'z', 8, b=.0012, c=(x, y, z + .002), lod=0); boite((x, y, z + .0042), (r * 1.3, r * .3, .0006), 'noir', b=0, lod=0)

def comodos(T, gauche=2, droite=1, l=.15):
    """Leviers sous le volant : clignotants, phares, essuie-glaces ; clé au contact et carénage de colonne."""
    x, y, z, r, i = T; M = repere((x, y, z), -i)
    def f():
        tour([(0, .0), (.036, .0), (.041, -.008), (.043, -.05), (.046, -.12), (.040, -.128), (0, -.128)], 'noir', 18, 'z', (0, 0, -.022), lod=0, lisse=40)
        for s, n in ((-1, gauche), (1, droite)):
            for j in range(n):
                y0 = .012 - j * .034; tube([(s * .036, y0, -.055), (s * .075, y0 + .004, -.052), (s * l, y0 + .012 + j * .008, -.040)], [.0055, .0045, .0055], 'noir', m=8, lis=3, lod=0); tour([(0, -.016), (.0085, -.014), (.0095, 0), (.0085, .014), (0, .016)], 'noir', 10, 'x', (s * (l + .006), y0 + .012 + j * .008, -.040), lod=0, lisse=50); disque(.0088, .003, 'peinture2', 'x', 10, c=(s * (l - .008), y0 + .0115 + j * .008, -.0405), lod=0)
        disque(.014, .010, 'chrome', 'x', 16, b=.003, c=(.046, -.035, -.085), lod=0); boite((.062, -.035, -.085), (.026, .021, .0035), 'alu', b=.001, seg=1, lod=0); tore(.012, .0012, 'chrome', 'x', 12, 4, c=(.082, -.044, -.085), lod=0); boite((.082, -.070, -.085), (.004, .035, .020), 'cuir', b=.002, seg=1, lod=0)
    dans(M, f)

def aerateur(c, l, h, rx=0, ry=0, n=5):
    def f():
        boite((0, 0, -.006), (l, h, .012), 'noir', b=.004, seg=2, lod=0); boite((0, 0, .0002), (l - .012, h - .012, .003), 'dessous', b=0, lod=0)
        for i in range(n): boite((0, (i - (n - 1) / 2) * (h - .014) / n, .003), (l - .014, .0022, .010), 'noir', b=0, lod=0, rx=.35)
        boite((0, 0, .008), (.010, .006, .010), 'peinture2', b=.002, seg=1, lod=0)
        for s in (1, -1): boite((s * (l / 2 - .0045), 0, .003), (.004, h - .004, .008), 'alu', b=.001, seg=1, lod=0)
    dans(repere(c, rx, ry), f)

def autoradio(c, rx=0, l=.182, h=.055):
    def f():
        boite((0, 0, -.004), (l, h, .012), 'noir', b=.003, seg=1, lod=0); boite((0, 0, .0015), (l - .062, h - .010, .004), 'alu', b=.0015, seg=1, lod=0); boite((0, h * .16, .0042), (l - .076, h * .34, .002), 'noir', b=0, lod=0)
        for i in range(11): boite((-l * .24 + i * l * .048, h * .13, .0055), (.0011, .006 if i % 5 else .011, .0006), 'recul', b=0, lod=0)
        boite((l * .07, h * .16, .0056), (.0016, h * .30, .0008), 'cligno', b=0, lod=0) # aiguille de la station
        for i in range(5): boite(((i - 2) * (l - .08) / 5, -h * .24, .0055), ((l - .08) / 5 - .003, .0105, .007), 'chrome', b=.002, seg=1, lod=0)
        for s in (1, -1): tour([(0, .022), (.0085, .0215), (.010, .019), (.010, .003), (.013, .002), (.013, 0)], 'noir', 16, 'z', (s * (l / 2 - .016), 0, .002), lod=0, lisse=30); tour([(0, .0225), (.007, .0224), (.0072, .0212)], 'chrome', 14, 'z', (s * (l / 2 - .016), 0, .002), lod=0)
    dans(repere(c, rx), f)

def temoins(c, rx, noms, pas=.017, r=.0048):
    def f():
        for i, m in enumerate(noms): x = (i - (len(noms) - 1) / 2) * pas; tore(r + .0012, .0014, 'chrome', 'z', 12, 4, c=(x, 0, .001), lod=0); tour([(0, .0035), (r * .7, .0028), (r, 0)], m, 12, 'z', (x, 0, 0), lod=0, lisse=60)
    dans(repere(c, rx), f)

def bascules(c, rx, n, pas=.034, rouge=None):
    """Interrupteurs à bascule dans leur cadre."""
    def f():
        for i in range(n):
            x = (i - (n - 1) / 2) * pas; boite((x, 0, 0), (.026, .038, .005), 'alu', b=.0015, seg=1, lod=0); boite((x, 0, .003), (.021, .032, .004), 'noir', b=.001, seg=1, lod=0); boite((x, .006 if i % 3 else -.006, .008), (.018, .017, .009), 'stop' if i == rouge else 'noir', b=.003, seg=1, lod=0, rx=-.32 if i % 3 else .32); boite((x, -.029, .001), (.020, .006, .0012), 'recul', b=0, lod=0)
    dans(repere(c, rx), f)

def tirettes(c, rx, n, pas=.05):
    def f():
        for i in range(n): x = (i - (n - 1) / 2) * pas; disque(.011, .004, 'alu', 'z', 14, b=.001, c=(x, 0, .001), lod=0); disque(.0035, .020, 'chrome', 'z', 8, c=(x, 0, .011), lod=0); tour([(0, .031), (.009, .030), (.012, .026), (.011, .020), (.005, .018)], 'noir', 14, 'z', (x, 0, 0), lod=0, lisse=40)
    dans(repere(c, rx), f)

def vide_poche(c, l, h, rx=0, charn=True):
    """Boîte à gants : couvercle ajusté dans son jour, serrure et tirette."""
    def f():
        boite((0, 0, -.004), (l + .010, h + .010, .010), 'dessous', b=0, lod=0); boite((0, 0, .003), (l, h, .012), 'tableau', b=.005, seg=2, lod=0); boite((0, h * .30, .010), (.090, .022, .004), 'dessous', b=.002, seg=1, lod=0); boite((0, h * .30 + .008, .014), (.086, .008, .012), 'chrome', b=.003, seg=1, lod=0); disque(.008, .006, 'chrome', 'z', 14, b=.002, c=(.068, h * .30, .011), lod=0); boite((.068, h * .30, .0145), (.0014, .007, .0006), 'noir', b=0, lod=0)
        if charn: [boite((s * l * .36, -h / 2 - .001, .008), (.040, .008, .006), 'alu', b=.002, seg=1, lod=0) for s in (1, -1)]
    dans(repere(c, rx), f)

def tablette(c, l, ep=.02, rx=0, n=9):
    """Jours de dégivrage au pied du pare-brise."""
    def f():
        for i in range(n): boite(((i - (n - 1) / 2) * l / n, 0, 0), (l / n * .82, .003, .012), 'dessous', b=0, lod=0); boite(((i - (n - 1) / 2) * l / n, .0015, .0085), (l / n * .86, .003, .003), 'noir', b=0, lod=0)
    dans(repere(c, rx), f)

def levier(base, tete, soufflet=.045, r=.0075, pommeau=.024):
    """Levier de vitesses : soufflet à plis, tige, pommeau et sa plaque de grille."""
    a, b = np.array(base, float), np.array(tete, float); d = (b - a) / np.linalg.norm(b - a)
    def f():
        P = []
        for i in range(9): t = i / 8; q = soufflet * (1 - t) ** .8 + r * 1.5 + (.005 if i % 2 else -.002) * (1 - t * .6); P.append((q, t * soufflet * 1.5))
        tour([(soufflet * 1.45, .0), (soufflet * 1.4, .006)] + P, 'cuir', 18, 'y', tuple(a), lod=0, lisse=60); tube([tuple(a + d * soufflet), tuple(b)], r, 'chrome', m=10, lod=0)
        tour([(r * 1.3, -pommeau * 1.05), (pommeau * .62, -pommeau * .8), (pommeau, -pommeau * .05), (pommeau * .92, pommeau * .5), (pommeau * .58, pommeau * .82), (0, pommeau * .88)], 'noir', 18, 'y', tuple(b), lod=0, lisse=60); tour([(0, pommeau * .90), (pommeau * .5, pommeau * .87), (pommeau * .56, pommeau * .82)], 'recul', 14, 'y', tuple(b), lod=0)
        for x, z, l, q in ((-1, 0, 0, 1), (0, 0, 0, 1), (1, 0, 0, 1), (0, 0, 1, 0)): boite((b[0] + x * pommeau * .28, b[1] + pommeau * .90, b[2]), (pommeau * .07 if q else pommeau * .6, .001, pommeau * .62 if q else pommeau * .07), 'noir', b=0, lod=0)
    net(f)

def frein_main(c, l=.26, rx=.16):
    def f():
        boite((0, .0, .02), (.055, .030, .15), 'noir', b=.012, lod=0); boite((0, .035, .02), (.020, .022, l), 'alu', b=.004, seg=1, lod=0); tube([(0, .042, l * .10 * -1), (0, .044, -l * .52)], .0145, 'noir', m=10, lod=0); [tore(.0148, .0016, 'noir', 'z', 12, 4, c=(0, .0425 + .0004 * j, -l * (.16 + j * .05)), lod=0) for j in range(7)]; disque(.007, .022, 'chrome', 'z', 10, b=.003, c=(0, .044, -l * .54), lod=0)
    dans(repere(c, rx), f)

def manivelle(c, s, tour_=.7, l=.075):
    """Lève-vitre sur la garniture de porte ; s : côté (la garniture regarde vers -s)."""
    x, y, z = c; e = -s; dy, dz = math.cos(tour_) * l, math.sin(tour_) * l
    def f():
        disque(.021, .010, 'chrome', 'x', 18, b=.003, c=(x + e * .005, y, z), lod=0); tube([(x + e * .012, y, z), (x + e * .018, y + dy * .5, z + dz * .5), (x + e * .022, y + dy, z + dz)], [.009, .006, .006], 'chrome', m=8, plat=.7, lod=0); tour([(0, 0), (.006, .001), (.0105, .008), (.0110, .022), (.008, .030), (0, .031)], 'noir', 14, 'x', (x + e * .022 + (0 if e > 0 else -.031), y + dy, z + dz), lod=0, lisse=50)
    net(f)

def ouvre_porte(c, s, l=.10):
    x, y, z = c; e = -s
    def f(): boite((x + e * .002, y, z), (.006, .046, l + .030), 'noir', b=.003, seg=1, lod=0); boite((x + e * .005, y, z), (.004, .034, l + .014), 'dessous', b=0, lod=0); boite((x + e * .011, y + .003, z - .008), (.006, .020, l * .8), 'chrome', b=.0025, seg=1, lod=0, rx=.06)
    net(f)

def pedales(X, y, z, larg=.055, haut=.07, rx=-.5, acc=True):
    def f():
        for i, x in enumerate(X):
            d = acc and i == len(X) - 1; h = haut * (1.7 if d else 1); w = larg * (.8 if d else 1); M = repere((x, y, z), rx); n0 = len(PIECES); boite((0, 0, 0), (w, h, .010), 'alu', b=.002, seg=1, lod=0); boite((0, 0, .008), (w * .96, h * .96, .008), 'gomme', b=.003, seg=1, lod=0)
            for j in range(5): boite((0, (j - 2) * h * .18, .0135), (w * .84, .004, .004), 'gomme', b=0, lod=0)
            for o in PIECES[n0:]: o.data.transform(M)
            tube([(x, y + .01, z - .012), (x, y + .10, z - .085), (x, y + .22, z - .09)], .007, 'noir', m=7, lis=3, lod=0)
    net(f)

def ceinture(haut, epaule, bas, s=1, w=.047):
    """Sangle de sécurité pendue au montant, enrouleur et boucle."""
    P = courbe([haut, epaule, bas], 7); G = []
    for i, p in enumerate(P): t = np.array(P[min(i + 1, len(P) - 1)]) - np.array(P[max(i - 1, 0)]); G.append([np.array(p) + np.array([0, 0, q * w / 2]) + np.array([-s * .0012, 0, 0]) * u for q, u in ((-1, 1), (1, 1), (1, -1), (-1, -1))])
    def f(): nappe(G, 'noir', ferme_u=True, bouts=(True, True), lod=0, lisse=30); boite(haut, (.022, .040, .055), 'noir', b=.008, lod=0); disque(.011, .030, 'chrome', 'x', 12, b=.003, c=haut, lod=0); boite((bas[0], bas[1] + .02, bas[2]), (.030, .10, .065), 'noir', b=.010, lod=0); boite((P[9][0] - s * .003, P[9][1], P[9][2]), (.004, .055, .058), 'chrome', b=.002, seg=1, lod=0)
    net(f)

def pare_soleil(c, l, h=.13, rx=-1.25, s=1):
    def f():
        boite((0, -h / 2, 0), (l, h, .018), 'tissu', b=.008, seg=2, lod=0); tube([(-l / 2 + .01, -.004, 0), (l / 2 + .02, -.004, 0)], .004, 'chrome', m=7, lod=0); [boite((q * l * .40, .002, 0), (.022, .018, .020), 'recul', b=.004, seg=1, lod=0) for q in (-1, 1)]; boite((s * -l * .1, -h * .55, .0095), (l * .34, h * .42, .002), 'miroir', b=0, lod=0)
    dans(repere(c, rx), f)

def couture(P, r=.0016, mat='noir', m=4): net(lambda: tube(P, r, mat, m=m, lod=0, bouts=False))
def balai(P, l, haut=.0, n=1):
    """Essuie-glace : bras à ressort, étrier, raclette de caoutchouc. P : axe, coude, milieu de lame ; l : [dx, dy, dz] demi-lame."""
    a, b, c = [np.array(p, float) for p in P]; d = np.array(l, float)
    def f():
        disque(.014, .022, 'noir', 'y', 12, b=.004, c=tuple(a), lod=0); disque(.007, .030, 'alu', 'y', 6, c=tuple(a), lod=0); tube([a, b, c], [.0075, .005, .004], 'noir', m=6, lod=1); tube([c - d * .55 + (0, .010, 0), c + (0, .013, 0), c + d * .55 + (0, .010, 0)], .0035, 'alu', m=5, lod=0); tube([c - d, c + d], .0045, 'alu', m=4, lod=1); tube([c - d + (0, -.007, -.004), c + d + (0, -.007, -.004)], .0045, 'gomme', m=4, lod=0)
    net(f)
def poste_radio(c, rx=0, ry=0):
    """Émetteur de bord et son micro au bout d'un cordon torsadé."""
    def f():
        boite((0, 0, 0), (.17, .052, .13), 'noir', b=.006, seg=1, lod=0); boite((0, 0, .066), (.166, .048, .004), 'alu', b=.0015, seg=1, lod=0); boite((-.030, .006, .069), (.052, .018, .003), 'cligno', b=0, lod=0); [disque(.0085, .014, 'noir', 'z', 14, b=.002, c=(x, .006, .074), lod=0) for x in (.028, .052, .074)]; [boite((-.055 + i * .015, -.015, .069), (.009, .005, .003), 'recul', b=.001, seg=1, lod=0) for i in range(5)]
        boite((-.115, .0, .045), (.038, .068, .024), 'noir', b=.009, lod=0); [boite((-.115, .012 - j * .006, .0575), (.022, .0018, .002), 'dessous', b=0, lod=0) for j in range(5)]; q = [(-.115 + .010 * math.cos(t * 9) + .10 * t / 6.3, -.040 - .075 * math.sin(t / 2) + .010 * math.sin(t * 9), .05) for t in np.linspace(0, 6.28, 64)]; tube(q, .0026, 'noir', m=4, lod=0)
        boite((0, .035, 0), (.19, .006, .05), 'alu', b=.002, seg=1, lod=0)
    dans(repere(c, rx, ry), f)
