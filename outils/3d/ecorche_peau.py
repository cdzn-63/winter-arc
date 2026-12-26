"""Habille le corps sorti d'ecorche.py : sens des fibres, tendons blancs, bords des muscles. forme.npz -> brut.npz"""
import os, re, tempfile, numpy as np
from scipy.sparse import coo_matrix, diags, csc_matrix
from scipy.sparse.linalg import splu
V = lambda *a: np.array(a, float); TMP = os.environ.get('SORTIE', tempfile.gettempdir()); d = np.load(TMP + '/forme.npz')
P, N, I, lab, ao, W, piece, noms, vu = [d[k] for k in ('P', 'N', 'I', 'lab', 'ao', 'W', 'piece', 'noms', 'vu')]; n = len(P); SH, u0, w0, EL, WR = [d[k] for k in ('S0', 'u0', 'w0', 'EL', 'WR')]
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ecorche.py')).read(); NOMS = eval(re.search(r"NOMS = (\[.*?\])", src, re.S)[1]); ID = {k: i for i, k in enumerate(NOMS)}
def sst(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
nz = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-15); est = lambda *k: np.isin(lab, [ID[q] for q in k]); pc = lambda r: np.array([bool(re.search(r, m)) for m in noms])[piece]
Q = np.c_[np.abs(P[:, 0]), P[:, 1:]]; x, y, z = Q.T; sg = np.sign(P[:, 0]); sg[sg == 0] = 1
E = np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); M = coo_matrix((np.ones(2 * len(E)), np.vstack([E, E[:, ::-1]]).T), shape=(n, n)).tocsr(); M.data[:] = 1; Sm = diags(1 / np.maximum(np.asarray(M.sum(1)).ravel(), 1)) @ M

# ---------- sens des fibres : vers un point d'attache, une direction fixe, ou le long du muscle ----------
A, B, C = P[I[:, 0]], P[I[:, 1]], P[I[:, 2]]; f = np.cross(B - A, C - A); ar = np.linalg.norm(f, axis=1) + 1e-14; nf = f / ar[:, None]
gr = np.stack([np.cross(nf, C - B), np.cross(nf, A - C), np.cross(nf, B - A)], 1) / ar[:, None, None]   # gradient des 3 fonctions de base
def resout(cible, w, fixe=None):   # fonction dont le gradient colle a la cible sur chaque triangle
    k = np.repeat(I, 3, 0).ravel() if False else None; r = np.repeat(np.arange(3), 3); c = np.tile(np.arange(3), 3); K = np.einsum('tid,tjd->tij', gr, gr) * w[:, None, None]
    L = coo_matrix((K[:, r, c].ravel(), (I[:, r].ravel(), I[:, c].ravel())), shape=(n, n)).tocsc(); b = np.zeros(n); g = np.einsum('tid,td->ti', gr, cible) * w[:, None]
    for i in range(3): np.add.at(b, I[:, i], g[:, i])
    e = np.full(n, 1e-9 * np.median(w) / np.median(ar) + 1e-7)
    if fixe is not None: m, v = fixe; e[m] += 1e4; b[m] += 1e4 * v[m]
    return splu(L + diags(e).tocsc(), permc_spec='MMD_AT_PLUS_A', options=dict(SymmetricMode=True)).solve(b)
long_ = np.zeros(n); bas = np.zeros(n, bool); hau = np.zeros(n, bool)
for k in np.unique(piece):   # avancement 0-1 le long de chaque muscle
    m = np.where(piece == k)[0]; q = Q[m] - Q[m].mean(0); a = np.linalg.svd(q[::max(1, len(m) // 800)], full_matrices=False)[2][0]; a = a * (1 if a[1] < 0 else -1); t = q @ a; lo, hi = np.percentile(t, [2, 98]); bas[m] = t < lo; hau[m] = t > hi; long_[m] = np.clip((t - lo) / (hi - lo + 1e-9), 0, 1)
u = resout(np.zeros((len(I), 3)), ar, (bas | hau, hau * 1.)); du = np.einsum('ti,tid->td', u[I], gr)
POINTS = {'pec-haut': (.165, 1.395, .03), 'pectoraux': (.165, 1.395, .03), 'dorsaux': (.150, 1.41, 0), 'trapezes-haut': (.155, 1.475, -.03), 'trapezes': (.125, 1.445, -.07), 'epaule-avant': SH + u0 * .15, 'epaule-cote': SH + u0 * .15, 'epaule-arriere': SH + u0 * .15,
          'moyen-fessier': (.145, .92, -.01), 'rotateurs': (.180, 1.435, -.03), 'dentele': (.125, 1.33, -.10)}
SENS = {'fessiers': (.78, -.60, .1), 'obliques': (-.42, -.80, .45), 'abdos': (0, -1, 0), 'cou': None}
l0 = lab[I[:, 0]]; cen = (A + B + C) / 3; s0 = np.where(cen[:, 0] < 0, -1., 1.); D = nz(du)
for k, p in POINTS.items(): m = l0 == ID[k]; D[m] = np.array(p) * np.c_[s0[m], np.ones(m.sum()), np.ones(m.sum())] - cen[m]
for k, p in SENS.items():
    if p is not None: m = l0 == ID[k]; D[m] = np.array(p) * np.c_[s0[m], np.ones(m.sum()), np.ones(m.sum())]
D = nz(D - nf * (D * nf).sum(1)[:, None]); fib = resout(np.cross(nf, D) * 1000, ar * np.where(vu > 2, 1, 2e-3)); 
for k in np.unique(piece): m = piece == k; fib[m] -= np.median(fib[m])
fib = np.clip(fib + (piece % 7) * 11., -800, 800)

# ---------- bords des muscles : la ou l'un passe sous l'autre ----------
from scipy.spatial import cKDTree
vv = np.zeros(n); np.maximum.at(vv, I.ravel(), np.repeat(vu, 3)); cache = vv < 4; bord = np.ones(n)
for k in np.unique(piece):
    m = np.where(piece == k)[0]; c = m[cache[m]]; o = m[~cache[m]]
    if len(c) and len(o): bord[o] = cKDTree(P[c]).query(P[o])[0]
    bord[c] = 0
ven = np.clip(bord / .022, 0, 1); bord = np.clip(.12 + bord / .0055, 0, 1)

# ---------- tendons et zones blanches ----------
ten = np.where(est('tendons'), 1., 0.); L = np.where(np.abs(u) < 9, u, .5); L = np.clip(L, 0, 1)
def bouts(r, h, b, ou=None):   # part blanche en haut (h) et en bas (b) du muscle ; long_ va de haut en bas
    m = pc(r) if ou is None else ou; v = np.maximum(1 - long_[m] / max(h, 1e-6) if h else 0, 1 - (1 - long_[m]) / max(b, 1e-6) if b else 0); ten[m] = np.maximum(ten[m], np.clip(v, 0, 1) ** .8)
for r, h, b in [('biceps_brachii', .12, .22), ('triceps_brachii', .06, .42), ('rectus_femoris', .14, .30), ('vastus', .05, .22), ('gastrocnemius', .06, .16), ('soleus', 0, .30), ('biceps_femoris', .08, .30), ('semi(memb|tend)', .16, .36), ('sartorius', .04, .16), ('gracilis', .05, .3), ('adductor', .10, 0),
                ('extensor_carpi|extensor_digi|extensor_poll|extensor_ind|abductor_pollicis_l', .05, .48), ('flexor_carpi|palmaris|flexor_digitorum|flexor_poll', .05, .46), ('brachioradialis', .03, .42), ('tibialis_ant|longus_|fibularis|tertius', .03, .46), ('tendon_of_ext', 2, 2), ('sternocleido', .06, .12), ('foot', .2, .2)]: bouts(r, h, b)
bl = lambda m, v: ten.__setitem__(m, np.maximum(ten[m], v[m] if np.ndim(v) else v))
# abdos : ligne blanche, bord externe, trois barres
ab = est('abdos'); yy = np.linspace(y[ab].min(), y[ab].max(), 50); lx = np.interp(y, yy, [np.percentile(x[ab & (np.abs(y - q) < .015)], 96) for q in yy]); lx = np.interp(y, yy, np.convolve(np.pad(np.interp(yy, y[ab][np.argsort(y[ab])], lx[ab][np.argsort(y[ab])]), 4, 'edge'), np.ones(9) / 9, 'valid'))
bl(ab, np.maximum(1 - x / .013, 1.2 - (lx - x) / .011))
for q in (1.122, 1.204, 1.280): bl(ab, 1.5 - np.abs(y - q - .16 * (x - .03) - .003 * np.sin(x * 130)) / .0070)
ob = est('obliques'); bl(ob & (z > 0), 1.25 - (x - lx) / .017); bl(ob & (y < 1.07) & (z > .02), sst(1.06 - y - (x - .06) * .5, 0, .05))
# dos : losange des lombaires, colonne, pointe de la nuque ; epaule : epine de l'omoplate
do = z < -.03; g = est('dorsaux', 'trapezes', 'trapezes-haut', 'lombaires'); bl(do & g, 1.15 - x / np.interp(y, [.98, 1.03, 1.10, 1.17, 1.23, 1.30, 1.40, 1.47, 1.52, 1.60, 1.66], [.050, .098, .125, .100, .044, .018, .026, .052, .026, .014, .024]) * 1.0 + .25 * (np.sin(fib * .9) * .5))
bl(est('trapezes', 'trapezes-haut'), 1 - np.linalg.norm(Q - V(.115, 1.462, -.075), axis=1) / .035)
bl(est('pectoraux', 'pec-haut'), np.maximum(1 - (x - .006) / .016, 0)); bl(est('fessiers'), np.maximum(1 - (x - .012) / .03 - sst(.95 - y, 0, .06), sst(x + (y - .90) * -.4, .135, .165)))
bl(pc('temporoparietalis'), 1.0 - .55 * np.exp(-((y - 1.69) / .035) ** 2 - ((z - .035) / .045) ** 2)); bl(pc('occipitalis'), .55); bl(pc('frontalis'), sst(y, 1.70, 1.745) + .3)
for _ in range(3): ten = .4 * ten + .6 * (Sm @ ten); bord = .5 * bord + .5 * (Sm @ bord); ven = .4 * ven + .6 * (Sm @ ven)
peau = pc(r'^palm_|of_digits|nail|perionyx|sole_|dorsum_of_foot|heel_region|border_of_foot|_arch|hallucial|metatarsal_region'); ten[peau] = .58; fib[peau] *= .15; ten[pc('cartilage') & (y > 1.55)] = .35; ten[pc('^iris')] = 0; bord[pc('^iris')] = 0; ao[pc('^iris')] = 0; ao[pc('^sclera')] = 1
np.savez(TMP + '/brut.npz', P=P, N=N, I=I, lab=lab, bord=np.clip(bord, 0, 1), fib=fib, ten=np.clip(ten, 0, 1), ao=ao, W=W, ven=np.clip(ven, 0, 1)); print('habille', n)
