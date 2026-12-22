# HoloBody

Un corps humain holographique en 3D, piloté à la main via la webcam. Le corps vient d'un vrai scanner, de la tête aux pieds.

> **Démo, pas un outil de diagnostic.**

![Corps holographique](docs/corps.webp)

| Corps éclaté | Organe sélectionné et sa coupe |
|---|---|
| ![Éclaté](docs/eclate.webp) | ![Cœur](docs/coeur.webp) |

## Lancer

```bash
npm install
```

```bash
npm run dev
```

Puis ouvrir http://localhost:5173. Le premier lancement télécharge le modèle de mains (7,8 Mo). La webcam exige `localhost` ou HTTPS. Pour publier, `npm run build` produit `dist/`, à déposer sur n'importe quel hébergement statique.

## Commandes

| Main | Souris et clavier | Effet |
|---|---|---|
| Pincer et déplacer | Glisser, flèches gauche et droite | Tourner |
| Écarter deux mains ouvertes | Bouton Éclater, touche E | Éclater le corps |
| Pointer et tenir 0,75 s | Clic, ou liste déroulante | Sélectionner un organe |
| Pointer le vide | Échap | Désélectionner |
| Pincer des deux mains | Molette, flèches haut et bas | Zoomer |

Autres touches : **D** démo de 20 s, **A** rejouer l'assemblage, **R** recentrer, **H** masquer les boutons pour filmer.
Options d'adresse : `?stats` (cadence), `?factice` (organes factices), `?delegate=CPU` (détection des mains sans GPU).

## Comment ça marche

- **Rendu** : Three.js. Un seul shader pour tout le corps, bloom en demi-résolution, une passe finale. La résolution interne baisse toute seule si la cadence descend sous 51 images/s.
- **Gestes** : MediaPipe Hand Landmarker dans un Web Worker. `src/gestures.js` est une fonction pure, testée sans caméra. L'image de la webcam ne quitte pas le navigateur.
- **Données** : 117 pièces, 371 000 triangles, 1,8 Mo (glTF + meshopt). 234 coupes axiales, 1,2 Mo.

## Refaire les données

Il faut Python 3.12, environ 16 Go de RAM et 10 Go de disque. Compter environ 25 min sur 4 cœurs, sans GPU.

```bash
python -m venv .venv && . .venv/bin/activate && pip install -r pipeline/requirements.txt
```

```bash
mkdir -p data && curl -fo data/ct.dcm https://idc-open-data.s3.amazonaws.com/82d9132e-b0bc-40d8-81c1-d42da2a22928/57ebeb6d-9603-4ecf-ba0c-5312679e151a.dcm
```

```bash
python pipeline/01_dicom_to_nifti.py data/ct.dcm work
```

```bash
for p in 2 4 5; do python pipeline/02_segment.py work --part $p; done
```

```bash
mkdir -p work2 && python pipeline/01b_destreak.py work/ct_trunk.nii work2/ct_trunk.nii && for p in 1 3; do python pipeline/02_segment.py work2 --part $p; done
```

```bash
python pipeline/03_merge.py work && python pipeline/04_export.py work public/models && npm run model work/body_raw.glb public/models/body.glb
```

Les étapes 3 et 4 contiennent des repères propres à ce scanner (hauteur du genou, bras hors champ).

## Limites des données

- Le corps a été scanné **congelé**, avec de fortes stries : les tissus mous sont peu contrastés.
- **Reins factices** : illisibles sur ce scanner.
- **Coudes et bord externe des bras reconstruits** : hors du champ du scanner.
- Pancréas, aorte, artères et petites veines : segmentation **partielle**. Vésicule, duodénum et surrénales absents.
- Visage lissé et bassin neutralisé volontairement.
- Les volumes viennent d'une segmentation automatique que personne n'a relue médicalement.

## Tests

```bash
npm test
```

```bash
npm run test:browser
```

La seconde suite utilise une webcam **simulée** (photos animées). Voir [RAPPORT.md](RAPPORT.md).

## Sources et licences

- **Scanner** : Visible Human Project (homme), U.S. National Library of Medicine. Volume corps entier recousu, publié par NCI Imaging Data Commons, [doi:10.5281/zenodo.24544425](https://doi.org/10.5281/zenodo.24544425), **CC BY 4.0**. Modifié ici : recadré, déstrié, segmenté, maillé, lissé, complété aux bras.
- **Segmentation** : [TotalSegmentator](https://github.com/wasserth/TotalSegmentator), Apache 2.0. Wasserthal et al., *Radiology: Artificial Intelligence*, 2023, [doi:10.1148/ryai.230024](https://doi.org/10.1148/ryai.230024).
- **Mains** : [MediaPipe](https://ai.google.dev/edge/mediapipe), Apache 2.0. Les photos de test sont téléchargées depuis le dépôt de tests de MediaPipe et ne sont pas versionnées.
- **3D** : [Three.js](https://threejs.org), MIT. Polices Saira et Martian Mono, SIL OFL.
