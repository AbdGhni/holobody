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
| 8 | `@mediapipe/tasks-vision` (Hand Landmarker) au lieu de l'ancien paquet `@mediapipe/hands` | Même modèle de mains, mais l'ancien paquet n'est plus maintenu. |
| 9 | Détection dans un Web Worker | La détection ne prend pas de temps au rendu. |
| 10 | Sélection par maintien du doigt (0,75 s), pas par « clic » | Un geste de clic dans l'air fait bouger la visée. |
| 11 | Geste bonus : deux pincements = zoom | Sans lui, il faudrait revenir à la souris pour s'approcher. |
| 12 | Modèle de mains (7,8 Mo) et WASM hors Git, installés par `npm run setup` (lancé automatiquement avant dev et build) | Règle « aucun gros fichier dans Git ». |
| 13 | Le réticule utilise 70 % du champ de la caméra | On atteint les bords de l'écran sans que la main sorte du cadre. |
