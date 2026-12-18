import json,sys
V=sys.argv[2:];d=sys.argv[1]
for j in ['flexion','grille','sport']:
  print('==',j)
  for v in V:
    R=json.load(open(f'{d}/{v}_{j}.json'))
    g=lambda f:[f(r) for r in R]
    ai=g(lambda r:r['autoint']['longueur_px']);vu=g(lambda r:r['volume_union']);vg=g(lambda r:r['volume_union_total']);et=g(lambda r:r['etirement']['max']);e9=g(lambda r:r['etirement']['p999']);s2=g(lambda r:r['etirement']['sup2'])
    ol=g(lambda r:r['marqueurs']['olécrane']);uh=g(lambda r:r['marqueurs']['poignet (ulnaire)']);cr=g(lambda r:r['marqueurs']['crête ulnaire'])
    print(f"{v:5s} lignes somme {sum(ai):6.0f} pire {max(ai):5.0f} | vol. union coude {min(vu):6.1f}..{max(vu):5.1f} % bras {min(vg):5.1f}..{max(vg):4.1f} % | étir. pic {max(et)*100:5.0f} % 99,9e {max(e9)*100:4.0f} % tri>200% {max(s2):5d} | olécrane {max(ol):4.1f} tête ulnaire {max(uh):4.1f} crête {max(cr):4.1f} px")
