#!/bin/bash
# planche.sh <dossier> <colonnes> <sortie> noms... : planche-contact
d=$1; c=$2; o=$3; shift 3; a=(); for n in "$@"; do a+=(-i "$d/$n.jpg"); done; N=$#; l=""; for ((i=0;i<N;i++)); do l+="[$i]scale=${L:-960}:-2[v$i];"; done; r=0; g=""; h=""
for ((i=0;i<N;i++)); do h+="[v$i]"; x=$((i%c)); y=$((i/c)); X="0"; for ((k=0;k<x;k++)); do X+="+w0"; done; Y="0"; for ((k=0;k<y;k++)); do Y+="+h0"; done; g+="$X"_"$Y|"; done
ffmpeg -v error -y "${a[@]}" -filter_complex "$l$h""xstack=inputs=$N:layout=${g%|}:fill=black" -frames:v 1 -q:v 3 "$o"
