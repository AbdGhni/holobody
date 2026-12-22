"""Labels -> maillages lissés/décimés (GLB brut), atlas de coupes (WebP/PNG) et body.json.

usage: python 04_export.py work_dir ../public/models
Repère de sortie : mètres, Y haut, Z avant, pieds à y=0, le patient nous fait face (sa gauche en +X).
"""
import sys, os, json
import numpy as np, nibabel as nib, trimesh, fast_simplification
from scipy import ndimage as ndi
from skimage.measure import marching_cubes
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from threading import Lock
from labels import T

W, OUT = sys.argv[1], sys.argv[2]; os.makedirs(f"{OUT}/slices", exist_ok=True)
names = {int(k): v for k, v in json.load(open(f"{W}/names.json")).items()}
li = nib.load(f"{W}/labels.nii.gz"); lab = np.asarray(li.dataobj).astype(np.uint8)
sk = nib.load(f"{W}/skin.nii.gz"); skin = np.asarray(sk.dataobj).astype(np.uint8)
sx, sy, sz = [float(abs(li.affine[i, i])) for i in range(3)]
q = np.argwhere(skin[::2, ::2, ::2]) * 2; feet = q[:, 2].min()
x0 = skin.shape[0] / 2; tors = q[(q[:, 2] > lab.shape[2] * .6)]; y0 = float(np.median(tors[:, 1]))
P = json.load(open(f"{W}/pad.json"))              # marge latérale ajoutée pour les bras reconstruits

def to_world(v):  # voxels labels -> mètres
    v = np.asarray(v, float); o = np.empty_like(v)
    o[:, 0] = -(v[:, 0] - x0) * sx; o[:, 1] = (v[:, 2] - feet) * sz; o[:, 2] = (v[:, 1] - y0) * sy
    return o / 1000

# finesse par type : (sigma, pas, triangles)
def spec(n, system, vol):
    if n == "skin": return 1.6, 3, 42000
    if n in ("brain", "heart", "liver", "colon", "stomach", "small_bowel"): return 1.6, 2, 9000
    if n == "skull": return 0.9, 2, 15000
    if n.startswith(("lung", )): return 1.6, 2, 5000
    if n.startswith("hip"): return 0.9, 2, 6000
    if n.startswith("rib"): return 0.8, 1, 1100
    if n == "costal_cartilages": return 1.0, 1, 3500
    if n.startswith("vertebrae") or n == "sacrum": return 0.8, 1, 1900 if n != "sacrum" else 3500
    if n.startswith(("hand", "foot")): return 0.7, 1, 8000
    if system == "muscle": return 2.2, 2, 2600
    if system == "os": return 0.9, 1, 3200
    return 1.3, 1, 2600 if vol > 20 else 1400

LOCK = Lock()  # fast_simplification garde un état global : jamais deux appels à la fois
def mesh(mask, sigma, step, tris, origin=(0, 0, 0)):
    m = np.pad(mask, 6).astype(np.float32)
    f = ndi.gaussian_filter(m, sigma)
    if step > 1: f = f[::step, ::step, ::step]
    lv = 0.5 if sigma > 1.2 and f.max() > .8 else 0.42
    if f.max() <= lv: return None
    v, t, _, _ = marching_cubes(f, lv)
    v = v * step - 6 + np.array(origin)
    v = to_world(v)
    if len(t) > tris:
        with LOCK: v, t = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), target_reduction=1 - tris / len(t), agg=4)
    g = trimesh.Trimesh(v, t, process=True)
    c = g.split(only_watertight=False)
    if len(c) > 1:
        a = max(len(k.faces) for k in c); g = trimesh.util.concatenate([k for k in c if len(k.faces) > max(20, a * .02)])
    trimesh.smoothing.filter_taubin(g, lamb=.5, nu=.53, iterations=8)
    # le passage voxels -> monde inverse l'orientation : on l'impose par le volume signé
    if g.volume < 0: g.invert()
    return g

objs = ndi.find_objects(lab); jobs = []; parts = []
for i, b in enumerate(objs, 1):
    if b is None: continue
    n = names[i]
    if n not in T: continue
    group, system = T[n]
    m = lab[b] == i; vol = m.sum() * sx * sy * sz / 1000
    jobs.append((i, n, group, system, b, vol))
def run(j):
    i, n, group, system, b, vol = j
    g = mesh(lab[b] == i, *spec(n, system, vol), origin=[a.start for a in b])
    return j, g
scene = trimesh.Scene()
with ThreadPoolExecutor(3) as ex: done = list(ex.map(run, jobs))
STEP = 8
for (i, n, group, system, b, vol), g in done:
    if g is None: print("vide", n); continue
    c = [float((a.start + a.stop) / 2) for a in b]
    parts.append(dict(id=n, group=group, system=system, label=i, ml=round(vol, 1), z=[b[2].start, b[2].stop]))
    scene.add_geometry(g, node_name=n, geom_name=n); _ = g.vertex_normals
# contrôle : chaque maillage doit occuper la place et le volume de son masque
bad = []
for (i, n, group, system, b, vol), g in done:
    if g is None: continue
    lo, hi = (b[2].start - feet) * sz / 1000, (b[2].stop - feet) * sz / 1000; dv = g.volume * 1e6 / vol
    if abs(g.bounds[0][1] - lo) > .02 or abs(g.bounds[1][1] - hi) > .02 or not .6 < dv < 1.5: bad.append(f"{n}: y {g.bounds[:, 1].round(3)} attendu {lo:.3f}-{hi:.3f}, volume ×{dv:.2f}")
print("écarts maillage/masque :", bad or "aucun")
if len(bad) > 6: sys.exit("maillages incohérents")
g = mesh(skin, *spec("skin", "peau", 0)); _ = g.vertex_normals
scene.add_geometry(g, node_name="skin", geom_name="skin"); parts.append(dict(id="skin", group="skin", system="peau"))
scene.export(f"{W}/body_raw.glb", include_normals=True)
print("pièces", len(parts), "triangles", sum(len(x.faces) for x in scene.geometry.values()))

# --- coupes axiales tous les 8 mm, en atlas 4×4 : CT (WebP) + groupes (PNG indexé) ---
src = f"{W}/ct.nii"; ct = np.asarray(nib.load(src).dataobj).astype(np.int16)
tr = f"{W}2/ct_trunk.nii"
if os.path.exists(tr):
    t = np.asarray(nib.load(tr).dataobj); ct = ct.copy(); ct[:, :, ct.shape[2] - t.shape[2]:] = t
groups = []
for p in parts:
    if p["group"] not in groups and p["id"] != "skin": groups.append(p["group"])
lut = np.zeros(256, np.uint8)
for p in parts:
    if "label" in p: lut[p["label"]] = groups.index(p["group"]) + 1
lab = lab[P:-P]; X, Y, Z = lab.shape; hw, hh = X, Y; ks = list(range(feet if feet > 0 else 0, Z, STEP)); N = 4
air = skin[P:-P] == 0
def win(a, k):
    a = np.where(ndi.binary_dilation(~air[:, :, k], iterations=3), a, -1024).astype(np.float32)
    return (np.clip((a + 350) / 900, 0, 1) ** .85 * 255).astype(np.uint8)
for s in range(0, len(ks), N * N):
    A = np.zeros((hh * N, hw * N), np.uint8); B = A.copy()
    for j, k in enumerate(ks[s:s + N * N]):
        r, c = divmod(j, N); sl = (slice(r * hh, (r + 1) * hh), slice(c * hw, (c + 1) * hw))
        A[sl] = win(ct[:, :, k], k).T[::-1, ::-1]; B[sl] = lut[lab[:, :, k]].T[::-1, ::-1]   # vue radiologique
    Image.fromarray(A).save(f"{OUT}/slices/ct_{s // (N * N):02d}.webp", quality=62, method=6)
    Image.fromarray(B).save(f"{OUT}/slices/id_{s // (N * N):02d}.png", optimize=True)
meta = dict(
    source="NLM Visible Human Project (homme), CT corps entier recousu, NCI Imaging Data Commons, CC BY 4.0", doi="10.5281/zenodo.24544425",
    height=round(float((Z - feet) * sz / 1000), 3), groups=groups, parts=parts,
    slices=dict(count=len(ks), first=int(ks[0]), step=STEP, mm=sz, w=hw, h=hh, grid=N,
                y0=float((ks[0] - feet) * sz / 1000), dy=STEP * sz / 1000,
                plane=dict(w=X * sx / 1000, h=Y * sy / 1000, x=float(to_world([[X / 2 + P, Y / 2, 0]])[0, 0]), z=float(to_world([[X / 2 + P, Y / 2, 0]])[0, 2]))))
json.dump(meta, open(f"{OUT}/body.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(meta["slices"], "taille Mo", sum(os.path.getsize(f"{OUT}/slices/{f}") for f in os.listdir(f"{OUT}/slices")) / 1e6)
