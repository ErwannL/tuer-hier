#!/bin/sh
# Planche sans navigateur : sh dev/player/apercu.sh sortie.jpg colonnes largeur "arme_geste@t1,t2 arme_geste"
N=""; for g in $4; do b=${g%@*}; for t in $(echo ${g#*@} | tr , ' '); do case $g in *@*) N="$N,$b@$t";; *) N="$N,$g";; esac; done; done; N=${N#,}
D=$(mktemp -d); H=$(($3*9/16)); npx esbuild dev/player/apercu.js --bundle --format=esm --platform=node --outfile=$D/a.mjs --log-level=error && node $D/a.mjs $3 $H $D $N > $D/log || tail -20 $D/log
python3 - "$D" "$1" "$2" "$3" "$H" "$N" <<'P'
import sys
from PIL import Image, ImageDraw
d, o, c, w, h, n = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), sys.argv[6].split(','); im = Image.new('RGB', (w * c, h * -(-len(n) // c))); g = ImageDraw.Draw(im)
for i, x in enumerate(n): im.paste(Image.open(f'{d}/{i:03d}.ppm'), (i % c * w, i // c * h)); g.text((i % c * w + 5, i // c * h + 3), x, fill=(200, 0, 0))
im.save(o, quality=90)
P
rm -rf $D
