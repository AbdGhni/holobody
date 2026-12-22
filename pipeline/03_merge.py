"""Fusionne les segmentations, extrait os des membres et silhouette par seuillage HU, nettoie.

usage: python 03_merge.py work_dir      (attend ct.nii, seg_1..5.nii.gz, et work2/ = version déstriée si présente)
sortie : labels.nii.gz (corps entier), skin.nii.gz, names.json
"""
import sys, os, json
import numpy as np, nibabel as nib
from scipy import ndimage as ndi
import cc3d
from totalsegmentator.map_to_binary import class_map
from labels import T, EXTRA

W = sys.argv[1]; W2 = W + "2"
CM = class_map["total"]; ID = {v: k for k, v in CM.items()}
im = nib.load(f"{W}/ct.nii"); ct = np.asarray(im.dataobj); X, Y, Z = ct.shape
z0 = int(Z * 0.46)

def largest(m, keep=1, minv=0):
    cc = cc3d.connected_components(m, connectivity=6)
    c = cc3d.statistics(cc)["voxel_counts"].astype(np.int64); c[0] = 0
    ok = np.zeros(len(c), bool); ids = np.argsort(c)[::-1][:keep]; ok[ids] = c[ids] > minv; ok[0] = False
    return ok[cc]

def dil(m, r):  # dilatation rapide, limitée à la boîte englobante
    q = [np.where(m.any(tuple(j for j in range(3) if j != i)))[0] for i in range(3)]
    if not len(q[0]): return m.copy()
    b = tuple(slice(max(0, k[0] - r - 1), k[-1] + r + 2) for k in q)
    o = np.zeros_like(m); o[b] = ndi.maximum_filter(m[b].view(np.uint8), 2 * r + 1).astype(bool); return o

lab = np.zeros(ct.shape, np.uint8); stats = {}
def load(p, w): return np.asarray(nib.load(f"{w}/seg_{p}.nii.gz").dataobj).astype(np.uint8)
use = {1: W2, 3: W2, 2: W, 4: W, 5: W}
for p in (4, 3, 1, 2, 5):  # les derniers écrasent les premiers : os par-dessus muscles
    w = use[p] if os.path.exists(f"{use[p]}/seg_{p}.nii.gz") else W
    s = load(p, w)
    boxes = ndi.find_objects(s)
    for i, b in enumerate(boxes, 1):
        n = CM.get(i)
        if b is None or n not in T: continue
        b = tuple(slice(max(0, a.start - 2), a.stop + 2) for a in b)
        m = s[b] == i
        multi = n in ("small_bowel", "colon", "costal_cartilages")
        m = largest(m, 4 if multi else 1, 400)
        if m.sum() * 0.88 / 1000 < 1.2: print("  ignoré (fragment)", n); continue
        lab[..., z0:][b][m] = i
    print("part", p, w)

# --- silhouette ---
body = ct > -300
if os.path.exists(f"{W2}/ct_trunk.nii"):                 # tronc : version déstriée, sinon les stries creusent le corps
    body[:, :, z0:] = np.asarray(nib.load(f"{W2}/ct_trunk.nii").dataobj) > -300
body = ndi.binary_opening(body, iterations=2)
h1 = int(Z * .9)                                         # sous la tête (oreilles) : efface les fils scotchés (≤ 6 px)
body[:, :, :h1] = ndi.maximum_filter(ndi.minimum_filter(body[:, :, :h1].view(np.uint8), 7), 7).astype(bool)
body = largest(body, 1)                                 # corps seul : retire cales, table et câbles
soft = np.stack([ndi.binary_fill_holes(body[:, :, k]) for k in range(Z)], 2)

# --- os des membres : contraste local, insensible au voile brillant du bord de champ ---
xc = X // 2                                              # RAS : x croît vers la droite du patient
TR = np.zeros(256, bool)
for n in T:
    if n in ID and T[n][1] == "os" and not n.startswith(("humerus", "femur")): TR[ID[n]] = True
hipz = int(np.median([np.where((lab == ID[f"femur_{s}"]).any((0, 1)))[0].max() for s in ("left", "right")]))
names = {k: v for k, v in CM.items()}; nid = 120; KNEE = None; ANKLE = int(Z * 0.075)
zz = np.arange(Z)[None, None]; cut = {}
for s in ("left", "right"):
    H = slice(xc, X) if s == "right" else slice(0, xc)
    L = lab[H]; F = ID[f"femur_{s}"]; U = ID[f"humerus_{s}"]
    f = np.clip(ct[H], -200, 1500).astype(np.float32)
    bone = (f > 330) & soft[H]; f -= ndi.gaussian_filter(f, (14, 14, 5)); bone &= f > 210
    del f
    zl = int(Z * .585)                                   # jambes et mains : pas de voile, seuil direct (os spongieux inclus)
    g = ndi.gaussian_filter(ct[H][:, :, :zl].astype(np.float32), .8) > 190
    bone[:, :, :zl] = ndi.binary_closing(g & soft[H][:, :, :zl], iterations=3); del g
    trunk = TR[L]; fem = L == F; hum = L == U
    bone &= ~dil(trunk, 3)
    bone = ndi.binary_closing(bone, iterations=2)
    for k in range(Z): bone[:, :, k] = ndi.binary_fill_holes(bone[:, :, k])
    if KNEE is None:                                     # interligne du genou = minimum local de surface osseuse
        z1, z2 = int(Z * .285), int(Z * .305); KNEE = z1 + int(np.argmin(bone[:, :, z1:z2].sum((0, 1))))
        print("hanche", hipz, "genou", KNEE)
    he = int(np.where(hum.any((0, 1)))[0].min())         # coude
    near = dil(fem, 3)
    leg = largest((bone & (zz < z0 + 40)) | (bone & near), 14, 700)
    up = zz > KNEE; ft = zz < ANKLE
    L[leg & up & (near | (zz < z0 + 40)) & ~trunk] = F
    for part, sel in (("lowerleg", ~up & ~ft), ("foot", ft)):
        names[nid] = f"{part}_{s}"; m = leg & sel & (L == 0); L[m] = nid; print(names[nid], int(m.sum())); nid += 1
    arm = bone & (zz > z0 + 5) & (zz < he + 45) & ~dil(L == F, 5) & ~dil(hum, 2) & ~dil(trunk, 5)
    arm = largest(arm, 40, 200)
    wrist = int(he - 0.128 * Z)                          # avant-bras ~ 24 cm
    for part, sel in (("forearm", zz >= wrist), ("hand", zz < wrist)):
        names[nid] = f"{part}_{s}"; m = arm & sel & (L == 0); L[m] = nid; print(names[nid], int(m.sum()), "coude", he, "poignet", wrist); nid += 1
    # coude hors du champ du scanner : on retire le voile et tout ce qui touche le bord
    fa = [k for k, v in names.items() if v == f"forearm_{s}"][0]
    m = L == fa; band = m[-9:] if s == "right" else m[:9]
    cutz = np.where(band.any((0, 1)))[0]; cut[s] = (int(cutz.min()) - 4 if len(cutz) else he, he)
    m[:, :, :cut[s][0]] = False; L[m] = 0
    h = L == U; h[:, :, he + 26:] = False; L[h] = 0; cut[s] = (cut[s][0], he + 26); print("coude reconstruit", s, cut[s])
    del bone, trunk, fem, hum, near, leg, arm, m, h

# --- bras tronqués par le champ du scanner : complétés par un disque centré sur l'os (RECONSTRUCTION) ---
P = 70
skin = np.pad(soft, ((P, P), (0, 0), (0, 0))); lab = np.pad(lab, ((P, P), (0, 0), (0, 0)))

def tube(pts, radii, value):                             # tube interpolé le long d'une courbe de Bézier
    pts = np.array(pts, float); t = np.linspace(0, 1, 90)[:, None]
    c = (1 - t) ** 2 * pts[0] + 2 * t * (1 - t) * pts[1] + t ** 2 * pts[2]
    r = np.interp(t[:, 0], [0, .5, .85, 1], radii)
    lo = np.floor(c.min(0) - max(radii) - 2).astype(int); hi = np.ceil(c.max(0) + max(radii) + 3).astype(int)
    lo = np.maximum(lo, 0); hi = np.minimum(hi, lab.shape); g = np.stack(np.meshgrid(*[np.arange(a, b) for a, b in zip(lo, hi)], indexing="ij"), -1)
    m = np.zeros(g.shape[:3], bool)
    for q, k in zip(c, r): m |= ((g - q) ** 2).sum(-1) < k * k
    v = lab[tuple(slice(a, b) for a, b in zip(lo, hi))]; v[m & (v == 0)] = value

def centers(m, z1, z2):                                  # axe moyen (x, y) ajusté linéairement en z
    q = [(k, *np.argwhere(m[:, :, k]).mean(0)) for k in range(z1, z2) if m[:, :, k].sum() > 12]; q = np.array(q)
    fx, fy = np.polyfit(q[:, 0], q[:, 1], 1), np.polyfit(q[:, 0], q[:, 2], 1); return lambda z: np.array([np.polyval(fx, z), np.polyval(fy, z), z])
for s in ("left", "right"):
    lo, hi = cut[s]; U = ID[f"humerus_{s}"]; fa = [k for k, v in names.items() if v == f"forearm_{s}"][0]
    hum = centers(lab == U, hi, hi + 110); fore = lab == fa
    ze = (lo + hi) / 2 + 4; elbow = (hum(ze) + centers(fore, lo - 70, lo)(ze)) / 2
    tube([hum(hi + 3), hum((hi + ze) / 2), elbow + [0, 0, 12]], [12, 12, 20, 21], U)
    cc = cc3d.connected_components(fore[:, :, lo - 8:lo - 1]); st = cc3d.statistics(cc); order = np.argsort(st["voxel_counts"][1:])[::-1][:2] + 1
    for i, o in enumerate(order):
        a = np.array(st["centroids"][o]) + [0, 0, lo - 8]; e = elbow + [0, (a[1] - elbow[1]) * .25 + (6 if i else -6), -14]
        tube([a, (a + e) / 2 + (hum(ze) - hum(ze + 30)) * .0, e], [9, 10, 14, 16], fa)
yy2, xx2 = np.meshgrid(np.arange(Y), np.arange(X + 2 * P))
bx = slice(None)
for s in ("left", "right"):
    armb = np.isin(lab, [ID[f"humerus_{s}"]] + [k for k, v in names.items() if v == f"forearm_{s}"])
    k0, k1 = cut[s][0] - 40, int(Z * .855); edge = X + P - 1 if s == "right" else P
    ks = np.arange(k0, k1); sg = 1 if s == "right" else -1; bone_x, yc, ry = [np.full(len(ks), np.nan) for _ in range(3)]
    for j, k in enumerate(ks):
        q = np.where(armb[:, :, k])[0]
        if len(q) > 12: bone_x[j] = q.mean()
        col = soft[:, :, k]; rim = col[-16:-7].sum(0) > 4 if s == "right" else col[7:16].sum(0) > 4
        l, n = ndi.label(rim)
        if n:
            yy = np.where(l == np.argmax(np.bincount(l.ravel())[1:]) + 1)[0]
            if len(yy) > 10: yc[j], ry[j] = (yy[0] + yy[-1]) / 2, (yy[-1] - yy[0] + 1) / 2
    fill = lambda v: np.interp(ks, ks[~np.isnan(v)], v[~np.isnan(v)])
    g = lambda v, m=21, sm=10: ndi.gaussian_filter1d(ndi.median_filter(v, m), sm)
    bone_x, yc = g(fill(bone_x)), g(fill(yc)); ry = g(np.nan_to_num(ry)); lim = edge - 8 * sg
    reach = np.maximum(0, (bone_x - lim) * sg + 40) * np.clip(ry / 25, 0, 1); reach = ndi.gaussian_filter1d(reach, 8)
    print("bras complété", s, int((ry > 8).sum()), "coupes, ajout max mm", round(float(reach.max()) * .94))
    for z, c, h, w in zip(ks, yc, ry, reach):            # demi-ellipse posée sur la section visible au bord du champ
        if h < 6 or w < 2: continue
        dx = (xx2 - lim) * sg; skin[:, :, z] |= (dx >= 0) & ((dx / w) ** 2 + ((yy2 - c) / h) ** 2 < 1)
    side = (slice(X + P - 60, None) if s == "right" else slice(0, P + 60), slice(None), slice(k0 - 30, k1 + 40))
    q = ndi.gaussian_filter(skin[side].astype(np.float32), (6, 5, 9)) > .5
    w = np.zeros(q.shape, bool); w[(slice(14, None) if s == "right" else slice(0, -14)), :, 14:-14] = True
    skin[side] = np.where(w, q, skin[side])

# --- bassin neutralisé (silhouette de démonstration) : on aplanit l'avant entre les cuisses ---
hz = [np.where((lab == ID[f"hip_{s}"]).any((0, 1)))[0].min() for s in ("left", "right")]; pub = int(min(hz)); mid = xc + P
for z in range(pub - 170, pub + 30):
    sl = skin[:, :, z]; half = 74
    def front(x):
        q = np.where(sl[x])[0]; return q.max() if len(q) else None
    a, b = front(mid - half), front(mid + half)
    if a is None or b is None: continue
    for x in range(mid - half, mid + half + 1):
        t = (x - mid) / half; lim = (a * (1 - t) + b * (1 + t)) / 2
        if z < pub + 5: lim -= 26 * (1 - t * t)          # creux naturel entre les cuisses
        sl[x, int(lim):] = False
box = (slice(mid - 95, mid + 96), slice(None), slice(pub - 190, pub + 34))
f = skin[box].astype(np.float32); w = np.zeros_like(f); w[12:-12, :, 12:-4] = 1; w = ndi.gaussian_filter(w, 5)
skin[box] = (ndi.gaussian_filter(f, 7) * w + f * (1 - w)) > .5

# --- visage volontairement lissé : le donneur ne doit pas être reconnaissable ---
hd = int(Z * .855); H = skin[:, :, hd:].astype(np.float32); yb = np.median(np.argwhere(H[:, :, 60::9])[:, 1])
w = 1 / (1 + np.exp(-(np.arange(Y) - yb - 8) / 5))[None, :, None] * np.clip(np.arange(H.shape[2]) / 25, 0, 1)[None, None]
skin[:, :, hd:] = (ndi.gaussian_filter(H, 8) * w + ndi.gaussian_filter(H, 1.5) * (1 - w)) > .5
skin = largest(skin, 1)

aff = im.affine.copy(); aff[0, 3] -= P * aff[0, 0]
nib.save(nib.Nifti1Image(lab, aff), f"{W}/labels.nii.gz"); nib.save(nib.Nifti1Image(skin.astype(np.uint8), aff), f"{W}/skin.nii.gz")
json.dump({int(k): v for k, v in names.items()}, open(f"{W}/names.json", "w")); json.dump(P, open(f"{W}/pad.json", "w"))
for i, c in enumerate(np.bincount(lab.ravel()[lab.ravel() > 0])):
    if i and c: print(f"{names[i]:32s}{c * 0.8789 / 1000:9.1f} ml")
