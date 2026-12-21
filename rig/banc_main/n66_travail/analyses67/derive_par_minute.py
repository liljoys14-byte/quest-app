# Coût par minute (médianes) dans les essais longs S25 : même séquence chaque minute (graines 303 / 404 rejouées à l'image 0).
# Sert à tester l'hypothèse « le même travail coûte plus cher avec le temps » sans présumer la cause.
import csv,glob,sys
from collections import defaultdict
fl=lambda x: float(x) if x else 0.0
med=lambda v: sorted(v)[len(v)//2]
for f in sys.argv[1:]:
    r=list(csv.reader(open(f,encoding='utf-8-sig'),delimiter=';'))[1:]
    D=defaultdict(lambda:defaultdict(list));order=[]
    for l in r:
        if int(l[2])<4: continue
        k=l[1]
        if k not in D: order.append(k)
        d=D[k];d['I'].append(fl(l[4]));d['W'].append(fl(l[3]));d['cA'].append(fl(l[5]));d['dA'].append(fl(l[6]));d['cB'].append(fl(l[7]));d['dB'].append(fl(l[8]))
    print("\n"+f.split('/')[-2])
    print("  minute                     i/s    travail  calcA  dessA  calcB  dessB")
    for k in order:
        d=D[k];I=[x for x in d['I'] if 0<x<1000]
        print(f"  {k[:24]:24s} {1000*len(I)/sum(I):6.1f}  {med(d['W']):6.1f} {med(d['cA']):6.2f} {med(d['dA']):6.2f} {med(d['cB']):6.2f} {med(d['dB']):6.2f}")
