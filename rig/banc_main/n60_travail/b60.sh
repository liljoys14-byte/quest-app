#!/bin/bash
# construit le banc N.60 (le modèle N.59 doit être à jour : b59.sh)
cd /home/user/quest-app/rig && python3 banc_main/n60_travail/n60_patch.py && python3 banc_main/construire_main_n60.py /mnt/project-files/sources/Quest_Visuels_V1/Squelette/garcon_profil/rig_S06e_avant_bras_main_continu/decoupage_N34 dist/main_n60.html | tail -1 | cut -c1-60
