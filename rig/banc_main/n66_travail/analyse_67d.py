import csv,glob,re,statistics as st,sys
from collections import Counter,defaultdict
f=glob.glob(sys.argv[1])[0]
r=list(csv.reader(open(f,encoding='utf-8-sig'),delimiter=';'))[1:]
fl=lambda x: float(x) if x not in ('',None) else 0.0
sc=defaultdict(list)
for i in range(len(r)-1):
    p,l=r[i],r[i+1]
    if p[1]!=l[1] or not l[4] or int(l[2])<4: continue
    sc[l[1]].append((p,l))
vis=[l for l in r if 'visib' in l[14] or 'page_cachee' in l[14]]
print("lignes visibilité:",len(vis),[ (l[1][:12],l[2],l[14]) for l in vis[:5]])
for s,v in sc.items():
    I=[fl(l[4]) for p,l in v]; n=len(I)
    slow=[(p,l) for p,l in v if fl(l[4])>20]
    C=Counter();W=defaultdict(list)
    for p,l in slow:
        e=p[14]; w=fl(p[3]); calc=fl(p[5])+fl(p[6])+fl(p[7])+fl(p[8]); rest=w-calc
        m=re.search(r'cuisson=([\d.]+)ms\(([^)]*)\)',e)
        if 'main_calculee' in e: k='1 main recalculée (changement de prise)'
        elif m and 'forcee' in m.group(2): k='2 cuisson forcée (garde-fou)'
        elif m: k='3 cuisson '+m.group(2)+' non forcée'
        elif w>14 and 'repliTPA' in e: k='4 A en repli TP, sans cuisson'
        elif w>14: k='5 travail >14 ms sans événement journalisé'
        else: k='6 travail ≤14 ms : sans cause'
        C[k]+=1;W[k].append(w)
    print(f"\n{s}\n  {n} intervalles, {1000*n/sum(I):.2f} i/s, >20 ms {len(slow)} ({100*len(slow)/n:.2f} %), >34 {sum(x>34 for x in I)}, P99 {sorted(I)[int(.99*(n-1))]:.1f}, max {max(I):.1f}")
    for k in sorted(C): print(f"  {k}: {C[k]} (travail méd. {st.median(W[k]):.1f} ms)")
    # interruption-linked
    ni=sum(1 for p,l in v if 'interruption' in p[14]); si=sum(1 for p,l in slow if 'interruption' in p[14])
    pr=sum(1 for p,l in v if 'prise' in p[14]); sp=sum(1 for p,l in slow if 'prise' in p[14])
    print(f"  après interruption {si}/{ni} ; après changement de prise {sp}/{pr}")
