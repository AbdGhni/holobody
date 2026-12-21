"""DICOM multi-frame (Enhanced CT, IDC) -> NIfTI RAS, recadré sur le corps.

usage: python -I 01_dicom_to_nifti.py ct.dcm out_dir
"""
import sys, os
import numpy as np, pydicom, nibabel as nib
from scipy import ndimage as ndi

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
ds = pydicom.dcmread(src)
sh = ds.SharedFunctionalGroupsSequence[0]
pf = ds.PerFrameFunctionalGroupsSequence

def find(name, frame=0):
    g = getattr(pf[frame], name, None) or getattr(sh, name, None)
    return g[0]

row_sp, col_sp = map(float, find("PixelMeasuresSequence").PixelSpacing)
iop = np.array(find("PlaneOrientationSequence").ImageOrientationPatient, float)
pos = np.array([find("PlanePositionSequence", i).ImagePositionPatient for i in range(len(pf))], float)
tr = find("PixelValueTransformationSequence")
order = np.argsort(pos[:, 2])
pos = pos[order]
dz = np.diff(pos[:, 2])
print("shape", ds.NumberOfFrames, ds.Rows, ds.Columns, "sp", row_sp, col_sp, "dz", dz.min(), dz.max(), "iop", iop)
assert np.allclose(iop, [1, 0, 0, 0, 1, 0], atol=1e-3), "orientation inattendue"
vol = ds.pixel_array[order]
slope, inter = float(tr.RescaleSlope), float(tr.RescaleIntercept)
vol = np.round(vol * np.float32(slope) + np.float32(inter)).astype(np.int16)  # z,y,x (LPS)
print("HU", vol.min(), vol.max(), [int(np.percentile(vol[::8, ::4, ::4], p)) for p in (1, 25, 50, 75, 99)])

# corps = plus grande composante > -300 HU (retire la table et l'air)
small = vol[::4, ::4, ::4] > -300
small = ndi.binary_opening(small, iterations=1)
lab, n = ndi.label(small)
big = lab == (np.argmax(np.bincount(lab.ravel())[1:]) + 1)
s = [slice(max(0, a.start * 4 - 8), a.stop * 4 + 8) for a in ndi.find_objects(big.astype(int))[0]]
print("bbox corps (z,y,x)", s)
o = pos[s[0].start] + np.array([s[2].start * col_sp, s[1].start * row_sp, 0])
v = vol[tuple(s)].transpose(2, 1, 0)[::-1, ::-1]  # -> x,y,z RAS
aff = np.diag([col_sp, row_sp, float(np.median(dz)), 1])
aff[:3, 3] = [-(o[0] + (v.shape[0] - 1) * col_sp), -(o[1] + (v.shape[1] - 1) * row_sp), o[2]]
nib.save(nib.Nifti1Image(np.ascontiguousarray(v), aff), f"{out}/ct.nii")
print("saved", v.shape, aff.tolist())
