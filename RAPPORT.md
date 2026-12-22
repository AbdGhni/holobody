# Rapport HoloBody

## Fait et vérifié

Vérifié dans Chromium avec un rendu logiciel, captures à l'appui.

| Étape | Résultat |
|---|---|
| 1. Prototype | Organes factices, rotation, zoom. Ils servent maintenant de repli si les maillages ne chargent pas (testé). |
| 2. Hologramme | Néon, bloom, particules, assemblage des pieds à la tête, scan périodique, socle. |
| 3. Gestes | Pincer, écarter, pointer, plus un zoom à deux pincements. Voir le tableau ci-dessous pour ce qui est réellement testé. |
| 4. Vrai scanner | Visible Human Project, corps entier, CC BY 4.0. Segmenté avec TotalSegmentator 1,5 mm. 117 pièces, 1,8 Mo. |
| 5. Panneau | Nom, fonction, volume, dimensions, coupe défilante avec l'organe coloré, et la même coupe posée dans l'hologramme. |
| 6. Finitions | Résolution adaptative, README, `VIDEO.md`, démo automatique de 20 s (touche D), affichage mobile. |

### Niveau de test des gestes

| Geste | Logique (mains synthétiques) | Vraie chaîne MediaPipe, webcam simulée par des photos | Vraie webcam |
|---|---|---|---|
| Pointer pour sélectionner | Oui | Oui | **Non** |
| Écarter pour éclater | Oui | Oui | **Non** |
| Pincer pour tourner | Oui | **Non** (pas de photo de pincement) | **Non** |
| Deux pincements pour zoomer | Oui | **Non** | **Non** |

## Non fait, ou incomplet

- **60 fps : non mesuré.** Il n'y a pas de GPU ici. Le calcul par image hors dessin prend 0,02 ms et la visée 0,08 ms, pour environ 135 appels de dessin. La cadence dépendra donc de ta carte graphique.
- **Reins factices.** Ils sont illisibles sur ce scanner (corps congelé). Le panneau le dit.
- **Coudes et bord des bras reconstruits.** Ils sont hors du champ du scanner. Le panneau le dit.
- **Segmentation partielle** : pancréas (14 mL, bien moins qu'un pancréas adulte), aorte, artères, petites veines. **Absents** : vésicule, duodénum, surrénales.
- **Aucune relecture médicale.** Les volumes sont ceux d'une segmentation automatique.
- **Pas de mise en ligne**, et pas de licence choisie pour ton propre code.
- Deux maillages (fémur droit, avant-bras gauche) gardent un petit fragment qui dépasse de 3 à 5 cm.

## À tester par toi

1. `npm install`, puis `npm run dev`, dans Chrome ou Edge avec ta webcam.
2. **Pincer** : c'est le geste le moins testé. S'il s'accroche mal ou trop vite, règle `pinchOn` et `pinchOff` dans `TUNE`, en haut de `src/gestures.js`.
3. **Pointer** : 0,75 s de maintien, est-ce trop long ou trop court ? Réglage `dwell`, au même endroit.
4. **Écarter** : l'amplitude est-elle confortable assis ? Réglage `spreadRange`.
5. **Cadence** : ouvre `http://localhost:5173/?stats`. Vise 60 i/s et une échelle proche de 1,00, caméra allumée.
6. Safari, Firefox et un vrai téléphone : non testés.
7. Répète la vidéo avec `VIDEO.md`.

## À savoir avant de publier

- Le corps est celui d'une vraie personne qui a fait don de son corps à la science. J'ai lissé son visage et neutralisé le bassin.
- Garde la mention « démo, pas un outil de diagnostic » et la source CC BY 4.0 (déjà affichées dans l'app). La touche H masque la source : mets-la alors dans la description de la vidéo.
- Les choix faits sans toi sont dans `DECISIONS.md`.
