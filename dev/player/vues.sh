#!/bin/sh
# Planche des modèles : sh dev/player/vues.sh "noms" sortie colonnes largeur
rm -rf shots/mod; /home/claude/nav node tools/shot.mjs dev/player/models.js shots/mod $1 2>&1 | tail -20; python3 dev/player/mosaique.py shots/mod $2 $3 $4 $1
