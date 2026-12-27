#!/bin/sh
# Films des gestes au stand : sh dev/player/gestes.sh sortie.jpg colonnes largeur "arme_geste@t1,t2,... arme_geste@..."  -> une planche
N=""; for g in $4; do b=${g%@*}; for t in $(echo ${g#*@} | tr , ' '); do case $g in *@*) N="$N,$b@$t";; *) N="$N,$g";; esac; done; done; N=${N#,}
D=shots/gestes/$(basename $1 .jpg); rm -rf $D; /home/claude/nav node tools/shot.mjs dev/player/main.js $D $N 640 360 2>&1 | grep -v "ms {" ; python3 dev/player/mosaique.py $D $1 $2 $3 $N
