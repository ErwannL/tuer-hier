#!/bin/bash
# regarde.sh <dossier> <noms> : planches du banc, 8 instants par effet
/home/claude/nav timeout 550 node tools/shot.mjs dev/vfx/main.js shots/$1 $2 2560 720 2>&1 | cut -c1-160
