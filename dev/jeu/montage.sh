#!/bin/bash
# Rassemble images, sous-titres et son d'une fin filmée par filmer.mjs : bash dev/jeu/montage.sh <images> <son> <ips> <décalage s> <sortie.mp4>
# <images> : dossier des 00000.jpg (numéro = temps × ips) ; <son> : dossier de son.webm, textes.json et texte-*.png ; décalage : on commence la vidéo à cet instant.
set -e; I=$1; S=$2; N=$3; D=${4:-0}; O=$5; T=$(mktemp -d)
python3 - "$I" "$S" "$N" "$D" "$T" <<'P'
import json, sys, glob, os
from PIL import Image
I, S, N, D, T = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), sys.argv[5]
L = json.load(open(S + '/textes.json'))['L']; k = 0; vu = {}
for n, f in enumerate(x for x in sorted(glob.glob(I + '/*.jpg')) if int(os.path.basename(x)[:5]) / N >= D - 1e-6):
    t = int(os.path.basename(f)[:5]) / N
    while k + 1 < len(L) and L[k + 1][0] <= t: k += 1
    if L[k][1] not in vu: vu = {L[k][1]: Image.open(S + '/' + L[k][1]).convert('RGBA')}
    p = vu[L[k][1]]; im = Image.open(f).convert('RGB').resize((960, 540), Image.LANCZOS); im.paste(p, (0, 0), p); im.save(f'{T}/{n:05d}.jpg', quality=93)
P
ffmpeg -v error -y -framerate "$N" -i "$T/%05d.jpg" -ss "$D" -i "$S/son.webm" -map 0:v -map 1:a -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -r 24 -c:a aac -b:a 160k -ar 48000 -shortest -movflags +faststart "$O"; rm -rf "$T"; ffprobe -v error -show_entries format=duration,size -of csv=p=0 "$O"
