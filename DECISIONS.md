# Décisions

| # | Décision | Pourquoi |
|---|---|---|
| 1 | Three.js sans framework UI, Vite seul | Une page, un canvas, quelques panneaux : React n'apporterait que du poids. |
| 2 | Les organes factices et les vrais maillages partagent la même interface (`{id, name, system, geometry}`) | Si les modèles ne se chargent pas, l'app retombe automatiquement sur les organes factices. |
| 3 | On fait tourner le corps, pas la caméra | Le socle et le faisceau restent fixes, ce qui renforce l'effet « projecteur ». |
| 4 | Sélection par priorité (organe, puis os, puis muscle) tant que le corps est fermé | Sinon les côtes masquent toujours les poumons. Une fois éclaté, le plus proche gagne. |
| 5 | Mélange prémultiplié pour les organes (`alpha=1` : verre sombre, `alpha=0` : additif) | Le tout-additif sature en blanc dès que 5 organes se superposent. Ici on lit encore les formes. |
| 6 | Bloom calculé en demi-résolution, tone mapping + vignette + grain fusionnés en une passe | Budget 60 fps sur GPU intégré. |
| 7 | `prefers-reduced-motion` coupe l'assemblage, le scan et la rotation automatique | Confort. |
