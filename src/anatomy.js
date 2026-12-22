// Systèmes anatomiques : couleur néon et priorité de sélection (petit = prioritaire).
export const SYSTEMS = {
  nerveux:       { label: 'Système nerveux',       color: 0xd98bff, pick: 0 },
  respiratoire:  { label: 'Système respiratoire',  color: 0x3fd9ff, pick: 1 },
  cardio:        { label: 'Système cardiovasculaire', color: 0xff4d5e, pick: 0 },
  veineux:       { label: 'Système veineux',       color: 0x5a78ff, pick: 1 },
  digestif:      { label: 'Système digestif',      color: 0xffa23f, pick: 0 },
  urinaire:      { label: 'Système urinaire',      color: 0xb6f23f, pick: 0 },
  lymphatique:   { label: 'Système lymphatique',   color: 0xff6fb5, pick: 0 },
  endocrinien:   { label: 'Système endocrinien',   color: 0x4dffb0, pick: 0 },
  os:            { label: 'Squelette',             color: 0xa9d8ff, pick: 3 },
  muscle:        { label: 'Muscles',               color: 0xff7a59, pick: 4 },
  peau:          { label: 'Silhouette',            color: 0x37c8ff, pick: 9 },
};

// Groupes sélectionnables : [nom, fonction en une phrase]
export const GROUPS = {
  brain: ['Cerveau', 'Traite les informations des sens, commande le mouvement et porte la mémoire.'],
  spinal_cord: ['Moelle épinière', 'Relie le cerveau au reste du corps à l\'intérieur de la colonne vertébrale.'],
  lung_left: ['Poumon gauche', 'Deux lobes. Plus petit que le droit, car il laisse la place au cœur.'],
  lung_right: ['Poumon droit', 'Trois lobes. L\'oxygène y passe de l\'air vers le sang.'],
  trachea: ['Trachée', 'Conduit l\'air du larynx vers les deux bronches principales.'],
  heart: ['Cœur', 'Propulse environ cinq litres de sang par minute au repos.'],
  aorta: ['Aorte', 'La plus grosse artère : elle distribue le sang oxygéné à tout le corps.'],
  arteries: ['Grosses artères', 'Branches de l\'aorte vers la tête, les bras et le bassin.'],
  pulmonary_vein: ['Veines pulmonaires', 'Ramènent le sang oxygéné des poumons vers le cœur.'],
  superior_vena_cava: ['Veine cave supérieure', 'Ramène au cœur le sang de la tête et des bras.'],
  inferior_vena_cava: ['Veine cave inférieure', 'Ramène au cœur le sang de l\'abdomen et des jambes.'],
  portal_vein_and_splenic_vein: ['Veine porte', 'Amène au foie le sang chargé des nutriments de l\'intestin.'],
  veins: ['Grosses veines', 'Collectent le sang des bras, du cou et du bassin.'],
  liver: ['Foie', 'Filtre le sang, stocke l\'énergie et fabrique la bile.'],
  stomach: ['Estomac', 'Brasse les aliments et commence à digérer les protéines.'],
  gallbladder: ['Vésicule biliaire', 'Stocke la bile entre les repas.'],
  pancreas: ['Pancréas', 'Produit des enzymes digestives et l\'insuline.'],
  esophagus: ['Œsophage', 'Pousse les aliments de la gorge vers l\'estomac.'],
  small_bowel: ['Intestin grêle', 'Absorbe l\'essentiel des nutriments sur plusieurs mètres.'],
  duodenum: ['Duodénum', 'Premier segment de l\'intestin grêle, où arrivent la bile et le suc pancréatique.'],
  colon: ['Côlon', 'Récupère l\'eau et abrite la majeure partie du microbiote.'],
  spleen: ['Rate', 'Filtre le sang et participe aux défenses immunitaires.'],
  kidney_left: ['Rein gauche', 'Filtre le sang et produit l\'urine.'],
  kidney_right: ['Rein droit', 'Filtre le sang. Situé un peu plus bas que le gauche, sous le foie.'],
  urinary_bladder: ['Vessie', 'Stocke l\'urine avant son évacuation.'],
  prostate: ['Prostate', 'Glande située sous la vessie, elle entoure l\'urètre.'],
  thyroid_gland: ['Thyroïde', 'Règle la vitesse du métabolisme.'],
  adrenal: ['Surrénales', 'Sécrètent l\'adrénaline et le cortisol.'],
  skull: ['Crâne', 'Protège le cerveau et porte les organes des sens.'],
  spine_cervical: ['Vertèbres cervicales', 'Sept vertèbres très mobiles qui portent la tête.'],
  spine_thoracic: ['Vertèbres thoraciques', 'Douze vertèbres sur lesquelles s\'articulent les côtes.'],
  spine_lumbar: ['Vertèbres lombaires', 'Cinq vertèbres massives qui supportent le poids du tronc.'],
  sacrum: ['Sacrum', 'Vertèbres soudées qui relient la colonne au bassin.'],
  ribs: ['Cage thoracique', 'Douze paires de côtes : elles protègent le thorax et s\'écartent à l\'inspiration.'],
  sternum: ['Sternum', 'Os plat qui ferme la cage thoracique à l\'avant.'],
  shoulder_left: ['Épaule gauche', 'Omoplate et clavicule : l\'articulation la plus mobile du corps.'],
  shoulder_right: ['Épaule droite', 'Omoplate et clavicule : l\'articulation la plus mobile du corps.'],
  hip_left: ['Os iliaque gauche', 'Transmet le poids du tronc à la jambe.'],
  hip_right: ['Os iliaque droit', 'Transmet le poids du tronc à la jambe.'],
  arm_left: ['Bras gauche', 'Humérus, radius, cubitus et os de la main.'],
  arm_right: ['Bras droit', 'Humérus, radius, cubitus et os de la main.'],
  leg_left: ['Jambe gauche', 'Fémur, tibia, fibula, rotule et os du pied.'],
  leg_right: ['Jambe droite', 'Fémur, tibia, fibula, rotule et os du pied.'],
  gluteus: ['Muscles fessiers', 'Redressent le bassin et stabilisent la marche.'],
  autochthon: ['Muscles profonds du dos', 'Maintiennent la colonne droite.'],
  iliopsoas: ['Muscles ilio-psoas', 'Fléchissent la hanche à chaque pas.'],
  skin: ['Silhouette', ''],
};

// Limites connues de la segmentation de ce scanner (corps congelé, stries). Affichées dans le panneau.
const partial = 'Segmentation partielle : le volume réel est plus grand.';
export const NOTES = {
  pancreas: partial, aorta: partial, arteries: partial, veins: partial, portal_vein_and_splenic_vein: partial, pulmonary_vein: partial,
  arm_left: 'Coude hors du champ du scanner : raccord reconstruit.', arm_right: 'Coude hors du champ du scanner : raccord reconstruit.',
};
export const KIDNEY_NOTE = 'Organe factice : les reins ne sont pas lisibles sur ce scanner. Ni volume ni coupe.';

// Nuances à l'intérieur d'un système, pour distinguer les organes voisins.
export const TINT = {
  liver: 0xff6a3d, stomach: 0xffc24a, colon: 0xf09030, small_bowel: 0xffa988, pancreas: 0xffe06b, esophagus: 0xffb37a, gallbladder: 0x9be04a,
  heart: 0xff3348, prostate: 0x7fe3a0, lung_left: 0x35c4f5, lung_right: 0x35c4f5, trachea: 0x7deaff, spinal_cord: 0xb678ff,
};
