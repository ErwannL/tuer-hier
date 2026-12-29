#!/bin/bash
# Tout le catalogue au musée : dev/objets/catalogue.sh <dossier> [objets séparés par des espaces] ; deux angles, deux distances, époque neuve et usée
D=$1; shift; N=${NEUF:-aube}; U=${USE:-nuit}; L=""; for o in "$@"; do L="$L,$N@$o:35:18:1,$N@$o:-60:12:2.8,$U@$o:-50:14:1,$U@$o:25:30:2.8"; done
/home/claude/nav timeout ${T:-560} node tools/shot.mjs dev/level/musee.js $D "${L:1}" 960 540
