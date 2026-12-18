#!/bin/bash
# construit le banc N.61 (le modèle N.60 doit être à jour : b60.sh)
cd /home/user/quest-app/rig && python3 banc_main/n61_travail/n61_patch.py && python3 banc_main/construire_main_n61.py /mnt/project-files/sources/Quest_Visuels_V1/Squelette/garcon_profil/rig_S06e_avant_bras_main_continu/decoupage_N34 dist/main_n61.html | tail -1 | cut -c1-60
