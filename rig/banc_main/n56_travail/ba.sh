#!/bin/bash
# construit le banc anatomique N.56
cd /home/user/quest-app/rig && python3 banc_main/n56_travail/an_patch.py && python3 banc_main/construire_main_n56.py /mnt/project-files/sources/Quest_Visuels_V1/Squelette/garcon_profil/rig_S06e_avant_bras_main_continu/decoupage_N34 dist/main_n56.html | cut -c1-40
