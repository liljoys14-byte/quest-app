#!/bin/bash
# construit le banc N.57 (déformation par la carte graphique)
cd /home/user/quest-app/rig && python3 banc_main/n57_travail/gpu_patch.py && python3 banc_main/construire_main_gpu.py /mnt/project-files/sources/Quest_Visuels_V1/Squelette/garcon_profil/rig_S06e_avant_bras_main_continu/decoupage_N34 dist/main_gpu.html | cut -c1-40
