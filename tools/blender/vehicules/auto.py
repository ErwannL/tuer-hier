# Berline et tout-terrain : coque basse lissée, habitacle en anneaux (vitres, montants, pavillon), passages de roue creusés, intérieur complet.
from commun import *
from postes import *

def habitacle(H, x, zf, zr, rc, ceint, toit, montants, dz=.0, cadre=.035, bombe=.035, peau='peinture', vitre_lat=True, n_toit=5, joint='noir', haut_vitre=.075, bas_vitre=.02):
    """Pavillon et vitrages : anneaux horizontaux de `ceint` à `toit`. x, zf, zr : demi-largeur, avant, arrière en fonction de la hauteur ; montants : [(début, fin)] des vitres latérales, en fraction de la longueur."""
    h0, h1 = ceint, toit; hv0, hv1 = h0 + bas_vitre, h1 - haut_vitre; hs = [h0, hv0 - .001, hv0] + list(np.linspace(hv0, hv1, 6)[1:]) + [h1 - .035]
    lat = sorted({0, 1} | {a for m in montants for a in m}); L = []
    for a, b in zip(lat[:-1], lat[1:]): L += list(np.linspace(a, b, max(2, int((b - a) * 14) + 1))[:-1])
    L += [1]; fr = [0, .3, .6, .86, .93]; G, KEY = [], None
    def anneau(h, inset=0, dy=0):
        X, F, R = x(h) - inset, zf(h) + inset, zr(h) - inset; r = min(rc, X * .5); P, key = [], []
        for t in fr: P.append((X - r) * t / .93 if t < .93 else (X - r)); key.append(('av', t))
        pts = [(p, F + bombe * (p / X) ** 2 * .9) for p in P]; z1 = F + bombe * .8
        for a in (.33, .66): pts.append((X - r + r * math.sin(a * math.pi / 2), z1 + r - r * math.cos(a * math.pi / 2))); key.append(('coin', a))
        za, zb = z1 + r, R - bombe * .8 - r
        for t in L: pts.append((X, za + (zb - za) * t)); key.append(('lat', t))
        for a in (.33, .66): pts.append((X - r + r * math.cos(a * math.pi / 2), zb + r * math.sin(a * math.pi / 2))); key.append(('coin', a))
        for t in fr[::-1]: P2 = (X - r) * t / .93 if t < .93 else X - r; pts.append((P2, R - bombe * (P2 / X) ** 2 * .9)); key.append(('ar', t))
        full = [(a, h + dy, b) for a, b in pts] + [(-a, h + dy, b) for a, b in pts[::-1][1:-1]]; k2 = key + key[::-1][1:-1]; return full, k2
    for h in hs: g, KEY = anneau(h); G.append(g)
    def mats(i, j):
        k, k2 = KEY[j], KEY[(j + 1) % len(KEY)]; 
        if not (2 <= i <= 6): return peau if i > 6 else joint
        if k[0] == k2[0] == 'av': return 'verre' if max(k[1], k2[1]) <= .94 else peau
        if k[0] == k2[0] == 'ar': return 'verre' if max(k[1], k2[1]) <= .94 else peau
        if k[0] == k2[0] == 'lat' and vitre_lat:
            a, b = sorted((k[1], k2[1])); return 'verre' if any(a >= m[0] - 1e-6 and b <= m[1] + 1e-6 for m in montants) else peau
        return peau
    # pavillon : bord roulé puis bombé
    for q in range(1, 5): a = q / 4 * math.pi / 2; g, _ = anneau(h1 - .035, .06 * (1 - math.cos(a)), .035 * math.sin(a)); G.append(g)
    base, _ = anneau(h1 - .035, .06, .035); c = np.array(base); ctr = np.array([0, c[0][1], (c[:, 2].min() + c[:, 2].max()) / 2])
    for q in (.8, .55, .25, .0): p = ctr + (c - ctr) * q; p[:, 1] = c[:, 1] + .028 * (1 - q * q); G.append([tuple(v) for v in p])
    o = nappe(G, peau, ferme_u=True, mats=mats, lisse=38, nom='habitacle')
    # vitres à part, un peu en retrait ; le reste prend de l'épaisseur
    vm = MAT['verre']; g = o.copy(); g.data = o.data.copy(); bpy.context.scene.collection.objects.link(g); PIECES.append(g); g['lisse'] = 60; g['lod'] = 2
    for ob, garde in ((o, False), (g, True)):
        bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if (f.material_index == vm) != garde], context='FACES'); bm.to_mesh(ob.data); bm.free()
    bm = bmesh.new(); bm.from_mesh(g.data); bm.normal_update()
    for v in bm.verts: v.co -= v.normal * .012
    bm.to_mesh(g.data); bm.free(); epaisseur(o, cadre, 'tissu'); return o, g

def siege(c, w, h, mat='cuir', dos=.24, prof=.5, **k):
    x, y, z = c; a = boite((x, y, z), (w, .13, prof), mat, b=.045, seg=3, rx=.1, **k); b = boite((x, y + h / 2 + .02, z + prof / 2 + .02 + h * .12), (w * .94, h, .12), mat, b=.05, seg=3, rx=dos, **k); return a, b
def appuie(c, w, mat='cuir', **k): return boite(c, (w, .15, .08), mat, b=.035, seg=3, rx=.2, **k)
def volant(T, branches=3, mat='noir'):
    x, y, z, r, i = T; K = dict(part=VOLANT); L = [tore(r, .0145, mat, 'z', 40, 8, lod=2, **K), disque(.055, .035, mat, 'z', 20, b=.01, lod=1, **K), disque(.026, .012, 'chrome', 'z', 16, b=.003, lod=0, c=(0, 0, .02), **K)]
    for a in ([-.42, math.pi + .42, -math.pi / 2] if branches == 3 else [0, math.pi]): b = boite((r * .52, 0, 0), (r * .92, .026, .008), 'alu', b=.003, seg=1, lod=1, **K); b.data.transform(Matrix.Rotation(a, 4, 'Z')); L.append(b)
    for o in L: o.data.transform(Matrix.Translation((x, y, z)) @ Matrix.Rotation(-i, 4, 'X'))
    colonne = tube([(x, y - .02, z - .03), (x, y - .02 - .3 * math.sin(i), z - .03 - .3 * math.cos(i))], .032, 'noir', m=10, lod=1); return L, colonne
def cadran(c, r, u0, rx, lod=2):
    """Cadran rond : u code le numéro (0 vitesse, .5 régime), v le reste ; coordonnées lues par le shader."""
    n = 28; V = [(0, 0, 0)] + [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), 0) for i in range(n)]; UV = [(u0 + .25, .5)] + [(u0 + .25 + .245 * math.cos(2 * math.pi * i / n), .5 + .49 * math.sin(2 * math.pi * i / n)) for i in range(n)]
    o = objet(V, [(0, i + 1, (i + 1) % n + 1) for i in range(n)], 'cadran', uv=UV, lod=lod); bouge(o, *c, rx=rx); b = tore(r + .003, .005, 'chrome', 'z', 28, 6, lod=0); bouge(b, *c, rx=rx); o['net'] = b['net'] = 1; return o

def phare_rond(c, r, axe=0, **k):
    L = [tour([(r * 1.12, .0), (r * 1.16, -.02), (r * 1.1, -.034), (r * 1.0, -.03)], 'chrome', 32, 'z', c, sym=True, lod=1), tour([(r * 1.0, -.026), (r * .8, -.04), (r * .45, -.05), (0, -.054)], 'phare', 32, 'z', c, sym=True, lod=2)]
    for o in L: o['net'] = 1  # vus de près : jamais allégés au niveau 0
    tour([(r, -.026), (r * .9, .05), (r * .4, .09), (0, .1)], 'alu', 20, 'z', c, sym=True, lod=0)
def arc_pare(W, z, y, h, ep, mat, courbure, n=13, retour=.35, sens=-1, **k):
    """Pare-chocs : barre arrondie qui suit la caisse et revient sur les côtés."""
    P = [(-W, y, z - sens * retour)] + [(W * math.sin(a), y, z - sens * courbure * (1 - math.cos(a))) for a in np.linspace(-math.pi / 2 * .96, math.pi / 2 * .96, n)] + [(W, y, z - sens * retour)]
    P[1:1] = [(-W, y, z - sens * retour * .5)]; P[-1:-1] = [(W, y, z - sens * retour * .5)]
    S = arrondi([(-ep / 2, -h / 2), (ep / 2, -h / 2), (ep / 2, h / 2), (-ep / 2, h / 2)], .3 * ep, 2); G = []
    for i, p in enumerate(P):
        a, b = np.array(P[max(0, i - 1)]), np.array(P[min(len(P) - 1, i + 1)]); t = b - a; t /= np.linalg.norm(t); d = np.array([t[2], 0, -t[0]]); d = d if d[2] * sens > 0 or abs(d[2]) < .2 else -d
        G.append([np.array(p) + d * u + np.array([0, 1, 0]) * v for u, v in [(-ep / 2, -h / 2), (ep / 2 - .012, -h / 2), (ep / 2, -h / 2 + .014), (ep / 2, h / 2 - .014), (ep / 2 - .012, h / 2), (-ep / 2, h / 2)]])
    return nappe(G, mat, ferme_u=True, bouts=(True, True), lisse=50, **k)

def berline():
    vide(); R = .325; ZA, ZB = -1.38, 1.32; Z0, Z1 = -2.2, 2.24
    cap = lambda z: pch(z, [-2.2, -1.9, -1.2, -.62, .2, 1.35, 1.7, 2.0, 2.24], [.70, .765, .845, .885, .90, .90, .888, .868, .835]) # ligne de caisse au centre
    larg = lambda z: pch(z, [-2.2, -1.9, -1.4, -.5, .5, 1.4, 1.95, 2.24], [.775, .825, .86, .878, .88, .868, .835, .79]); bas = lambda z: pch(z, [-2.2, -1.95, -1.75, 1.8, 2.0, 2.24], [.34, .27, .2, .2, .28, .36])
    def sec(z):
        w, y, b = larg(z), cap(z), bas(z); return arrondi([(0, b), (w - .1, b), (w - .018, b + .075), (w, .5), (w - .012, .655), (w - .055, y - .075), (w - .13, y - .022), (w * .42, y + .008), (0, y + .014)], [.05, .05, .2, .02, .06, .08, .3], 3)
    c = coque(list(np.linspace(Z0, Z1, 46)), sec, 'peinture', bout=(.1, .1), n=34, crane=.03, lisse=32, nom='caisse')
    for z in (ZA, ZB): # passages de roue
        creuse(c, disque(R + .062, .5, 'dessous', 'x', 40, c=(.85, R + .01, z), lisse=60)); creuse(c, disque(R + .062, .5, 'dessous', 'x', 40, c=(-.85, R + .01, z), lisse=60))
        for s in (1, -1): # lèvre du passage
            P = [(s * (larg(z) - .004 + .004 * math.sin(a)), R + .01 + (R + .068) * math.sin(a), z + (R + .068) * math.cos(a)) for a in np.linspace(-.12, math.pi + .12, 26)]; tube(P, .011, 'peinture', m=6, lod=1)
    creuse(c, boite((0, .78, .32), (1.52, .98, 2.02), 'tissu', b=.05)); creuse(c, boite((0, .56, -2.24), (1.42, .17, .12), 'noir', b=.01)); creuse(c, boite((0, .64, 2.27), (1.4, .19, .1), 'noir', b=.01))
    habitacle(1, lambda h: pch(h, [.86, 1.1, 1.38], [.80, .745, .635]), lambda h: pch(h, [.86, 1.1, 1.38], [-.80, -.52, -.17]), lambda h: pch(h, [.86, 1.1, 1.38], [1.50, 1.30, 1.02]), .085, .872, 1.43, [(.03, .43), (.47, .81), (.835, .94)], haut_vitre=.085)
    # face avant : calandre, phares ronds jumelés, clignotants, pare-chocs
    for i in range(9): boite((0, .487 + i * .0185, -2.196), (.72, .0065, .02), 'chrome', b=.002, seg=1, lod=1)
    boite((0, .56, -2.185), (.74, .172, .01), 'noir', b=0, lod=2)
    for x in (0, -.366, .366): boite((x, .56, -2.2), (.012, .172, .026), 'chrome', b=.003, seg=1, lod=1)
    disque(.034, .012, 'chrome', 'z', 6, c=(0, .56, -2.216), lod=0); phare_rond((.455, .56, -2.185), .078); phare_rond((.625, .56, -2.168), .066)
    boite((.6, .432, -2.17), (.24, .04, .03), 'cligno', b=.008, sym=True, lod=1, ry=-.06)
    arc_pare(.80, -2.29, .385, .1, .06, 'chrome', .12, sens=-1, retour=.42, lod=2); arc_pare(.805, -2.305, .385, .03, .055, 'gomme', .12, sens=-1, retour=.42, lod=1); boite((.32, .33, -2.27), (.05, .09, .04), 'chrome', b=.01, sym=True, lod=0)
    boite((0, .37, -2.335), (.5, .105, .008), 'plaque', b=.002, seg=1, lod=1); boite((0, .235, -2.12), (1.25, .1, .1), 'noir', b=.02, lod=1)
    # arrière
    boite((.52, .645, 2.225), (.36, .15, .035), 'stop', b=.012, sym=True, lod=2); boite((.665, .645, 2.236), (.1, .1, .03), 'cligno', b=.008, sym=True, lod=1); boite((.385, .645, 2.236), (.07, .1, .03), 'recul', b=.008, sym=True, lod=1); boite((.52, .645, 2.222), (.385, .172, .03), 'chrome', b=.01, sym=True, lod=1)
    arc_pare(.81, 2.33, .405, .1, .06, 'chrome', .1, sens=1, retour=.42, lod=2); arc_pare(.815, 2.345, .405, .03, .055, 'gomme', .1, sens=1, retour=.42, lod=1); boite((0, .63, 2.25), (.5, .105, .01), 'plaque', b=.002, seg=1, lod=1); boite((0, .25, 2.12), (1.2, .1, .1), 'noir', b=.02, lod=1)
    tube([(-.45, .22, 1.6), (-.45, .22, 2.1), (-.45, .205, 2.33)], .024, 'alu', m=10, lod=1)
    # flancs : baguette, poignées, rétroviseurs, gouttières, essuie-glaces, bas de caisse
    for a, b in ((-.94, .0), (.02, .86)): boite((.884, .52, (a + b) / 2), (.014, .034, b - a - .02), 'noir', b=.005, seg=1, sym=True, lod=1); boite((.89, .52, (a + b) / 2), (.008, .012, b - a - .04), 'chrome', b=.002, seg=1, sym=True, lod=0)
    for z in (-.12, .76): boite((.876, .73, z), (.022, .028, .15), 'chrome', b=.008, sym=True, lod=1)
    boite((.8, .2, -.02), (.05, .07, 1.9), 'noir', b=.015, sym=True, lod=1)
    for s in (1, -1):
        tube([(s * .80, .90, -.55), (s * .87, .945, -.57)], .012, 'chrome', m=6, lod=1); o = boite((s * .925, .97, -.565), (.15, .1, .06), 'chrome', b=.022, seg=3, lod=2, ry=s * .14); boite((s * .925, .97, -.532), (.13, .08, .004), 'miroir', b=0, lod=1, ry=s * .14)
        P = [(s * (pch(h, [.86, 1.1, 1.38], [.80, .745, .635]) + .004), h, z) for h, z in ((1.0, -.52), (1.2, -.27), (1.385, .02), (1.395, .45), (1.385, .86), (1.25, 1.02))]; tube(P, .007, 'chrome', m=5, lis=4, lod=1)
    for x in (-.42, .16): balai([(x, .895, -.835), (x + .1, .930, -.775), (x + .30, .950, -.745)], (.21, .010, .012))
    for x in (-.2, .2): boite((x, .795, 2.20), (.10, .010, .03), 'noir', b=.003, seg=1, lod=0) # éclairage de plaque
    for s in (1, -1): boite((s * .76, .22, 1.70), (.18, .20, .010), 'gomme', b=.003, seg=1, lod=0); [disque(.0075, .010, 'chrome', 'x', 12, b=.002, c=(s * .879, .705, z + .055), lod=0) for z in (-.12, .76)]
    tube([(.62, .88, -1.0), (.66, 1.55, -.8)], .003, 'chrome', m=4, lod=0)
    # habitacle : plancher, planche de bord, sièges, tableau
    boite((0, .3, .3), (1.5, .03, 2.0), 'tissu', b=0, lod=1); boite((0, .35, .1), (.24, .14, 1.2), 'tissu', b=.04, lod=1)
    G = [[(x, y, z + .05 * (abs(x) / .74) ** 2) for y, z in arrondi([(.55, -.72), (.6, -.5), (.72, -.46), (.83, -.5), (.875, -.62), (.88, -.82)], .06, 3)] for x in np.linspace(-.755, .755, 15)]; nappe(G, 'tableau', bouts=(False, False), lod=1, lisse=50)
    boite((-.36, .885, -.55), (.42, .075, .16), 'tableau', b=.03, seg=3, lod=1); boite((-.36, .842, -.475), (.38, .1, .02), 'noir', b=.008, rx=-.25, lod=1); cadran((-.455, .846, -.458), .046, 0, -.25); cadran((-.265, .846, -.458), .046, .5, -.25); disque(.022, .004, 'chrome', 'z', 14, c=(-.36, .855, -.462), lod=0)
    boite((.0, .675, -.458), (.25, .15, .02), 'noir', b=.006, lod=0); autoradio((0, .71, -.448)); tirettes((0, .640, -.448), 0, 3, .06); vide_poche((.42, .695, -.449), .34, .125)
    for x, z in ((-.105, -.466), (.105, -.466), (-.655, -.442), (.655, -.442)): aerateur((x, .800, z), .13 if abs(x) > .5 else .19, .046, rx=-.22, ry=-.08 * (x > .5) + .08 * (x < -.5))
    temoins((-.36, .878, -.461), -.25, ['cligno', 'stop', 'recul', 'cligno'], .015, .0042); bascules((-.60, .700, -.440), 0, 3, .032); tablette((0, .884, -.735), 1.20, n=10)
    zc = lambda x, z: z + .05 * (abs(x) / .74) ** 2
    couture([(x, .752, zc(x, -.4585)) for x in np.linspace(-.73, .73, 13)], .0035, 'chrome', 6); couture([(x, .8785, zc(x, -.652)) for x in np.linspace(-.73, .73, 13)]); comodos((-.36, .86, -.42, .185, .42))
    for x in (-.36, .36): pare_soleil((x, 1.352, -.115), .40, .13, s=1 if x < 0 else -1)
    boite((0, 1.335, -.165), (.030, .05, .020), 'noir', b=.006, lod=0); boite((0, 1.392, .28), (.10, .016, .05), 'recul', b=.006, seg=1, lod=0)
    frein_main((.0, .455, .14), .24); [ceinture((s * .672, 1.20, .30), (s * .690, .85, .37), (s * .700, .40, .52), s) for s in (1, -1)]
    for x in (-.36, .36): boite((x, .319, -.42), (.50, .010, .62), 'gomme', b=.003, seg=1, lod=0); [boite((x, .326, -.68 + j * .065), (.44, .005, .014), 'gomme', b=0, lod=0) for j in range(9)]
    volant((-.36, .86, -.42, .185, .42)); levier((0, .418, -.18), (0, .640, -.21))
    for x in (-.36, .36): siege((x, .40, .28), .5, .56, prof=.5, lod=1); appuie((x, 1.02, .68), .26, lod=1)
    siege((0, .40, 1.02), 1.36, .5, prof=.44, lod=1)
    pedales((-.47, -.36, -.25), .40, -.68)
    boite((0, 1.3, -.17), (.2, .055, .02), 'noir', b=.01, lod=0); boite((0, 1.3, -.158), (.185, .043, .002), 'miroir', b=0, lod=0)
    for s in (1, -1): boite((s * .752, .66, -.05), (.03, .3, .95), 'cuir', b=.012, lod=1); boite((s * .715, .68, -.02), (.055, .038, .3), 'noir', b=.014, seg=3, lod=0); manivelle((s * .737, .585, .12), s); ouvre_porte((s * .737, .755, -.22), s); disque(.006, .030, 'chrome', 'y', 8, b=.002, c=(s * .772, .884, .20), lod=0); boite((s * .728, .555, -.30), (.022, .10, .28), 'cuir', b=.010, lod=0)
    boite((0, .24, -.2), (1.1, .1, 3.6), 'dessous', b=.03, lod=1); tube([(-.8, .325, ZB), (.8, .325, ZB)], .05, 'dessous', m=8, lod=1)
    for i, (x, z) in enumerate(((-.76, ZA), (.76, ZA), (-.76, ZB), (.76, ZB))): roue((x, R, z), R, .185, 'tole', 1 + i, 1 if x > 0 else -1)
    return dict(type='berline')

def tout_terrain():
    vide(); R = .4; ZA, ZB = -1.3, 1.25
    cap = lambda z: pch(z, [-1.98, -1.8, -.75, 2.05], [1.06, 1.085, 1.13, 1.14]); larg = lambda z: pch(z, [-1.98, -.8, -.6, 2.05], [.70, .755, .80, .80]); bas = lambda z: pch(z, [-1.98, 2.05], [.5, .5])
    def sec(z): w, y, b = larg(z), cap(z), bas(z); return arrondi([(0, b), (w - .02, b), (w, b + .04), (w, .86), (w - .004, y - .05), (w - .05, y), (w * .4, y + .012), (0, y + .016)], [.02, .02, .02, .01, .05, .1], 3)
    c = coque(list(np.linspace(-1.98, 2.03, 40)), sec, 'peinture', bout=(.03, .035), n=30, crane=.0, lisse=32, nom='caisse')
    for z in (ZA, ZB):
        for s in (1, -1): creuse(c, boite((s * .75, .46, z), (.5, .92, .98), 'dessous', b=.13, seg=4))
    # ailes : arches trapézoïdales rapportées
    for z, w0 in ((ZA, larg(ZA)), (ZB, .80)):
        prof = arrondi([(.5, z - .56), (.90, z - .43), (.955, z - .24), (.955, z + .24), (.90, z + .43), (.5, z + .56)], .1, 4); G = [[(x0, y, zz) for y, zz in prof] for x0 in (w0 - .06, w0 + .10, w0 + .135)]; G.append([(w0 + .135, y - .045, z + (zz - z) * .985) for y, zz in prof]); nappe(G, 'noir', sym=True, lod=2, lisse=45, nom='aile')
    creuse(c, boite((0, 1.12, .66), (1.48, 1.0, 2.56), 'tissu', b=.04)); creuse(c, boite((0, .84, -2.0), (1.24, .3, .08), 'noir', b=.02))
    habitacle(1, lambda h: pch(h, [1.1, 1.5, 1.86], [.80, .775, .735]), lambda h: pch(h, [1.1, 1.86], [-.70, -.50]), lambda h: pch(h, [1.1, 1.86], [2.03, 1.98]), .07, 1.13, 1.87, [(.03, .40), (.435, .955)], haut_vitre=.13, bas_vitre=.03, bombe=.012)
    boite((0, 1.885, .72), (1.2, .02, 2.1), 'peinture2', b=.008, lod=1); [boite((x, 1.905, .72), (.04, .022, 2.1), 'peinture2', b=.006, lod=0, sym=x > 0) for x in (.0, .24, .48)]
    # face avant
    for i in range(7): boite((-.24 + i * .08, .85, -1.985), (.03, .26, .02), 'noir', b=.006, lod=1)
    boite((0, .85, -1.972), (.62, .28, .01), 'noir', b=0, lod=2); phare_rond((.46, .86, -1.985), .095); disque(.036, .03, 'cligno', 'z', 16, b=.008, c=(.64, .95, -1.985), sym=True, lod=1); disque(.036, .03, 'phare', 'z', 16, b=.008, c=(.64, .80, -1.985), sym=True, lod=1)
    boite((0, .56, -2.1), (1.72, .15, .1), 'noir', b=.02, lod=2); tube([(-.42, .6, -2.14), (-.42, 1.02, -2.16), (.42, 1.02, -2.16), (.42, .6, -2.14)], .024, 'noir', m=8, lis=0, lod=1); boite((.62, .66, -2.1), (.05, .06, .13), 'rouille', b=.01, sym=True, lod=0); boite((0, .56, -2.156), (.5, .11, .008), 'plaque', b=.002, seg=1, lod=1)
    tube([(-.12, .5, -2.12), (.12, .5, -2.12)], .035, 'alu', m=10, lod=0)
    # capot : charnières, roue de secours, bidon ; arrière
    for z in (-1.7, -1.0): boite((.71, 1.1, z), (.03, .02, .09), 'noir', b=.006, sym=True, lod=0)
    n0 = len(PIECES); roue((0, 1.02, 2.2), .385, .2, 'camion', CORPS, 1, crampons=0, n=32)
    for o in PIECES[n0:]: o.data.transform(Matrix.Translation((0, 1.02, 2.2)) @ Matrix.Rotation(-math.pi / 2, 4, 'Y') @ Matrix.Translation((0, -1.02, -2.2)))
    boite((.70, .86, 2.05), (.1, .22, .04), 'stop', b=.012, sym=True, lod=2); boite((.70, .72, 2.052), (.09, .05, .04), 'cligno', b=.01, sym=True, lod=1); boite((0, .54, 2.12), (1.62, .12, .1), 'noir', b=.02, lod=2); boite((-.5, .68, 2.06), (.36, .1, .01), 'plaque', b=.002, seg=1, lod=1)
    boite((.98, .56, .0), (.2, .03, 1.5), 'noir', b=.012, sym=True, lod=1); boite((.83, .56, .0), (.1, .05, 1.0), 'dessous', b=0, sym=True, lod=0)
    for z in (.30, ): boite((.812, .98, z), (.03, .035, .14), 'noir', b=.01, sym=True, lod=1)
    for z in (-.55, ): [boite((.812, y, z), (.03, .05, .09), 'noir', b=.008, sym=True, lod=0) for y in (.72, 1.02)]
    for s in (1, -1): tube([(s * .80, 1.18, -.62), (s * .92, 1.24, -.66), (s * .92, 1.4, -.66)], .011, 'noir', m=6, lod=1); boite((s * .95, 1.4, -.655), (.15, .21, .035), 'noir', b=.02, seg=3, lod=2, ry=s * .1); boite((s * .95, 1.4, -.635), (.13, .185, .004), 'miroir', b=0, lod=1, ry=s * .1)
    tube([(.84, .8, -.72), (.845, 1.2, -.74), (.79, 1.9, -.48)], .034, 'noir', m=10, lod=1); disque(.07, .1, 'noir', 'y', 16, b=.02, c=(.79, 1.94, -.47), lod=1) # prise d'air haute
    for x in (-.52, .12): balai([(x, 1.165, -.745), (x + .06, 1.215, -.715), (x + .22, 1.262, -.690)], (.19, .012, .0))
    for s in (1, -1): [disque(.007, .008, 'alu', 'x', 7, b=.002, c=(s * .803, y, z), lod=0) for y in (.60, .90) for z in np.linspace(.62, 1.92, 8)]; boite((s * .82, .30, 1.78), (.24, .26, .012), 'gomme', b=.003, seg=1, lod=0)
    # galerie
    for s in (1, -1): tube([(s * .62, 1.98, -.3), (s * .62, 1.98, 1.8)], .014, 'noir', m=6, lod=1); [tube([(s * .62, 1.98, z), (s * .72, 1.85, z)], .012, 'noir', m=5, lod=0) for z in (-.2, .7, 1.7)]
    for z in np.linspace(-.3, 1.8, 8): tube([(-.62, 1.98, z), (.62, 1.98, z)], .011, 'noir', m=5, lod=1)
    boite((.3, 2.06, 1.3), (.5, .16, .7), 'bache', b=.05, seg=3, lod=1); boite((-.33, 2.05, 1.45), (.16, .3, .36), 'bache', b=.03, lod=1, rz=0)
    # habitacle
    boite((0, .62, .5), (1.5, .03, 2.4), 'tissu', b=0, lod=1); boite((0, .74, -.1), (.34, .24, .9), 'tissu', b=.04, lod=1); boite((0, 1.12, -.6), (1.5, .16, .2), 'tableau', b=.035, seg=3, lod=1); boite((0, .96, -.52), (1.44, .12, .06), 'noir', b=.012, lod=1); boite((-.4, 1.2, -.55), (.4, .09, .12), 'tableau', b=.02, lod=1)
    cadran((-.49, 1.195, -.486), .043, 0, -.15); cadran((-.31, 1.195, -.486), .043, .5, -.15); tube([(.24, 1.175, -.50), (.24, 1.185, -.462), (.60, 1.185, -.462), (.60, 1.175, -.50)], .012, 'noir', m=9, lod=0)
    bascules((-.02, 1.120, -.497), 0, 6, .034, rouge=5); autoradio((0, .962, -.487)); vide_poche((.43, 1.105, -.498), .36, .085); temoins((-.40, 1.224, -.487), -.15, ['cligno', 'recul', 'stop', 'cligno'], .015, .0042); tirettes((-.62, 1.075, -.497), 0, 2, .05); tirettes((.30, .962, -.487), 0, 2, .06)
    for x in (-.665, .685): aerateur((x, 1.145, -.499), .10, .06)
    tablette((0, 1.2025, -.655), 1.2, n=8); comodos((-.4, 1.23, -.42, .2, .5)); poste_radio((.16, 1.235, -.60)); couture([(-.74, 1.044, -.498), (.74, 1.044, -.498)], .0025, 'alu'); [vis(x, 0, r=.005) or bouge(PIECES[-1], 0, 1.055, -.500) and bouge(PIECES[-2], 0, 1.055, -.500) for x in (-.72, -.24, .22, .72)]
    for x in (-.4, .4): pare_soleil((x, 1.775, -.435), .44, .13, s=1 if x < 0 else -1); boite((x, .641, -.40), (.46, .012, .55), 'gomme', b=.003, seg=1, lod=0); [boite((x, .649, -.62 + j * .06), (.40, .006, .014), 'gomme', b=0, lod=0) for j in range(8)]
    boite((0, 1.745, -.465), (.030, .08, .020), 'noir', b=.006, lod=0); tour([(0, 0), (.030, .0), (.032, .010), (.026, .034), (.012, .046), (0, .048)], 'noir', 18, 'y', (-.13, 1.202, -.56), lod=0); [ceinture((s * .712, 1.55, .34), (s * .725, 1.2, .42), (s * .720, .78, .54), s) for s in (1, -1)]
    volant((-.4, 1.23, -.42, .2, .5)); levier((0, .858, -.2), (-.02, 1.10, -.24), .05, .0085, .027); levier((.105, .858, -.03), (.105, .985, -.05), .028, .0065, .019); frein_main((-.12, .885, .14), .22, .2)
    for x in (-.4, .4): siege((x, .78, .26), .48, .5, prof=.46, lod=1); appuie((x, 1.36, .62), .24, lod=1)
    for s in (1, -1): boite((s * .52, .82, 1.4), (.36, .1, 1.05), 'cuir', b=.03, lod=1); boite((s * .745, .95, -.1), (.02, .3, .85), 'tissu', b=.008, lod=1); boite((s * .712, .98, -.02), (.05, .038, .24), 'noir', b=.014, seg=3, lod=0); manivelle((s * .735, .875, .12), s, .5); ouvre_porte((s * .735, 1.045, -.30), s); [vis(0, 0) or [bouge(q, 0, 0, 0, ry=-s * math.pi / 2) and bouge(q, s * .735, y, z) for q in PIECES[-2:]] for y in (.82, 1.08) for z in (-.48, .28)]
    pedales((-.51, -.40, -.29), .72, -.6)
    boite((0, 1.68, -.46), (.2, .055, .02), 'noir', b=.01, lod=0); boite((0, 1.68, -.448), (.185, .043, .002), 'miroir', b=0, lod=0)
    for s in (1, -1): boite((s * .38, .46, 0), (.09, .12, 3.9), 'dessous', b=.01, lod=1)
    for z in (ZA, ZB): tube([(-.7, R, z), (.7, R, z)], .055, 'dessous', m=8, lod=1); o = disque(.14, .16, 'dessous', 'z', 14, b=.05, c=(.12, R, z), lod=1); [tube([(s * .5, .82, z), (s * .55, .42, z + .06)], .03, 'peinture2', m=8, lod=0) for s in (1, -1)]
    for i, (x, z) in enumerate(((-.79, ZA), (.79, ZA), (-.79, ZB), (.79, ZB))): roue((x, R, z), R, .235, 'etoile', 1 + i, 1 if x > 0 else -1, crampons=22, rj=.215)
    return dict(type='4x4')

if __name__ == '__main__':
    q = sys.argv[1] if len(sys.argv) > 1 else 'berline'; mode = sys.argv[2:] ; m = globals()[{'4x4': 'tout_terrain'}.get(q, q)]()
    if 'voir' in mode: apercu(q, {'avant': ((-3.6, 1.7, -4.6), (0, .6, 0), 42), 'arriere': ((3.9, 2.2, 4.4), (0, .6, 0), 42), 'dedans': (((-.36, 1.17, .16), (-.36, 1.05, -2), 18) if q == 'berline' else ((-.4, 1.56, .12), (-.4, 1.42, -2), 18))})
    if 'cote' in mode: apercu(q, {'cote': ((-7, .9, 0), (0, .7, 0), 52)})
    if 'exporte' in mode: exporter(q, m)
