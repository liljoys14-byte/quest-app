# compare deux registres géométriques (registre_geo.cjs) : ligne totale, profondeur, part en contact selon les seuils, configurations dégradées, écarts d'angles
import json,sys
A=json.load(open(sys.argv[1]));B=json.load(open(sys.argv[2]));R=40.0
def contact(e,s): return sum(v for v,d in e['cats'].values() if d<=s*R)
S=[.05,.1,.2]
tl={k:[0,0] for k in ('ligne',)};pire=[];mieux=0;eg=0;mxa=(0,'')
for k in A:
    a,b=A[k],B[k];tl['ligne'][0]+=a['ligne'];tl['ligne'][1]+=b['ligne']
    d=b['ligne']-a['ligne']
    if d>.01: pire.append((d,k,a['ligne'],b['ligne'],a['prof'],b['prof']))
    elif d<-.01: mieux+=1
    else: eg+=1
    for n in a['ang']:
        for i in range(3):
            x=abs(a['ang'][n][i]-b['ang'][n][i])
            if x>mxa[0]: mxa=(x,k+' '+n+str(i))
print('lignes totales (somme sur %d mesures, %% de la main) : %.1f -> %.1f'%(len(A),tl['ligne'][0]*100,tl['ligne'][1]*100))
for s in S: print('  part classée contact (profondeur <= %d %% du demi-diamètre, %.0f px) : %.1f -> %.1f'%(s*100,s*R,sum(contact(A[k],s) for k in A)*100,sum(contact(B[k],s) for k in B)*100))
print('profondeur max : %.1f -> %.1f px'%(max(A[k]['prof'] for k in A),max(B[k]['prof'] for k in B)))
print('mieux %d, égales %d, pires %d ; plus grand écart d angle %.1f° (%s)'%(mieux,eg,len(pire),mxa[0],mxa[1]))
for d,k,x,y,p,q in sorted(pire,reverse=True): print('  PIRE %s : %.1f -> %.1f %% (profondeur %.1f -> %.1f px)'%(k,x*100,y*100,p,q))
# profondeur : toute configuration dont la profondeur maximale augmente de plus de 1 px est signalée, même si sa ligne diminue
pp=[(B[k]['prof']-A[k]['prof'],k) for k in A if B[k]['prof']-A[k]['prof']>1]
print('profondeur aggravée de plus de 1 px : %d configuration(s)'%len(pp))
for d,k in sorted(pp,reverse=True): print('  PROFONDEUR PIRE %s : %.1f -> %.1f px'%(k,A[k]['prof'],B[k]['prof']))
# volume enfermé par la peau (rapport au repos) : écarts entre les deux registres
if all('volume_rel' in A[k] and 'volume_rel' in B[k] for k in A):
    dv=sorted(((B[k]['volume_rel']-A[k]['volume_rel'])*100,k) for k in A)
    print('volume de la main (%% du repos) : écart de %.2f à %.2f points ; plus grands : %s'%(dv[0][0],dv[-1][0],'; '.join('%s %+.2f'%(k,d) for d,k in (dv[:2]+dv[-2:]))))
# angles : liste des configurations où un angle change de plus de 2°
ch=[]
for k in A:
    m=max(abs(A[k]['ang'][n][i]-B[k]['ang'][n][i]) for n in A[k]['ang'] for i in range(3))
    if m>2: ch.append((m,k))
print('angles changés de plus de 2° : %d configuration(s) %s'%(len(ch),'; '.join('%s %.1f°'%(k,m) for m,k in sorted(ch,reverse=True))))
