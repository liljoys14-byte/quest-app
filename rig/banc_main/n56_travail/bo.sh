#!/bin/bash
# construit le banc d'optimisation N.56
cd /home/user/quest-app/rig && python3 banc_main/n56_travail/opt_patch.py && python3 banc_main/n56_travail/opt_ui.py && python3 banc_main/construire_main_optimisation.py /mnt/project-files/sources/Quest_Visuels_V1/Squelette/garcon_profil/rig_S06e_avant_bras_main_continu/decoupage_N34 dist/main_optimisation.html
