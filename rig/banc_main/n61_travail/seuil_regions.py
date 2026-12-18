# N.61 : sensibilité du seuil « contact » par RÉGION. Seuil = fraction du demi-diamètre LOCAL (le plus petit des deux côtés : phalange du doigt ou demi-épaisseur de la paume).
# Limite : le registre donne, par catégorie (paire de zones), la longueur totale et la profondeur MAXIMALE ; toute la longueur d'une catégorie est classée selon sa profondeur maximale (classement prudent : il compte trop de pénétration, jamais trop de contact).
# python3 seuil_regions.py demi_diametres_N61.json reg_A.json [reg_B.json ...]
import json,sys
R=json.load(open(sys.argv[1]));PAUME=68.0
Z={'MCP':0,'ph1':0,'IPP':1,'ph2':1,'IPD':2,'bout':2}
def cote(s):
    t=s.split()
    if t[0]=='paume': return 'paume',PAUME
    z=Z.get(t[1],0) if len(t)>1 else 0
    return ('pouce' if t[0]=='thumb' else 'doigt'),R[t[0]][z]
def region(cat):
    a,b=cat.split(' / ');ta,ra=cote(a);tb,rb=cote(b)
    meme=a.split()[0]==b.split()[0] and ta!='paume'
    if meme: g='même doigt (pli)'
    else: g='-'.join(sorted([ta,tb]))
    return g,min(ra,rb)
S=[.05,.10,.20,.30]
for f in sys.argv[2:]:
    D=json.load(open(f));T={}
    for k,e in D.items():
        for cat,(lg,pr) in e['cats'].items():
            g,r=region(cat);t=T.setdefault(g,[0]+[0]*len(S))
            t[0]+=lg
            for i,s in enumerate(S):
                if pr<=s*r: t[1+i]+=lg
    print('== %s : ligne par région (%% de la main, somme des 72 mesures) et part classée CONTACT selon le seuil (fraction du demi-diamètre local)'%f)
    for g,t in sorted(T.items(),key=lambda x:-x[1][0]): print('  %-22s ligne %7.1f  | '%(g,t[0]*100)+'  '.join('%d %% : %5.1f %%'%(s*100,100*t[1+i]/t[0] if t[0] else 0) for i,s in enumerate(S)))
