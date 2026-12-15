# AAE — moteur d'animation anatomique 2D de Quest (prototype P0)

Directive maître « Anatomical Rigging & Animation System V2.0 ». Documentation : `docs/` (commencer par `RIG_PLAN_ET_TESTS.md`).

- `src/anatomy.js` niveau 1 (squelette logique, 236 éléments, amplitudes sourcées)
- `src/controls.js`, `src/rig.js` niveaux 2-3 (contrôleurs, FK/IK, os de déformation de la vue)
- `src/skin.js` maillage, zones souples, skinning dual-complex
- `src/character.js`, `src/render.js` niveau 4 (couches, WebGL2, contour global)
- `src/anim.js` niveau 5 (clips, poses de test)
- `src/view_garcon_profil.js` liaison graphique âme garçon, profil gauche
- `lab.html` laboratoire (servir le dossier : `python3 -m http.server`, puis ouvrir lab.html)

Outils : `tools/prep_garcon_profil.py` (textures, non destructif), `tools/gen_matrix.mjs` (matrice anatomique), `tools/bundle.mjs` (laboratoire autonome).
Tests : `node tests/unit.mjs` ; captures `tests/shots.cjs` ; fidélité `tests/fidelity.cjs`.
Rien de ce dossier n'est encore branché dans l'app.
