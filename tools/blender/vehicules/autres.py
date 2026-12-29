# Moto, camion bâché, motoneige.
from commun import *
from postes import *
from auto import siege, appuie, volant, cadran, habitacle

def ovale(P, S, n=18, mat='peinture', bouts=(True, True), p=2.4, **k):
    """Volume fuselé : sections superelliptiques (demi-largeur, demi-hauteur) le long de P."""
    G = []
    for (x, y, z), (w, h) in zip(P, S):
        G.append([(x + w * abs(math.cos(a)) ** (2 / p) * (1 if math.cos(a) >= 0 else -1), y + h * abs(math.sin(a)) ** (2 / p) * (1 if math.sin(a) >= 0 else -1), z) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)])
    return nappe(G, mat, ferme_u=True, bouts=bouts, **k)

def moto():
    vide(); R = .32; ZA, ZB = -.74, .70; F = dict(part=FOURCHE)
    roue((0, R, ZA), R, .1, 'baton', AVG, 1, jante='alu', crampons=26, n=44, rj=.232); roue((0, R, ZB), R, .135, 'baton', AVD, 1, jante='alu', crampons=24, n=44, rj=.215)
    # cadre
    T = (0, .86, -.40); 
    for s in (1, -1):
        tube([T, (s * .05, .60, -.33), (s * .09, .36, -.22), (s * .10, .30, .02), (s * .10, .34, .22), (s * .11, .52, .27), (s * .105, .74, .30), (s * .10, .80, .55), (s * .07, .84, .86)], .0145, 'noir', m=8, lis=5, lod=1)
        tube([T, (s * .06, .80, -.18), (s * .09, .74, .12), (s * .105, .72, .30)], .015, 'noir', m=8, lis=4, lod=1); tube([(s * .11, .46, .26), (s * .105, .76, .56)], .011, 'noir', m=6, lod=1)
        tube([(s * .10, .40, .24), (s * .092, .34, .5), (s * .088, .32, ZB)], [.022, .018, .02], 'alu', m=10, lod=1) # bras oscillant
        tube([(s * .125, .37, .60), (s * .12, .76, .42)], .013, 'chrome', m=8, lod=1); tube([(s * .125, .37, .60), (s * .12, .70, .45)], .027, 'noir', m=10, lod=0)
        for q in range(9): t = q / 9; o = tore(.0255, .0045, 'jante', 'y', 14, 5, lod=0); bouge(o, s * (.1245 - .0045 * t), .40 + .31 * t, .587 - .138 * t, rx=-.43)
        boite((s * .19, .34, .20), (.12, .02, .035), 'noir', b=.008, lod=1); boite((s * .17, .42, .56), (.09, .018, .03), 'noir', b=.006, lod=0)
    # moteur : carter, cylindre à ailettes, culasse
    boite((0, .37, .0), (.24, .2, .36), 'alu', b=.035, seg=3, lod=1); disque(.095, .06, 'alu', 'x', 24, b=.02, c=(.135, .37, .06), lod=1); disque(.075, .05, 'alu', 'x', 24, b=.02, c=(-.135, .37, .05), lod=1); disque(.05, .012, 'noir', 'x', 20, b=.004, c=(.17, .37, .06), lod=0)
    for i in range(9): o = boite((0, .50 + i * .0205, -.095 - i * .004), (.19 - .004 * abs(i - 4), .008, .2), 'alu', b=.003, seg=1, lod=1 if i % 2 == 0 else 0)
    boite((0, .56, -.105), (.14, .19, .15), 'noir', b=.02, lod=1); boite((0, .705, -.115), (.16, .055, .17), 'alu', b=.02, lod=1); boite((0, .56, .07), (.09, .08, .1), 'noir', b=.02, lod=1)
    # échappement haut : coude, silencieux
    tube([(.05, .62, -.19), (.08, .58, -.29), (.13, .47, -.31), (.16, .41, -.20), (.165, .42, .05), (.17, .50, .26), (.17, .56, .40)], .02, 'chrome', m=10, lis=6, lod=1); tube([(.175, .55, .38), (.18, .585, .50), (.185, .64, .86), (.185, .645, .89)], [.024, .042, .042, .028], 'noir', m=14, lod=1); tube([(.185, .645, .885), (.185, .65, .93)], .017, 'alu', m=8, lod=0)
    boite((.222, .60, .60), (.006, .055, .26), 'alu', b=.003, lod=0, rx=-.13)
    # chaîne
    tube([(-.10, .40, .16), (-.10, .385, ZB), ], .008, 'chaine', m=4, lod=1); tube([(-.10, .30, .16), (-.10, .27, ZB)], .008, 'chaine', m=4, lod=1); disque(.055, .012, 'chaine', 'x', 14, c=(-.1, .35, .15), lod=0); disque(.075, .01, 'chaine', 'x', 22, c=(-.1, R, ZB), lod=1); boite((-.112, .425, .44), (.02, .02, .36), 'noir', b=.006, rx=.02, lod=0)
    # réservoir, selle, garde-boue, plaques latérales
    ovale(*reservoir(), n=22, mat='peinture', p=2.7, lisse=60, lod=2)
    disque(.03, .02, 'chrome', 'y', 16, b=.006, c=(0, 1.035, -.21), lod=1)
    G = [[(x * w, y + h * (1 - abs(x) ** 3 * .55), z) for x in np.linspace(-1, 1, 11)] + [(w * .9, y - .05, z), (-w * .9, y - .05, z)] for z, y, w, h in ((.10, .845, .085, .025), (.16, .845, .10, .045), (.28, .835, .125, .055), (.45, .84, .135, .06), (.62, .855, .13, .065), (.80, .875, .115, .06), (.90, .89, .09, .045), (.93, .895, .05, .02))]; nappe(G, 'cuir', ferme_u=True, bouts=(True, True), lisse=50, lod=2)
    for z in np.linspace(.3, .85, 9): tube([(x * .128, .845 + (z - .3) * .055 + .058 * (1 - abs(x) ** 3 * .55), z) for x in np.linspace(-.95, .95, 9)], .004, 'cuir', m=4, lod=0)
    def boue(c, r, a0, a1, w, part, mat='peinture'): nappe([[(x * w, c[1] + (r + .012 * (1 - x * x)) * math.cos(a), c[2] + (r + .012 * (1 - x * x)) * math.sin(a)) for x in np.linspace(-1, 1, 7)] for a in np.linspace(a0, a1, 16)], mat, part=part, lod=2, lisse=60)
    boue((0, R, ZB), .40, -.75, 1.12, .085, CORPS); boue((0, R, ZA), .385, -1.05, .75, .062, FOURCHE)
    for s in (1, -1): boite((s * .115, .665, .36), (.018, .15, .2), 'peinture2', b=.03, seg=3, lod=1, rx=.15); 
    boite((0, .80, .97), (.1, .055, .035), 'stop', b=.012, lod=2); boite((0, .70, 1.03), (.17, .13, .006), 'plaque', b=.002, rx=.25, lod=1); [disque(.022, .035, 'cligno', 'z', 12, b=.008, c=(s * .13, .79, .93), lod=1) for s in (1, -1)]; tube([(-.13, .79, .93), (.13, .79, .93)], .006, 'noir', m=5, lod=0)
    # fourche, guidon, phare : tout tourne avec la roue avant
    for s in (1, -1):
        tube([(s * .082, R, ZA - .012), (s * .082, .62, -.575)], .024, 'alu', m=12, lod=2, **F); tube([(s * .082, .60, -.585), (s * .082, .96, -.415)], .0185, 'chrome', m=12, lod=1, **F); [bouge(tore(.026, .006, 'noir', 'y', 14, 5, lod=0, **F), s * .082, .64 + q * .017, -.566 + q * .008, rx=.44) for q in range(8)]
        tube([(s * .0, 1.02, -.40), (s * .10, 1.02, -.395), (s * .17, 1.075, -.375), (s * .30, 1.065, -.33), (s * .37, 1.055, -.30)], .0115, 'noir', m=8, lis=5, lod=1, **F); tube([(s * .25, 1.069, -.352), (s * .375, 1.054, -.298)], .0165, 'gomme', m=10, lod=1, **F)
        tube([(s * .235, 1.06, -.375), (s * .27, 1.045, -.42), (s * .38, 1.04, -.37)], .0055, 'alu', m=6, lis=3, lod=0, **F); tube([(s * .2, 1.075, -.37), (s * .25, 1.2, -.36), (s * .28, 1.24, -.355)], .006, 'noir', m=5, lis=3, lod=0, **F); disque(.055, .014, 'noir', 'z', 20, b=.006, c=(s * .30, 1.26, -.35), lod=1, **F); disque(.05, .003, 'miroir', 'z', 20, c=(s * .30, 1.26, -.341), lod=1, **F)
        disque(.02, .03, 'cligno', 'z', 12, b=.007, c=(s * .15, .91, -.50), lod=1, **F)
    for y, z in ((.93, -.42), (.78, -.49)): boite((0, y, z), (.21, .03, .07), 'noir', b=.01, lod=1, **F)
    tour([(0, .11), (.05, .10), (.085, .05), (.092, .0), (.088, -.02), (.08, -.026)], 'noir', 28, 'z', (0, .885, -.555), lod=2, lisse=50, **F); tour([(.08, -.02), (.055, -.034), (0, -.042)], 'phare', 24, 'z', (0, .885, -.555), lod=2, lisse=60, **F)['net'] = 1; bouge(tore(.084, .007, 'chrome', 'z', 28, 6, lod=1, **F), 0, .885, -.578)
    for s, u in ((-1, 0), (1, .5)): disque(.044, .05, 'noir', 'y', 20, b=.012, c=(s * .052, 1.045, -.455), lod=1, rx=.75, **F); o = cadran((s * .052, 1.066, -.437), .038, u, -.82); 
    for o in PIECES[-6:]:
        if any(p.material_index in (MAT['cadran'],) for p in o.data.polygons) or 'part' in o and o['part'] == CORPS: o['part'] = FOURCHE
    tube([(.06, .98, -.42), (.10, .84, -.5), (.09, .6, -.62)], .005, 'noir', m=5, lis=4, lod=0, **F)
    def poste(): # té supérieur, brides, témoins, clé, commodos, maître-cylindre, câbles
        for s in (1, -1):
            tour([(0, .012), (.013, .011), (.015, .006), (.015, -.004)], 'alu', 6, 'y', (s * .082, .968, -.412), lod=0, lisse=30); boite((s * .045, 1.030, -.398), (.026, .030, .036), 'alu', b=.005, seg=1, lod=0); [disque(.0042, .006, 'noir', 'y', 6, c=(s * .045, 1.047, -.398 + d), lod=0) for d in (-.011, .011)]
            boite((s * .222, 1.076, -.362), (.030, .034, .040), 'noir', b=.007, lod=0, ry=-s * .3); boite((s * .216, 1.094, -.350), (.012, .006, .012), 'stop' if s > 0 else 'recul', b=.002, seg=1, lod=0); boite((s * .216, 1.076, -.339), (.014, .010, .006), 'peinture2', b=.002, seg=1, lod=0)
            for j in range(9): t = j / 8; tore(.0168, .0013, 'gomme', 'x', 12, 4, c=(s * (.262 + .100 * t), 1.0672 - .0118 * t, -.3466 + .0428 * t), lod=0)
            disque(.019, .012, 'alu', 'x', 14, b=.004, c=(s * .380, 1.0535, -.296), lod=0)
        boite((.185, 1.104, -.372), (.052, .030, .040), 'noir', b=.006, lod=0); boite((.185, 1.121, -.372), (.054, .006, .042), 'alu', b=.002, seg=1, lod=0); [disque(.003, .003, 'noir', 'y', 6, c=(.185 + d, 1.1245, -.372), lod=0) for d in (-.019, .019)]
        for a, b, c_ in (((.27, 1.045, -.42), (.17, 1.02, -.52), (.05, .93, -.50)), ((-.27, 1.045, -.42), (-.16, 1.03, -.53), (-.04, .92, -.49)), ((.21, 1.10, -.39), (.13, 1.07, -.52), (.075, .90, -.52)), ((.225, 1.06, -.375), (.12, 1.00, -.50), (.03, .90, -.48))): tube([a, b, c_], .0032, 'noir', m=6, lis=7, lod=0)
        temoins((0, 1.0395, -.430), -.82, ['cligno', 'recul', 'stop'], .016, .0045); disque(.012, .010, 'chrome', 'y', 16, b=.003, c=(0, 1.012, -.396), rx=.44, lod=0); boite((0, 1.032, -.388), (.020, .030, .003), 'alu', b=.001, seg=1, lod=0, rx=.44)
        [tore(.0425, .0026, 'chrome', 'y', 24, 5, c=(s * .052, 1.045, -.455), rx=.75, lod=0) for s in (1, -1)]
    avec(FOURCHE, lambda: net(poste)); disque(.004, .024, 'noir', 'y', 8, c=(0, 1.036, -.21), lod=0)
    for s in (1, -1): [disque(.0055, .006, 'alu', 'x', 6, b=.0015, c=(s * .167, .37 + .078 * math.cos(a), .06 + .078 * math.sin(a)), lod=0) for a in np.linspace(0, 2 * math.pi, 7)[:-1]]
    return dict(type='moto')
def reservoir():
    T = np.array([(-.385, .885, .045, .05), (-.36, .892, .085, .078), (-.28, .905, .13, .108), (-.16, .915, .148, .116), (-.02, .905, .14, .104), (.08, .878, .112, .075), (.14, .858, .085, .05), (.165, .85, .06, .03)]); Z = np.linspace(T[0, 0], T[-1, 0], 22); P = [(0, float(pch(z, T[:, 0], T[:, 1])), z) for z in Z]; return P, [(float(pch(z, T[:, 0], T[:, 2])), float(pch(z, T[:, 0], T[:, 3]))) for z in Z]

def camion():
    vide(); R = .5; ZA, ZB = -2.15, 1.85
    # cabine avancée : coque haute, pare-brise presque droit
    larg = lambda z: pch(z, [-3.42, -3.2, -1.75], [1.06, 1.13, 1.14]); y1 = 1.62
    def sec(z): w = larg(z); return arrondi([(0, .72), (w - .04, .72), (w, .78), (w + .006, 1.2), (w - .02, y1 - .02), (w - .06, y1), (0, y1 + .005)], [.03, .04, .1, .02, .02], 3)
    c = coque(list(np.linspace(-3.42, -1.72, 22)), sec, 'peinture', bout=(.13, .04), n=30, crane=.05, lisse=34, nom='cabine')
    for s in (1, -1): creuse(c, disque(R + .1, .7, 'dessous', 'x', 36, c=(s * 1.05, R + .06, ZA), lisse=60)); P = [(s * (larg(-2.2) + .012), R + .06 + (R + .115) * math.sin(a), ZA + (R + .115) * math.cos(a)) for a in np.linspace(.02, math.pi - .02, 24)]; tube(P, .03, 'noir', m=6, lod=1)
    creuse(c, boite((0, 1.62, -2.52), (2.1, 1.2, 1.42), 'tissu', b=.05)); creuse(c, boite((0, 1.12, -3.5), (1.5, .34, .14), 'noir', b=.02))
    habitacle(1, lambda h: pch(h, [1.58, 2.2, 2.75], [1.13, 1.10, 1.03]), lambda h: pch(h, [1.58, 2.75], [-3.36, -3.12]), lambda h: pch(h, [1.58, 2.75], [-1.76, -1.79]), .12, 1.6, 2.72, [(.02, .22), (.25, .74)], haut_vitre=.2, bas_vitre=.05, bombe=.05)
    boite((0, 2.60, -3.24), (1.9, .05, .2), 'noir', b=.015, rx=.25, lod=1); [boite((x, 2.77, -2.9), (.09, .05, .06), 'cligno', b=.015, lod=1) for x in (-.7, 0, .7)]
    for i in range(6): boite((0, 1.0 + i * .048, -3.44), (1.44, .02, .03), 'peinture2', b=.006, lod=1)
    boite((0, 1.4, -3.462), (.34, .05, .012), 'chrome', b=.006, lod=0)
    for s in (1, -1): boite((s * .84, .92, -3.44), (.3, .2, .06), 'noir', b=.03, lod=1); disque(.088, .03, 'phare', 'z', 24, b=.01, c=(s * .82, .92, -3.47), lod=2)['net'] = 1; boite((s * 1.0, 1.12, -3.36), (.12, .1, .06), 'cligno', b=.02, ry=-s * .3, lod=1)
    boite((0, .62, -3.42), (2.24, .26, .16), 'noir', b=.035, seg=3, lod=2); boite((0, .63, -3.505), (.5, .11, .008), 'plaque', b=.002, seg=1, lod=1); [boite((s * .8, .62, -3.505), (.14, .07, .012), 'phare', b=.006, lod=0) for s in (1, -1)]
    for s in (1, -1): # marchepieds, poignées, grands rétroviseurs
        boite((s * 1.0, .5, -2.95), (.24, .04, .34), 'alu', b=.01, lod=1); tube([(s * 1.16, 1.3, -1.86), (s * 1.19, 1.35, -1.86), (s * 1.19, 1.95, -1.86), (s * 1.16, 2.0, -1.86)], .013, 'noir', m=6, lod=1); boite((s * 1.15, 1.42, -1.96), (.025, .04, .15), 'noir', b=.01, lod=1)
        tube([(s * 1.1, 2.45, -3.12), (s * 1.34, 2.4, -3.2), (s * 1.34, 1.75, -3.2), (s * 1.12, 1.72, -3.16)], .014, 'noir', m=6, lod=1); boite((s * 1.35, 2.12, -3.18), (.2, .42, .06), 'noir', b=.03, seg=3, lod=2, ry=s * .1); boite((s * 1.35, 2.12, -3.147), (.17, .38, .004), 'miroir', b=0, lod=1, ry=s * .1)
    for x in (-.80, .05): balai([(x, 1.655, -3.425), (x + .12, 1.720, -3.412), (x + .42, 1.775, -3.395)], (.32, .022, .0))
    # châssis, réservoirs, essieux
    for s in (1, -1): boite((s * .42, .84, .35), (.1, .2, 6.1), 'dessous', b=.015, lod=1); tour([(0, -.45), (.2, -.45), (.235, -.42), (.235, .42), (.2, .45), (0, .45)], 'alu', 24, 'z', (s * .82, .74, -.75), lod=1); [bouge(tore(.24, .01, 'noir', 'z', 24, 5, lod=0), s * .82, .74, -.75 + d) for d in (-.25, .25)]
    boite((.82, .74, .45), (.42, .4, .7), 'noir', b=.03, lod=1); boite((-.82, .74, .4), (.4, .36, .55), 'noir', b=.03, lod=1)
    for z in (ZA, ZB): tube([(-.9, R, z), (.9, R, z)], .075, 'dessous', m=8, lod=1)
    disque(.19, .24, 'dessous', 'z', 16, b=.07, c=(0, R, ZB), lod=1); tube([(0, R, ZB), (0, .72, -1.6)], .045, 'dessous', m=8, lod=0); [boite((s * .55, .62, z), (.09, .07, 1.1), 'dessous', b=.01, lod=0) for s in (1, -1) for z in (ZA, ZB)]
    tube([(1.0, .95, -1.62), (1.02, 1.4, -1.62), (1.02, 2.85, -1.62), (1.05, 2.95, -1.55)], .06, 'noir', m=12, lod=1); tube([(1.02, 1.5, -1.62), (1.02, 2.5, -1.62)], .085, 'alu', m=14, lod=1)
    # plateau : longerons, ridelles à lattes, bâche sur arceaux
    boite((0, 1.0, 1.0), (2.36, .1, 4.86), 'noir', b=.015, lod=2)
    for s in (1, -1):
        for j in range(3): boite((s * 1.165, 1.14 + j * .165, 1.0), (.035, .15, 4.8), 'peinture', b=.008, seg=1, lod=2 if j == 1 else 1)
        boite((s * 1.16, 1.3, 1.0), (.03, .5, 4.78), 'peinture', b=0, lod=2); [boite((s * 1.192, 1.3, z), (.03, .54, .07), 'noir', b=.008, seg=1, lod=1) for z in np.linspace(-1.35, 3.35, 6)]
        [boite((s * 1.19, 1.08, z), (.02, .05, .1), 'cligno', b=.008, lod=0) for z in (-.9, 1.0, 2.9)]; boite((s * 1.1, .95, ZB), (.1, .035, 1.35), 'noir', b=.01, lod=1); nappe([[(s * x, R + .02 + (R + .1) * math.cos(a), ZB + (R + .1) * math.sin(a)) for x in (.72, 1.17)] for a in np.linspace(-1.2, 1.2, 12)], 'noir', lod=1, lisse=60)
    for z, m in ((3.42, 'peinture'), (-1.42, 'peinture')): boite((0, 1.3, z), (2.36, .52, .04), m, b=.01, lod=2)
    boite((0, 1.3, 3.445), (2.1, .06, .02), 'noir', b=.006, lod=0); [boite((x, 1.3, 3.45), (.05, .5, .02), 'noir', b=.006, lod=0) for x in (-.8, 0, .8)]
    G = [] # toile : creux entre les arceaux, plis, bord battu
    prof = arrondi([(1.2, 1.36), (1.205, 1.9), (1.19, 2.62), (1.02, 2.86), (.5, 2.94), (0, 2.96)], [.3, .12, .2, .3], 4); prof = [tuple(p) for p in prof] + [(-x, y) for x, y in [tuple(p) for p in prof][::-1][1:]]
    for k, z in enumerate(np.linspace(-1.5, 3.5, 61)):
        f = ((z + 1.5) / 5 * 5) % 1; cr = 4 * f * (1 - f); ring = []
        for x, y in prof: n = math.hypot(x / 1.2, (y - 1.9) / 1.0) + 1e-6; q = cr * (.045 if y > 2.5 else .028) + .008 * math.sin(z * 9 + y * 5) + .006 * math.sin(z * 17 - y * 11); q *= max(0, min(1, (y - 1.62) / .4)); ring.append((x * (1.022 if y < 2.6 else 1.01) - q * x / 1.2 * (1 if y < 2.7 else .3), y - (q if y > 2.6 else 0) + (.02 * math.sin(z * 6.3) if y < 1.4 else 0), z))
        G.append(ring)
    nappe(G, 'bache', lisse=70, lod=2, nom='toile'); 
    for z, sg in ((-1.5, -1), (3.5, 1)): V = [p for p in G[0 if sg < 0 else -1]]; m = len(V);  nappe([[(x, 1.36 + (y - 1.36) * t, z + sg * (.05 * math.sin(t * math.pi) * math.cos(x * 9) * .5)) for x, y, _ in V] for t in (0, .25, .5, .75, 1)], 'bache', lisse=70, lod=2)
    for z in np.linspace(-1.5, 3.5, 6): tube([(x * 1.004, y + .004, z) for x, y in prof[::2]], .016, 'bache', m=5, lod=0)
    for s in (1, -1): [tube([(s * 1.215, 1.42, z), (s * 1.212, 1.12, z + .02)], .006, 'cuir', m=4, lod=0) for z in np.linspace(-1.2, 3.3, 10)]
    for s in (1, -1): boite((s * .88, .86, 3.46), (.42, .14, .05), 'noir', b=.012, lod=1); boite((s * .96, .86, 3.482), (.14, .11, .03), 'stop', b=.01, lod=2); boite((s * .82, .86, 3.482), (.11, .11, .03), 'cligno', b=.01, lod=1); boite((s * .72, .86, 3.482), (.07, .11, .03), 'recul', b=.01, lod=1); boite((s * .82, .3, ZB + .72), (.42, .42, .015), 'gomme', b=.004, lod=1)
    boite((0, .6, 3.42), (2.2, .13, .1), 'noir', b=.02, lod=2); boite((0, .82, 3.44), (.5, .11, .01), 'plaque', b=.002, seg=1, lod=1)
    # poste de conduite
    boite((0, 1.08, -2.5), (2.0, .04, 1.4), 'tissu', b=0, lod=1); boite((0, 1.26, -2.55), (.62, .36, 1.2), 'tissu', b=.06, lod=1)
    G = [[(x, y, z + .06 * (abs(x) / 1.05) ** 2) for y, z in arrondi([(1.35, -3.02), (1.5, -2.92), (1.66, -2.88), (1.74, -2.98), (1.76, -3.22)], .06, 3)] for x in np.linspace(-1.06, 1.06, 13)]; nappe(G, 'tableau', lod=1, lisse=50)
    boite((-.62, 1.78, -2.98), (.56, .12, .14), 'tableau', b=.035, seg=3, lod=1); cadran((-.74, 1.785, -2.905), .062, 0, -.45); cadran((-.50, 1.785, -2.905), .062, .5, -.45); boite((.05, 1.6, -2.885), (.5, .13, .02), 'noir', b=.01, rx=-.1, lod=1); bascules((.05, 1.572, -2.873), -.1, 9, .050, rouge=8); autoradio((.05, 1.632, -2.868), -.1, .20, .052); vide_poche((.68, 1.585, -2.858), .46, .12)
    for x in (-.955, .99): aerateur((x, 1.60, -2.830), .12, .075, ry=.1 if x < 0 else -.1)
    temoins((-.62, 1.822, -2.904), -.45, ['cligno', 'stop', 'recul', 'stop', 'cligno'], .018, .005); tirettes((-.30, 1.600, -2.878), 0, 2, .055); comodos((-.62, 1.92, -2.74, .25, .95), 2, 2, .19); tablette((0, 1.7585, -3.13), 1.9, n=12)
    zc = lambda x, z: z + .06 * (abs(x) / 1.05) ** 2; couture([(x, 1.7385, zc(x, -2.985)) for x in np.linspace(-1.03, 1.03, 13)], .002); couture([(x, 1.512, zc(x, -2.912)) for x in np.linspace(-1.03, 1.03, 13)], .004, 'alu', 6)
    tour([(0, 0), (.040, .0), (.043, .006), (.043, .15), (.040, .158), (.030, .172)], 'peinture2', 20, 'y', (.36, 1.752, -3.05), lod=0, lisse=40); tour([(.030, .170), (.033, .173), (.033, .215), (.029, .222), (0, .223)], 'alu', 20, 'y', (.36, 1.752, -3.05), lod=0, lisse=40) # thermos du chauffeur
    for s in (1, -1): pare_soleil((s * .56, 2.485, -2.86), .62, .17, s=-s); ceinture((s * 1.045, 2.25, -1.86), (s * 1.03, 1.9, -1.84), (s * .95, 1.45, -1.86), s)
    poste_radio((.02, 2.468, -2.90), .25); boite((-.62, 1.108, -2.72), (.62, .014, .60), 'gomme', b=.003, seg=1, lod=0); [boite((-.62, 1.118, -2.98 + j * .065), (.54, .006, .016), 'gomme', b=0, lod=0) for j in range(8)]
    L, col = volant((-.62, 1.92, -2.74, .25, .95), 2); levier((-.18, 1.438, -2.55), (-.22, 1.77, -2.6), .06, .010, .032); frein_main((-.27, 1.47, -2.18), .22, .3)
    siege((-.62, 1.52, -2.12), .5, .62, prof=.48, lod=1); siege((.62, 1.52, -2.12), .5, .62, prof=.48, lod=1); appuie((-.62, 2.2, -1.74), .28, lod=0); pedales((-.78, -.62, -.46), 1.24, -2.96, .075, .09, -.7)
    for s in (1, -1): boite((s * 1.075, 1.4, -2.35), (.03, .38, .95), 'cuir', b=.012, lod=1); boite((s * 1.04, 1.48, -2.3), (.055, .042, .34), 'noir', b=.014, seg=3, lod=0); manivelle((s * 1.06, 1.345, -2.12), s, .9, .085); ouvre_porte((s * 1.06, 1.535, -2.62), s, .12); boite((s * 1.05, 1.30, -2.55), (.024, .13, .34), 'cuir', b=.010, lod=0)
    boite((0, 2.55, -2.98), (1.7, .1, .24), 'tableau', b=.03, lod=0)
    for i, (x, z) in enumerate(((-1.0, ZA), (1.0, ZA), (-1.0, ZB), (1.0, ZB))):
        e = 1 if x > 0 else -1; roue((x, R, z), R, .28, 'camion', 1 + i, e, crampons=24, n=36, rj=.29)
        if z > 0: roue((x - e * .31, R, z), R, .28, 'nu', 1 + i, e, crampons=0, n=28, rj=.29)
    return dict(type='camion')

def motoneige():
    vide(); K = dict(part=VOLANT)
    # capot plongeant, nez, prises d'air
    P = [(-1.42, .42, .16, .07), (-1.36, .45, .24, .12), (-1.18, .52, .33, .19), (-.9, .60, .37, .245), (-.62, .68, .36, .28), (-.4, .74, .32, .28), (-.22, .76, .26, .25), (-.12, .765, .2, .2)]; T = np.array(P); Z = np.linspace(-1.42, -.12, 26)
    c = ovale([(0, float(pch(z, T[:, 0], T[:, 1])), z) for z in Z], [(float(pch(z, T[:, 0], T[:, 2])), float(pch(z, T[:, 0], T[:, 3]))) for z in Z], n=30, mat='peinture', p=3.0, lisse=45, lod=2, nom='capot'); creuse(c, boite((0, .60, -1.37), (.52, .125, .30), 'noir', b=.03, seg=3))
    for s in (1, -1):
        boite((s * .33, .60, -.72), (.09, .1, .34), 'noir', b=.03, lod=1, ry=s * .05); [boite((s * .375, .57 + j * .03, -.72), (.014, .012, .3), 'peinture2', b=.004, seg=1, lod=0, ry=s * .05) for j in range(3)]
        boite((s * .125, .595, -1.245), (.2, .088, .06), 'phare', b=.024, seg=3, lod=2); boite((s * .125, .595, -1.228), (.225, .108, .05), 'chrome', b=.028, seg=3, lod=1)
        boite((s * .34, .34, -.35), (.16, .16, 1.3), 'noir', b=.05, seg=3, lod=1); boite((s * .35, .30, .1), (.2, .02, .9), 'alu', b=.006, lod=1); [boite((s * .35, .314, z), (.18, .012, .02), 'noir', b=.003, seg=1, lod=0) for z in np.linspace(-.25, .5, 9)] # marchepieds
        boite((s * .30, .43, -.33), (.05, .2, .1), 'peinture', b=.02, lod=1)
    tube([(-.2, .33, -1.48), (-.12, .36, -1.56), (.12, .36, -1.56), (.2, .33, -1.48)], .017, 'noir', m=8, lis=4, lod=1); tube([(-.24, .38, -1.36), (-.2, .33, -1.48)], .015, 'noir', m=6, lod=1); tube([(.24, .38, -1.36), (.2, .33, -1.48)], .015, 'noir', m=6, lod=1)
    # pare-brise teinté
    G = [[(math.sin(a) * (.27 - .05 * t), .90 + .36 * t, -.60 + .34 * t + .20 * (1 - math.cos(a)) * 1.2) for a in np.linspace(-1.25, 1.25, 15)] for t in np.linspace(0, 1, 6)]; nappe(G, 'verre', lisse=60, lod=2); tube([G[-1][j] for j in range(15)], .006, 'noir', m=5, lod=0)
    # tunnel, selle, feu, porte-bagages
    boite((0, .52, .62), (.46, .24, 1.5), 'alu', b=.03, seg=3, lod=2); boite((0, .40, .62), (.5, .02, 1.5), 'alu', b=.005, lod=1)
    G = [[(x * w, y + h * (1 - abs(x) ** 3 * .5), z) for x in np.linspace(-1, 1, 11)] + [(w * .96, y - .10, z), (-w * .96, y - .10, z)] for z, y, w, h in ((-.16, .73, .13, .02), (-.08, .74, .17, .06), (.12, .74, .185, .075), (.45, .745, .195, .08), (.75, .755, .19, .085), (.98, .775, .18, .09), (1.08, .78, .15, .07), (1.12, .78, .11, .03))]; nappe(G, 'cuir', ferme_u=True, bouts=(True, True), lisse=50, lod=2)
    tube([(-.2, .70, 1.05), (-.2, .74, 1.42), (.2, .74, 1.42), (.2, .70, 1.05)], .013, 'noir', m=7, lod=1); [tube([(-.2, .73, z), (.2, .73, z)], .01, 'noir', m=5, lod=0) for z in (1.15, 1.25, 1.35)]; boite((0, .66, 1.385), (.3, .05, .03), 'stop', b=.012, lod=2); boite((0, .42, 1.42), (.44, .34, .014), 'gomme', b=.004, lod=1, rx=-.18)
    # chenille : boucle à barrettes, galets, glissières
    A, Bz, r = -.02, 1.22, .2; Q = []; 
    for a in np.linspace(math.pi / 2, -math.pi / 2, 10): Q.append((.245 + .19 * math.sin(a), Bz + .19 * math.cos(a)))
    for a in np.linspace(-math.pi / 2, -math.pi * 1.5, 10): Q.append((.255 + .2 * math.sin(a), A + .2 * math.cos(a)))
    S = [np.array(q) for q in Q]; G = []; N = len(S)
    for j in range(N): G.append([(x, S[j][0] + d * (S[j][0] - .25) / .2, S[j][1]) for x, d in ((-.19, 0), (.19, 0), (.19, -.022), (-.19, -.022))])
    G.append(G[0]); nappe(G, 'gomme', ferme_u=True, lod=2, lisse=40); D = [np.linalg.norm(S[(j + 1) % N] - S[j]) for j in range(N)]; tot = sum(D); m = 44
    for i in range(m):
        d = tot * i / m; j = 0
        while d > D[j]: d -= D[j]; j += 1
        p = S[j] + (S[(j + 1) % N] - S[j]) * d / D[j]; t = (S[(j + 1) % N] - S[j]) / D[j]; a = math.atan2(t[1], t[0]); b = boite((0, 0, 0), (.36, .03, .016), 'gomme', b=0, lod=1 if i % 2 == 0 else 0); nx = np.array([-t[1], t[0]]); nx = nx if np.dot(nx, p - np.array([.25, .6 if .0 < p[1] < 1.2 else p[1] + (.6 - p[1]) * .01])) > 0 else -nx; bouge(b, 0, p[0] + nx[0] * .012, p[1] + nx[1] * .012, rx=math.atan2(nx[1], nx[0]))
    for z, rr in ((Bz, .15), (.86, .075), (.55, .075), (.24, .075), (A, .15)): [disque(rr, .03, 'noir', 'x', 20, b=.008, c=(x, .25 if rr > .1 else .15, z), lod=1) for x in (-.11, .11)]; tube([(-.13, .25 if rr > .1 else .15, z), (.13, .25 if rr > .1 else .15, z)], .014, 'alu', m=6, lod=0)
    [boite((s * .13, .11, .58), (.03, .03, 1.25), 'noir', b=.008, lod=1) for s in (1, -1)]; tube([(0, .16, .2), (0, .42, .45)], .02, 'jante', m=8, lod=0); tube([(0, .16, .8), (0, .42, 1.0)], .02, 'jante', m=8, lod=0)
    # skis : chacun tourne avec sa jambe
    for s, p in ((-1, AVG), (1, AVD)):
        x = s * .47; Y = [(.30, -1.62), (.16, -1.54), (.06, -1.42), (.022, -1.25), (.012, -1.0), (.014, -.7), (.03, -.52)]; Y = courbe([(y, z, 0) for y, z in Y], 4); G = [[(x + u * (.075 if i > 3 else .045 + i * .01), y + v, z) for u, v in ((-1, .012), (-.9, .026), (-.35, .012), (.35, .012), (.9, .026), (1, .012), (1, 0), (.2, 0), (.12, -.014), (-.12, -.014), (-.2, 0), (-1, 0))] for i, (y, z, _) in enumerate(Y)]
        nappe(G, 'peinture2', ferme_u=True, bouts=(True, True), part=p, lod=2, lisse=40); tube([(x, .05, -1.32), (x, .12, -1.2), (x, .12, -1.1), (x, .05, -.92)], .012, 'noir', m=6, lis=3, part=p, lod=1); tube([(x, .10, -1.04), (x, .40, -.98)], [.028, .022], 'noir', m=10, part=p, lod=1); tube([(x, .20, -1.02), (s * .36, .50, -.90)], .013, 'chrome', m=8, lod=1); [bouge(tore(.026, .0055, 'peinture', 'y', 12, 5, lod=0), x - s * .11 * q / 7, .27 + .22 * q / 7, -.99 + .08 * q / 7, rz=s * .35) for q in range(8)]
        tube([(x, .16, -1.03), (s * .22, .30, -.72)], .014, 'noir', m=7, lod=1); tube([(x, .38, -.98), (s * .24, .42, -.75)], .013, 'noir', m=7, lod=1)
    # guidon et compteurs
    tube([(0, .80, -.42), (0, 1.02, -.27)], .02, 'noir', m=8, lod=1, **K)
    for s in (1, -1):
        tube([(0, 1.03, -.26), (s * .09, 1.035, -.262), (s * .15, 1.08, -.245), (s * .27, 1.085, -.20), (s * .345, 1.075, -.16)], .0115, 'noir', m=8, lis=4, lod=1, **K); tube([(s * .23, 1.086, -.222), (s * .35, 1.074, -.157)], .017, 'gomme', m=10, lod=1, **K); tube([(s * .2, 1.07, -.25), (s * .24, 1.06, -.29), (s * .34, 1.055, -.235)], .0055, 'alu', m=6, lis=3, lod=0, **K)
    boite((0, 1.035, -.262), (.15, .05, .05), 'noir', b=.018, lod=1, **K); boite((0, .955, -.50), (.36, .06, .14), 'noir', b=.025, seg=3, rx=.5, lod=1); cadran((-.075, .985, -.462), .045, 0, -.75); cadran((.075, .985, -.462), .045, .5, -.75)
    def poste():
        for s in (1, -1):
            boite((s * .205, 1.086, -.232), (.034, .036, .044), 'noir', b=.008, lod=0, ry=-s * .35); boite((s * .200, 1.106, -.222), (.014, .007, .014), 'stop' if s > 0 else 'recul', b=.002, seg=1, lod=0); disque(.0195, .012, 'noir', 'x', 14, b=.004, c=(s * .354, 1.0735, -.155), lod=0)
            for j in range(9): t = j / 8; tore(.0174, .0013, 'gomme', 'x', 12, 4, c=(s * (.240 + .100 * t), 1.0850 - .0100 * t, -.2165 + .0542 * t), lod=0)
            tube([(s * .24, 1.06, -.29), (s * .15, 1.03, -.36), (s * .05, .95, -.42)], .0034, 'noir', m=6, lis=6, lod=0)
        boite((0, 1.062, -.262), (.15, .012, .055), 'gomme', b=.005, seg=2, lod=0); [boite((x, 1.069, -.262), (.004, .003, .046), 'noir', b=0, lod=0) for x in np.linspace(-.06, .06, 7)]
    avec(VOLANT, lambda: net(poste)); temoins((0, .992, -.458), -.75, ['cligno', 'recul', 'stop'], .015, .004); tirettes((-.155, .948, -.440), -.9, 1); disque(.012, .010, 'chrome', 'z', 14, b=.003, c=(.155, .950, -.440), rx=-.9, lod=0); boite((.155, .962, -.428), (.004, .022, .026), 'alu', b=.001, seg=1, lod=0, rx=-.9)
    tour([(0, .022), (.030, .020), (.036, .014), (.036, 0)], 'noir', 12, 'y', (0, 1.008, -.27), lod=0, lisse=30)
    boite((0, .3, -.7), (.5, .16, 1.0), 'dessous', b=.04, lod=1); tube([(.25, .30, -1.0), (.36, .28, -.9), (.40, .25, -.8)], .025, 'chrome', m=10, lis=3, lod=0)
    return dict(type='motoneige')

if __name__ == '__main__':
    q = sys.argv[1]; mode = sys.argv[2:]; m = globals()[q]()
    V = {'moto': {'avant': ((-1.5, 1.15, -1.9), (0, .6, 0), 42), 'arriere': ((1.7, 1.2, 1.6), (0, .6, 0), 42), 'dedans': ((0, 1.5, .08), (0, 1.0, -1.2), 18)}, 'camion': {'avant': ((-5.4, 2.4, -7.4), (0, 1.4, -.2), 40), 'arriere': ((5.6, 3.2, 7.0), (0, 1.4, 0), 40), 'dedans': ((-.62, 2.32, -2.3), (-.62, 2.1, -4.5), 18)}, 'motoneige': {'avant': ((-1.9, 1.35, -2.7), (0, .55, -.1), 42), 'arriere': ((2.1, 1.4, 2.5), (0, .55, 0), 42), 'dedans': ((0, 1.5, .28), (0, 1.0, -1.2), 18)}}[q]
    if 'voir' in mode: apercu(q, V)
    if 'exporte' in mode: exporter(q, m)
