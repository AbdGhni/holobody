"""TotalSegmentator (tâche « total », 104+ structures, 1,5 mm) sur tête + tronc.

usage: python 02_segment.py work_dir [--device cpu|gpu]
Les poids sont téléchargés par TotalSegmentator (GitHub Releases) dans $TOTALSEG_HOME_DIR.
"""
import sys, os, argparse
import nibabel as nib, numpy as np

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("work"); ap.add_argument("--device", default="cpu")
    ap.add_argument("--part", type=int, default=0, help="n'exécuter qu'un des 5 modèles (1-5), 0 = tous")
    a = ap.parse_args()
    from totalsegmentator.python_api import totalsegmentator
    from totalsegmentator.map_to_binary import class_map, class_map_5_parts
    crop = f"{a.work}/ct_trunk.nii"
    if not os.path.exists(crop):
        im = nib.load(f"{a.work}/ct.nii")
        z0 = int(im.shape[2] * 0.46)  # sous le pubis ; jambes traitées par seuillage HU
        nib.save(im.slicer[:, :, z0:], crop)
    subset = None
    if a.part:
        key = ["organs", "vertebrae", "cardiac", "muscles", "ribs"][a.part - 1]
        subset = list(class_map_5_parts[f"class_map_part_{key}"].values())
    out = f"{a.work}/seg{'_' + str(a.part) if a.part else ''}.nii.gz"
    totalsegmentator(crop, out, ml=True, task="total", device=a.device,
                     roi_subset=subset, nr_thr_resamp=2, nr_thr_saving=1, force_split=True)
    s = np.asarray(nib.load(out).dataobj)
    ids, n = np.unique(s, return_counts=True)
    for i, c in zip(ids, n):
        if i: print(f"{class_map['total'][int(i)]:35s} {c * 0.9375**2 / 1000:9.1f} ml")
