"""Table des structures : identifiant TotalSegmentator -> (groupe, système). Les noms français sont dans src/anatomy.js."""
VERT = [f"L{i}" for i in range(5, 0, -1)] + [f"T{i}" for i in range(12, 0, -1)] + [f"C{i}" for i in range(7, 0, -1)]
T = {}
def put(system, group, *ids):
    for i in ids: T[i] = (group or i, system)
put("nerveux", None, "brain", "spinal_cord")
put("respiratoire", "lung_left", "lung_upper_lobe_left", "lung_lower_lobe_left")
put("respiratoire", "lung_right", "lung_upper_lobe_right", "lung_middle_lobe_right", "lung_lower_lobe_right")
put("respiratoire", None, "trachea")
put("cardio", "heart", "heart", "atrial_appendage_left")
put("cardio", None, "aorta")
put("cardio", "arteries", "brachiocephalic_trunk", "subclavian_artery_right", "subclavian_artery_left", "common_carotid_artery_right", "common_carotid_artery_left", "iliac_artery_left", "iliac_artery_right")
put("veineux", None, "pulmonary_vein", "superior_vena_cava", "inferior_vena_cava", "portal_vein_and_splenic_vein")
put("veineux", "veins", "brachiocephalic_vein_left", "brachiocephalic_vein_right", "iliac_vena_left", "iliac_vena_right")
put("digestif", None, "liver", "stomach", "gallbladder", "pancreas", "esophagus", "small_bowel", "duodenum", "colon")
put("lymphatique", None, "spleen")
# reins absents : indiscernables sur ce CT congelé, remplacés par des reins factices côté app
put("urinaire", None, "urinary_bladder", "prostate")
put("endocrinien", None, "thyroid_gland")
put("endocrinien", "adrenal", "adrenal_gland_right", "adrenal_gland_left")
put("os", "skull", "skull")
put("os", "spine_cervical", *[f"vertebrae_C{i}" for i in range(1, 8)])
put("os", "spine_thoracic", *[f"vertebrae_T{i}" for i in range(1, 13)])
put("os", "spine_lumbar", *[f"vertebrae_L{i}" for i in range(1, 6)])
put("os", "sacrum", "sacrum", "vertebrae_S1")
put("os", "ribs", *[f"rib_{s}_{i}" for s in ("left", "right") for i in range(1, 13)], "costal_cartilages")
put("os", None, "sternum")
for s in ("left", "right"):
    put("os", f"shoulder_{s}", f"scapula_{s}", f"clavicula_{s}")
    put("os", f"hip_{s}", f"hip_{s}")
    put("os", f"arm_{s}", f"humerus_{s}", f"forearm_{s}", f"hand_{s}")
    put("os", f"leg_{s}", f"femur_{s}", f"lowerleg_{s}", f"foot_{s}")
    put("muscle", "gluteus", f"gluteus_maximus_{s}", f"gluteus_medius_{s}", f"gluteus_minimus_{s}")
    put("muscle", "autochthon", f"autochthon_{s}")
    put("muscle", "iliopsoas", f"iliopsoas_{s}")
EXTRA = [f"{a}_{s}" for s in ("left", "right") for a in ("forearm", "hand", "lowerleg", "foot")]
