# N.61 étape 8 : synthèse des pixels rouges VISIBLES (aivis.cjs, six vues) : étape 6 / sans effacement de l'aide / candidat étape 8
import re,sys
def lit(f):
    d={}
    for l in open(f):
        m=re.match(r'(.*?) : paires \d+ ; pixels rouges / main par vue : (.*)',l.strip())
        if m:d[m.group(1)]=sum(int(x.split('/')[0]) for x in m.group(2).split())
    return d
o=[]
for t in ("1","0.5"):
    A,Y,B=[lit(f"vis8_{n}_{t}.txt") for n in ("e6","sansY","e8")]
    o.append(f"== {float(t)*100:.0f} % des transitions : total étape 6 {sum(A.values())} ; sans effacement {sum(Y.values())} ; étape 8 {sum(B.values())}")
    for c in A:
        a,y,b=A[c],Y.get(c,0),B.get(c,0)
        if a or y or b:
            tag="PIRE" if b>a*1.15+5 else ("mieux" if b<a*.85-5 else "")
            o.append(f"  {c}: {a} / {y} / {b} {tag}")
print("\n".join(o))
