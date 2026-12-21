# Analyse des intervalles > 20 ms du S25 N.67e A/B du 21/12 (b / c), par composant du travail de l'image précédente.
# Règle : l'intervalle de l'image i+1 contient le travail de l'image i. Images >= 4 de chaque minute.
import csv,glob,sys,statistics as st
from collections import Counter,defaultdict
f=sys.argv[1]
r=list(csv.reader(open(f,encoding='utf-8-sig'),delimiter=';'))[1:]
fl=lambda x: float(x) if x else 0.0
for var in ('N.67b','N.67c'):
    slow=[];n=0
    for i in range(len(r)-1):
        p,l=r[i],r[i+1]
        if p[1]!=l[1] or var not in l[1] or not l[4] or int(l[2])<4: continue
        n+=1
        if fl(l[4])>20: slow.append((p,l))
    C=Counter();W=defaultdict(list);minute=Counter();exA=Counter();exB=Counter()
    for p,l in slow:
        w=fl(p[3]);a=fl(p[5])+fl(p[6]);b=fl(p[7])+fl(p[8]);rest=w-a-b
        if 'interruption' in p[14]: k='a interruption (image précédente)'
        elif w>16.7 and rest>=max(a,b): k='b travail > 16,7 ms, dominé par la politique (cuisson/éviction, hors calcul+dessin)'
        elif w>16.7 and a>=b: k='c travail > 16,7 ms, dominé par A (calcul+dessin)'
        elif w>16.7: k='d travail > 16,7 ms, dominé par B (calcul+dessin)'
        elif w>8.3: k='e travail 8,3-16,7 ms'
        else: k='f travail <= 8,3 ms : aucune cause dans la trace'
        C[k]+=1;W[k].append((w,a,b,rest));minute[l[1].split()[0]]+=1;exA[p[10]]+=1;exB[p[12]]+=1
    print(f"\n{var} : {len(slow)} intervalles > 20 ms sur {n} ({100*len(slow)/n:.2f} %) ; > 34 ms {sum(1 for p,l in slow if fl(l[4])>34)}")
    for k in sorted(C):
        v=W[k];print(f"  {k} : {C[k]} ; méd. travail {st.median(x[0] for x in v):.1f} (A {st.median(x[1] for x in v):.1f}, B {st.median(x[2] for x in v):.1f}, politique {st.median(x[3] for x in v):.1f}) ms")
    print("  par minute :",dict(sorted(minute.items(),key=lambda x:int(x[0]))))
    print("  exercice A :",dict(exA.most_common()));print("  exercice B :",dict(exB.most_common()))
    iv=[fl(l[4]) for p,l in slow];print("  intervalles : ",Counter(round(x/8.33) for x in iv))
