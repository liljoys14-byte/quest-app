import json,sys
out=[];RD=sys.argv[1] if len(sys.argv)>1 else "res"
P=lambda *a:out.append(' '.join(str(x) for x in a))
P("N.63 : synthèse de la campagne (côté proche ; le côté éloigné est son miroir sauf contraction asymétrique). Unités : px du modèle P00 (1 px modèle ≈ 0,65 px physique sur S25 à 40 % de la hauteur d'écran).")
for m in ["mince","athletique","massif"]:
  D=json.load(open(f"{RD}/campagne_{m}.json"));P(f"\n=== {m} : chargement + changement de morphologie {D['chargement_morpho_ms']:.0f} ms (PC)")
  P("exercice | contraction | voulu max | demandé max | atteint max | manque max | compression max | prise pos. max px | orient. max ° | poignet flex [min,max] incl [min,max] | rot. avant-bras [min,max] | pivot ψ [min,max] | ceinture max | tronc max | écart longueurs os px | aller/retour Δ° | sauts | bras lignes / prof | main lignes / prof | raccord lignes / écart max | vol. coude min %")
  for r in D["runs"]:
    R=r["trajet"]["R"];C=[x["c"][0] for x in R];g=r["geo"]
    mx=lambda k:max((c.get(k) or 0) for c in C);mn=lambda k:min((c.get(k) or 0) for c in C)
    manque=max(((c.get("fInt") or c["fR"])-c["fE"]) for c in C)
    Lerr=max(max(abs(c["L1"]-197.0),abs(c["L2"]-168.7)) for c in C)
    n=len(R)-1;ar=max(abs(R[k]["c"][0]["fE"]-R[n-k]["c"][0]["fE"]) for k in range(n//2+1))
    fins=r["trajet"]["fins"];sj=f"{len(fins)} raffinés, max {max([f['saut_fin'] for f in fins],default=0):.1f} px (méd. {r['trajet']['saut_median']:.1f} px/pas)"
    G=lambda k:max(x[k] for x in g)
    P(f"{r['ex']} | {r['act']} | {mx('fInt'):.1f} | {mx('fR'):.1f} | {mx('fE'):.1f} | {manque:.1f} | {mx('comp')*100:.0f} % | {mx('errPos'):.2f} | {mx('errOr'):.1f} | [{mn('wf'):.0f},{mx('wf'):.0f}] [{mn('wd'):.0f},{mx('wd'):.0f}] | [{mn('p'):.0f},{mx('p'):.0f}] | [{mn('psi'):.0f},{mx('psi'):.0f}] | {mx('scapula'):.1f} | {mx('tronc'):.1f} | {Lerr:.1e} | {ar:.2f} | {sj} | {G('bras_lignes'):.0f} / {G('bras_prof'):.1f} | {G('main_lignes'):.0f} / {G('main_prof'):.1f} | {G('raccord_lignes'):.0f} / {G('raccord_ecart_max'):.1f} | {min(x['vol_coude'] for x in g):.1f}")
  a=D["asym"];C=[(x["c"][0],x["c"][1]) for x in a["R"]]
  P(f"Curl barre, contraction asymétrique (proche 1, éloigné 0) : écart d'angle atteint max {max(abs(c0['fE']-c1['fE']) for c0,c1 in C):.3f}° ; images coordonnées {sum(1 for c0,c1 in C if c0['coord'] or c1['coord'])}/{len(C)} ; demande réduite max {max(abs(c0['fR']-c1['fR']) for c0,c1 in C):.2f}°")
print('\n'.join(out));open(f"{RD}/synthese_campagne.txt","w").write('\n'.join(out))
