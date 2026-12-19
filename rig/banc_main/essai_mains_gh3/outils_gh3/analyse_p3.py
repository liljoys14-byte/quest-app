import json,sys,csv,collections
tag=sys.argv[1]
L=json.load(open(tag+'_images.json'));T=json.load(open(tag+'_triangles.json'))
cols=['variante','main','image','phase','prise','rayon_natif','diametre_natif','cfg','issue','ecart_px_modele','sommet_ecart','region_ecart','normales_opposees_vs_T','projection_inversee_vs_T','triangles_ecrases_sous_5pc_repos','objet','pen_T_px_modele','region_pen_T','pen_variante_px_modele','region_pen_variante','surplus_sur_contacts_deja_dans_T_px_modele','sommets_surplus_existants','penetration_nouvelle_hors_T_px_modele','sommets_nouveaux','voisins_marge_px_natifs','voisins_alerte','intersections_triangles_variante','intersections_triangles_T','intersections_nouvelles']
with open(tag+'_par_image.csv','w',newline='',encoding='utf-8-sig') as f:
  w=csv.writer(f,delimiter=';');w.writerow(cols)
  for r in L:w.writerow([r.get(c,'') for c in cols])
PH=["main ouverte","approche puis contact","serrage","maintien","relâchement","réouverture"]
out=[]
for v in sorted(set(r['variante'] for r in L)):
  for i in (0,1):
    out.append(f"== {v} main {i}")
    for pr in ["Prise d'une barre","Prise d'une barre fine","Prise d'une poignée épaisse"]:
      for ph in PH:
        R=[r for r in L if r['variante']==v and r['main']==i and r['prise']==pr and r['phase']==ph]
        if not R:continue
        O=[r for r in R if r.get('objet')]
        tri=[t for t in T if t['variante']==v and t['main']==i and t['prise']==pr and t['phase']==ph and t['normales_opposees']]
        mx=max(R,key=lambda r:r['ecart_px_modele'])
        s=f"  r{R[0]['rayon_natif']}/d{R[0]['diametre_natif']} {ph:22s} images {len(R):3d} (objet {len(O):2d}) ; écart max {mx['ecart_px_modele']:.3f} px modèle (image {mx['image']}, {mx['region_ecart']}) ; normales opposées {sum(r['normales_opposees_vs_T'] for r in R)} ({len(set(t['triangle'] for t in tri))} triangles), max/image {max(r['normales_opposees_vs_T'] for r in R)}"
        if O:
          s+=f" ; pén. T max {max(r['pen_T_px_modele'] for r in O):.3f} ({collections.Counter(r['region_pen_T'] for r in O if r['pen_T_px_modele']>0).most_common(1)[0][0] if any(r['pen_T_px_modele']>0 for r in O) else '-'}) ; pén. variante max {max(r['pen_variante_px_modele'] for r in O):.3f} ; surplus sur contacts déjà dans T {max(r['surplus_sur_contacts_deja_dans_T_px_modele'] for r in O):.3f} ; pénétration nouvelle {max(r['penetration_nouvelle_hors_T_px_modele'] for r in O):.3f} ; marge face aux voisines max {max([r.get('voisins_marge_px_natifs',0) for r in O]):.3f} px natifs (alertes {sum(1 for r in O if r.get('voisins_alerte'))})"
        out.append(s)
    tri=[t for t in T if t['variante']==v and t['main']==i and t['normales_opposees']]
    reg=collections.Counter(t['region'] for t in tri)
    per=collections.Counter(t['image'] for t in tri)
    out.append(f"  TOTAL : normales opposées {len(tri)} sur {len(set(t['triangle'] for t in tri))} triangles distincts, {len(per)} images, max {max(per.values()) if per else 0} par image (image {per.most_common(1)[0][0] if per else '-'}) ; régions : {dict(reg.most_common(8))}")
    if tri:
      import statistics
      out.append(f"  aires (rapport à l'aire au repos) : variante méd. {statistics.median(t['aire_rel_repos_variante'] for t in tri):.3f}, T méd. {statistics.median(t['aire_rel_repos_T'] for t in tri):.3f} ; part des cas où T lui-même est écrasé (< 10 % du repos) : {sum(1 for t in tri if t['aire_rel_repos_T']<.1)/len(tri):.2f}")
    R=[r for r in L if r['variante']==v and r['main']==i]
    w=sorted(R,key=lambda r:-r['ecart_px_modele'])[:5];out.append("  pires écarts : "+" ; ".join(f"image {r['image']} {r['ecart_px_modele']:.3f} ({r['phase']}, {r['region_ecart']}, {r['issue']})" for r in w))
    O=[r for r in R if r.get('objet')]
    if O:
      w=sorted(O,key=lambda r:-r['penetration_nouvelle_hors_T_px_modele'])[:3];out.append("  pires pénétrations nouvelles : "+" ; ".join(f"image {r['image']} {r['penetration_nouvelle_hors_T_px_modele']:.3f} ({r['phase']}, {r['region_pen_variante']})" for r in w))
      w=sorted(O,key=lambda r:-r['surplus_sur_contacts_deja_dans_T_px_modele'])[:3];out.append("  pires surplus sur contacts de T : "+" ; ".join(f"image {r['image']} {r['surplus_sur_contacts_deja_dans_T_px_modele']:.3f} ({r['phase']})" for r in w))
    I=[r for r in R if 'intersections_nouvelles' in r];out.append(f"  auto-intersections (images contrôlées {len(I)}) : triangles en intersection variante méd. {sorted(r['intersections_triangles_variante'] for r in I)[len(I)//2] if I else '-'}, T méd. {sorted(r['intersections_triangles_T'] for r in I)[len(I)//2] if I else '-'} ; images avec au moins un triangle en intersection absent de T : {sum(1 for r in I if r['intersections_nouvelles'])}")
open(tag+'_resume.txt','w').write("\n".join(out));print("\n".join(out))
