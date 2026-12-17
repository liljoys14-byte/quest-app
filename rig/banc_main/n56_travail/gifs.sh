cd /home/user/quest-app/rig/banc_main/n56_travail
G=/tmp/n56/gif; V="-220,330,1300"; R="-45,180,90"
node gif.cjs $G/lent geometrie "Poing fermé" $R $V 36 && python3 gif.py $G/lent $G/N56_poing_lent_geometrie.gif 110 3 1
node gif.cjs $G/norm geometrie "Poing fermé" $R $V 14 && python3 gif.py $G/norm $G/N56_poing_vitesse_normale_geometrie.gif 50 3 1
node gif.cjs $G/ba geometrie "Prise d'une barre" $R $V 30 && python3 gif.py $G/ba $G/N56_prise_barre.gif 90 3 1
node gif.cjs $G/ha geometrie "Prise d'un haltère" $R $V 30 && python3 gif.py $G/ha $G/N56_prise_haltere.gif 90 3 1
node gif.cjs $G/pi geometrie "Pince pouce-index" $R $V 24 && python3 gif.py $G/pi $G/N56_pince_pouce_index.gif 90 3 1
node gif.cjs $G/pm geometrie "Pince pouce-majeur" $R $V 24 && python3 gif.py $G/pm $G/N56_pince_pouce_majeur.gif 90 3 1
for d in "Index fermé seul:idx" "Majeur fermé seul:maj" "Annulaire fermé seul:ann" "Auriculaire fermé seul:aur" "Pouce fermé seul:pou"; do node gif.cjs $G/${d#*:} geometrie "${d%%:*}" "-45,180" $V 16; done
python3 - <<'PY'
import glob
from PIL import Image
G='/tmp/n56/gif/';fr=[]
for d in ('idx','maj','ann','aur','pou'):
    L=[]
    for f in sorted(glob.glob(G+d+'/f*_0.png')):
        a=Image.open(f).convert('RGB');b=Image.open(f.replace('_0.png','_1.png')).convert('RGB');s=Image.new('RGB',(a.width*2,a.height));s.paste(a,(0,0));s.paste(b,(a.width,0));L.append(s.quantize(96))
    fr+=L+L[-2:0:-1]
fr[0].save(G+'N56_fermeture_de_chaque_doigt.gif',save_all=True,append_images=fr[1:],duration=90,loop=0,optimize=True)
PY
echo FINI
