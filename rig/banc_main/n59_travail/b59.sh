#!/bin/bash
# construit le banc N.59
cd /home/user/quest-app/rig && python3 banc_main/n59_travail/n59_patch.py && python3 banc_main/construire_main_n59.py /mnt/project-files/sources/Quest_Visuels_V1/Squelette/garcon_profil/rig_S06e_avant_bras_main_continu/decoupage_N34 dist/main_n59.html | cut -c1-40
