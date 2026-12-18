# synthèse des campagnes N.62 : maxima et moyennes par variante et par jeu
import json,glob,sys
V=sys.argv[1:] or ['min','c1','c1c3','c1c3c4']
for j in ['flexion','grille','sport']:
  print('==',j)
  for v in V:
    try:R=json.load(open(f'res/{v}_{j}.json'))
    except Exception: continue
    ai=[r['autoint']['longueur_px'] for r in R];pf=[r['autoint']['profondeur_px'] for r in R];pe=[r['penetration']['max'] for r in R]
    ol=[r['marqueurs']['olécrane'] for r in R];ep=[r['marqueurs']['épicondyle médial'] for r in R];uh=[r['marqueurs'].get('poignet (ulnaire)',0) for r in R]
    vc=[r['volumes'][1] for r in R];vt=[r['volume_total'] for r in R];amin=[r['aretes']['min'] for r in R];amax=[r['aretes']['max'] for r in R]
    print(f"{v:8s} n={len(R):2d} | lignes somme {sum(ai):7.0f} max {max(ai):6.1f} | prof max {max(pf):4.1f} | pénétr max {max(pe):5.1f} | olécrane max {max(ol):5.1f} | épiM max {max(ep):4.1f} | tête ulnaire max {max(uh):5.1f} | vol coude {min(vc):6.1f}..{max(vc):5.1f} tot {min(vt):5.1f}..{max(vt):4.1f} | arêtes {min(amin)*100:3.0f}..{max(amax)*100:5.0f} %")
