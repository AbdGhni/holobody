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
| 14 | CT : **Visible Human Project (homme)**, volume corps entier recousu, 0,9375 mm, NCI Imaging Data Commons | Seul CT public trouvé allant de la tête aux pieds. CC BY 4.0. Zenodo et TCIA étaient bloqués par le réseau de la session, le bucket S3 public d'IDC était accessible. |
| 15 | TotalSegmentator 1,5 mm (pas le mode rapide), 5 modèles, tête + tronc, sur CPU | Meilleure finesse. Les os des membres sont extraits par seuillage : la tâche dédiée exige une licence à part. |
| 16 | Déstriage + recalage de +45 HU avant de segmenter organes et vaisseaux | Corps scanné congelé, fortes stries. La rate passe de 160 à 255 mL. |
| 17 | Reins **factices** | Indiscernables sur ce CT, même à l'œil. Le modèle ne trouvait que des fragments. Signalé dans le panneau. |
| 18 | Coudes et bord externe des bras **reconstruits** | Hors du champ du scanner. Signalé dans le panneau. |
| 19 | Visage lissé et bassin neutralisé sur la silhouette | Le donneur ne doit pas être reconnaissable ; c'est une démo de portfolio. |
| 20 | Statistiques d'usage de TotalSegmentator désactivées | Pas de télémétrie. |
| 21 | L'export compare chaque maillage à son masque (position, volume) | Un bug de concurrence avait échangé des maillages : le « cœur » était une artère. |
| 22 | Maillages (1,8 Mo) et coupes (1,2 Mo) versionnés ; DICOM, NIfTI et poids exclus | L'app marche dès le clone, sans refaire la segmentation. |
| 23 | Résolution interne adaptative (jusqu'à 50 %) plutôt que des niveaux de détail | Le coût est dans les pixels, pas dans les 371 000 triangles. |
| 24 | Démo automatique de 20 s (touche D) | Pour les visiteurs sans webcam, et plan B pour la vidéo. |
| 25 | Le scan s'arrête quand un organe est sélectionné | Il détournait l'œil de l'organe et de sa coupe. |
| 26 | Version application : artifact Claude privé, avec webcam et installation de bureau | S'ouvre sans terminal. Pour un portfolio public, préférer un hébergement statique de `dist/` : sur un lien public Claude, les visiteurs ne reçoivent ni le modèle 3D ni le modèle de mains. |
