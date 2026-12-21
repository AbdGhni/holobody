"""Atténue les stries horizontales (épaules/bras hors champ) et recale les tissus mous gelés.

usage: python -I 01b_destreak.py ct_trunk.nii sortie.nii
Filtre médian + gaussien en Y et Z (perpendiculaire aux stries), appliqué aux seuls tissus mous ;
os et air sont conservés. +45 HU sur les tissus mous : la glace abaisse leur densité (foie ~ -12 HU ici).
"""
import sys
import numpy as np, nibabel as nib
from scipy import ndimage as ndi

im = nib.load(sys.argv[1]); v = np.asarray(im.dataobj).astype(np.float32)
clip = np.clip(v, -250, 250)
s = ndi.median_filter(clip, size=(1, 3, 5))
s = ndi.gaussian_filter(s, (0.7, 1.6, 2.0))
bone = ndi.gaussian_filter((ndi.gaussian_filter(v, 0.8) > 260).astype(np.float32), 0.8)
air = ndi.gaussian_filter((ndi.gaussian_filter(v, 0.8) < -280).astype(np.float32), 0.8)
w = np.clip(1 - 1.5 * np.maximum(bone, air), 0, 1)
out = v * (1 - w) + (s + 45) * w
nib.save(nib.Nifti1Image(np.round(out).astype(np.int16), im.affine), sys.argv[2])
print("ok", out.shape)
