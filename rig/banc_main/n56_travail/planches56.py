#!/usr/bin/env python3
# planches N.56 à partir des captures de cap.cjs (travaux.json) : python3 planches56.py dossier_des_captures/ configs.json
import json,subprocess,sys
O=sys.argv[1];C=json.load(open(sys.argv[2]))
COLS="Dorsale|Trois-quarts côté pouce|Latérale côté pouce|Palmaire|Latérale côté auriculaire|Trois-quarts côté auriculaire"
P=["Poing fermé","Prise d'une barre","Opposition du pouce","Main semi-fermée"]
rows=[]
for i,c in enumerate(P):
    for v in ('54','55','56'): rows.append('%sc%s_%d.json::N.%s\\n%s'%(O,v,i,v,c))
subprocess.run(['python3','planche.py',O+'N56_1_comparaison_N54_N55_N56.png','N.56 : comparaison N.54 / N.55 / N.56, géométrie seule (mat), mêmes poses, mêmes vues',COLS]+rows)
def lab(c):
    l=['']
    for x in c.split(' '):
        if len(l[-1])+len(x)>24:l.append('')
        l[-1]+=(' ' if l[-1] else '')+x
    return '\\n'.join(l)
for n,(a,b) in enumerate(((0,14),(14,28))):
    subprocess.run(['python3','planche.py',O+'N56_2%s_configurations_six_orientations.png'%'ab'[n],'N.56 : les 28 configurations sous six orientations (%d / 2), géométrie seule (mat)'%(n+1),COLS]+['%ss%02d.json::%s'%(O,i,lab(C[i])) for i in range(a,b)])
k=0;rows=[]
for c in ["Poing fermé","Prise d'une barre","Prise d'un haltère","Pince pouce-index","Pince pouce-majeur"]:
    for r in ('palmaire','trois-quarts\\ncôté pouce'):
        L=[]
        for t in (0,.2,.4,.6,.8,1): L+=json.load(open('%st%02d_%s.json'%(O,k,str(t))))
        json.dump(L,open('%sT%02d.json'%(O,k),'w'));rows.append('%sT%02d.json::%s\\n%s'%(O,k,lab(c),r));k+=1
subprocess.run(['python3','planche.py',O+'N56_3_transitions_intermediaires.png','N.56 : transitions intermédiaires (0 à 100 % de la fermeture), géométrie seule (mat)','0 %|20 %|40 %|60 %|80 %|100 %']+rows)
