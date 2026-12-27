"""Proportions mesurées sur les volumes, face aux moyennes d'homme adulte."""
from volumes import *
def largeur(y, z0, z1):
    b = 0
    for z in np.arange(z0, z1, 4.): 
        x = np.linspace(20, 120, 400); p = np.stack([x, 0*x+y, 0*x+z], -1); d = champ(p, False); k = np.where(d < 0)[0]; b = max(b, x[k[-1]] if len(k) else 0)
    return 2 * b
f = lambda y: devant(np.array([0.]), np.array([float(y)]))[0, 2]
print('demi-largeurs', {y: round(largeur(y, -70, 60 if y > 190 else 8) / 2, 1) for y in (262, 240, 205, 185, 165, 150, 130, 118, 108)}, 'attendu 262:77 240:75 205:70 185:67 165:63 150:59 130:53 118:42 108:28')
print('profil', {y: round(f(y), 1) for y in (268, 232, 222, 205, 182, 172, 164, 134, 118, 104, 85, 62, 30, 0)})
print('attendu 268:-80 232:-84 222:-80 205:-92 182:-107 172:-90 164:-91 134:-82 118:-85 104:-74 85:-30 62:-20 30:-8 0:0')
