# Empile des planches par deux pour les regarder d'un coup.
import sys; from PIL import Image
o, n = sys.argv[1], sys.argv[2].split(',')
for a, b in zip(n[::2], n[1::2] + [n[-1]]):
    A, B = [Image.open(f'{o}/P-{x}.jpg') for x in (a, b)]; P = Image.new('RGB', (A.width, A.height + B.height + 20), 'yellow'); P.paste(A, (0, 0)); P.paste(B, (0, A.height + 20)); P.save(f'{o}/D-{a}.jpg', quality=85)
