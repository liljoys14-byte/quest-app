# Analyse du S25 N.67f (b/c à 60 et 120 Hz, ordre symétrique, sonde avant chaque minute).
# Usage : python3 analyse_n67f.py <csv> <resume.txt>. Images >= 4 de chaque minute ; l'intervalle i+1 contient le travail i.
import csv,re,sys,statistics as st
from collections import Counter
r=list(csv.reader(open(sys.argv[1],encoding='utf-8-sig'),delimiter=';'))[1:]
res=open(sys.argv[2],encoding='utf-8').read()
fl=lambda x: float(x) if x else 0.0
sonde={m.group(1):(float(m.group(2)),float(m.group(3))) for m in re.finditer(r'^(\d) N\.67\w \d+ Hz \(sonde avant : boucle JS ([\d.]+) ms, calcul moteur fixe ([\d.]+) ms',res,re.M)}
mins=[]
for l in r:
    if l[1] not in mins: mins.append(l[1])
q=lambda v,p: sorted(v)[int(p*(len(v)-1))]
print("minute                 sondeJS sondeMot | travail méd  P95 | calcA calcB dessB polit. | calcB/sondeMot | >12 >20 >34 / n | i/s")
rows=[]
for m in mins:
    L=[l for l in r if l[1]==m and int(l[2])>=4]
    k=m.split()[0];sj,sm=sonde[k]
    w=[fl(l[3]) for l in L];a=[fl(l[5]) for l in L];b=[fl(l[7]) for l in L];db=[fl(l[8]) for l in L]
    pol=[fl(l[3])-fl(l[5])-fl(l[6])-fl(l[7])-fl(l[8]) for l in L]
    iv=[fl(l[4]) for l in L if l[4]]
    n12=sum(x>12 for x in iv);n20=sum(x>20 for x in iv);n34=sum(x>34 for x in iv)
    ips=1000*len(iv)/sum(iv)
    print(f"{m:22s} {sj:6.1f} {sm:6.1f}  | {st.median(w):6.1f} {q(w,.95):5.1f} | {st.median(a):4.1f} {st.median(b):5.1f} {st.median(db):5.1f} {st.median(pol):5.1f} | {st.median(b)/sm*10:6.2f}        | {n12:4d} {n20:4d} {n34:3d} / {len(iv)} | {ips:5.1f}")
    rows.append((m,sm,st.median(b),n20,len(iv)))
# corrélation sonde moteur / calcul B (B fait la même séquence chaque minute)
xs=[x[1] for x in rows];ys=[x[2] for x in rows]
mx,my=st.mean(xs),st.mean(ys)
c=sum((x-mx)*(y-my) for x,y in zip(xs,ys))/((sum((x-mx)**2 for x in xs)*sum((y-my)**2 for y in ys))**.5)
print(f"\ncorrélation sonde moteur / calcul B médian sur 8 minutes : r = {c:.2f}")
# classement des intervalles > 20 ms
for var in ('N.67b','N.67c'):
  for hz in ('60 Hz','120 Hz'):
    C=Counter();n=0
    for i in range(len(r)-1):
        p,l=r[i],r[i+1]
        if p[1]!=l[1] or var not in l[1] or hz not in l[1] or not l[4] or int(l[2])<4: continue
        n+=1
        if fl(l[4])<=20: continue
        w=fl(p[3]);aa=fl(p[5])+fl(p[6]);bb=fl(p[7])+fl(p[8]);rest=w-aa-bb
        if 'interruption' in p[14]: k='interruption'
        elif rest>=max(aa,bb): k='politique (cuisson/éviction)'
        elif aa>=bb: k='A'
        else: k='B'
        C[k+(' (travail > 16,7)' if w>16.7 else ' (travail <= 16,7)')]+=1
    print(f"\n{var} {hz} : {sum(C.values())} > 20 ms sur {n}")
    for k,v in C.most_common(): print(f"   {k} : {v}")
