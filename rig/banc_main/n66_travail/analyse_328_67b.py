import csv,glob,statistics as st
f=glob.glob('/mnt/project-files/sauvegardes/S25_N67b_prolonge_2026-12-20/*.csv')[0]
r=list(csv.reader(open(f,encoding='utf-8-sig'),delimiter=';'))[1:]
def fl(x):
    try: return float(x)
    except: return None
slow=[];base=0;
evf=0
for i in range(1,len(r)):
    p,l=r[i-1],r[i]
    if p[1]!=l[1] or not l[4]: continue
    base+=1
    if 'interruption' in p[14]: evf+=1
    if float(l[4])>20: slow.append((p,l))
print("intervalles",base,"lents",len(slow),"images avec interruption",evf)
cats={}
for p,l in slow:
    k=('prec_inter_'+('A' if 'A:' in p[14] else '')+('B' if 'B:' in p[14] else '')) if 'interruption' in p[14] else ('cour_inter' if 'interruption' in l[14] else 'autre')
    cats.setdefault(k,[]).append((p,l))
for k,v in cats.items():
    W=[float(p[3]) for p,l in v];I=[float(l[4]) for p,l in v]
    cA=[fl(p[5]) or 0 for p,l in v];dA=[fl(p[6]) or 0 for p,l in v];cB=[fl(p[7]) or 0 for p,l in v];dB=[fl(p[8]) or 0 for p,l in v]
    print(k,len(v),"travail méd %.1f"%st.median(W),"interv méd %.1f max %.1f"%(st.median(I),max(I)),"calcA %.1f dessA %.1f calcB %.1f dessB %.1f"%tuple(st.median(x) for x in (cA,dA,cB,dB)),"reste méd %.1f"%st.median([w-a-b-c-d for w,a,b,c,d in zip(W,cA,dA,cB,dB)]))
# proportion slow after interruption
print("P(lent | image avec interruption) = %.1f %%"%(100*sum(len(v) for k,v in cats.items() if k.startswith('prec'))/evf))
print("P(lent | autre) = %.2f %%"%(100*len(cats.get('autre',[])+cats.get('cour_inter',[]))/(base-evf)))
print("---- détail des images avec interruption")
from collections import Counter
tot=Counter();lent=Counter();calc=[]
for i in range(1,len(r)-1):
    p,l=r[i],r[i+1]
    if p[1]!=l[1] or not l[4] or 'interruption' not in p[14]: continue
    for who,ie,ic in (('A',10,5),('B',12,7)):
        if who+':' not in p[14]: continue
        q=r[i-1]; chg = q[1]==p[1] and q[ie]!=p[ie]
        k=(who,'chgt' if chg else 'meme', p[ie])
        tot[k]+=1
        c=fl(p[ic]) or 0
        if c>15: lent[k]+=1
        calc.append((who,chg,c))
for k in sorted(tot): print(k,tot[k],"calc>15ms:",lent[k])
for who in 'AB':
  for chg in (True,False):
    v=[c for w,cg,c in calc if w==who and cg==chg]
    if v: print(who,'chgt' if chg else 'même ex', len(v),'calc méd %.1f P90 %.1f max %.1f'%(st.median(v),sorted(v)[int(.9*len(v))],max(v)))
print("---- 198 autres")
v=cats['autre']+cats.get('cour_inter',[])
def parts(p): 
    a=[fl(p[j]) or 0 for j in (5,6,7,8)];w=float(p[3]);return w,a,w-sum(a)
c=Counter()
for p,l in v:
    w,a,rest=parts(p)
    if w<=14: c['travail<=14 (sans cause)']+=1
    elif rest>4: c['tranche de cuisson / reste >4 ms']+=1
    elif a[0]>8: c['calcul A >8']+=1
    elif a[2]>8: c['calcul B >8']+=1
    else: c['somme de petits coûts']+=1
print(c)
# ex of B on calc B >8
cb=Counter(p[12] for p,l in v if parts(p)[2]<=4 and parts(p)[1][2]>8 and float(p[3])>14);print(cb)
# previous frame interrupted? (2 frames after)
c2=0
for p,l in v:
    i=r.index(p)
    if any('interruption' in r[j][14] and r[j][1]==p[1] for j in range(i-3,i)): c2+=1
print("dans les 3 images après une interruption:",c2)
