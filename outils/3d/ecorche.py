"""Prepare le corps 3D a partir d'un vrai modele d'anatomie libre, muscle par muscle.
Source : Z-Anatomy (CC BY-SA 4.0), d'apres BodyParts3D (c) The Database Center for Life Science (CC BY 4.0),
paquet npm @authorod/svitylo-3d-anatomy-data. Le resultat (corps3d.bin) reste sous licence CC BY-SA 4.0.
Entree : P.bin, I.bin, o.json produits par lire-modele.mjs. Sortie : forme.npz (complete par ecorche_peau.py) et os.json.
Repere : metres, y vers le haut, z vers l'avant, x > 0 = gauche du corps."""
import sys, os, json, tempfile, re, numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.interpolate import PchipInterpolator
V = lambda *a: np.array(a, float)
TMP = os.environ.get('SORTIE', tempfile.gettempdir()); SRC = os.environ.get('MODELE', TMP)
def sst(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
nz = lambda a: a / np.linalg.norm(a)

NOMS = ['peau', 'trapezes-haut', 'trapezes', 'dorsaux', 'pec-haut', 'pectoraux', 'dentele', 'abdos', 'obliques', 'epaule-avant', 'epaule-cote', 'epaule-arriere',
        'rotateurs', 'biceps', 'brachial', 'triceps', 'flechisseurs', 'extenseurs', 'long-supinateur', 'fessiers', 'moyen-fessier', 'droit-femoral', 'vaste-externe', 'vaste-interne',
        'couturier', 'adducteurs', 'biceps-femoral', 'semi', 'tibial', 'mollet-interne', 'mollet-externe', 'soleaire', 'lombaires', 'cou', 'tendons', 'pied', 'tete', 'main']
ID = {n: i for i, n in enumerate(NOMS)}
OS = ['Bassin', 'Dos1', 'Dos2', 'Cou', 'Tete', 'Clav', 'Bras0', 'Bras', 'AvBras', 'AvBras2', 'Main', 'Doigts1', 'Doigts2', 'Pouce', 'Cuisse', 'Tibia', 'Pied']

# nom du modele (expression) -> muscle de l'appli ; le premier qui correspond gagne ; None = laisse de cote
REGLES = [(r'platysma|internal_abdominal|transversus|innermost|internal_intercostal|diaphragm|levatores|bursa|pharyn|thyr|aryt|tarsal_lig|coccyg|anal|levator_ani|tendinous_arch|digastric_t|synovial|tendon_sheath|tendinous_ring|trochlea|oblique_muscle$|flexor_tendon|cruciform|sulcus|falx', None),
 (r'(superior|inferior|medial|lateral)_(rectus|oblique)_muscle_|levator_palp|epiglott', None),
 (r'descending_part_of_trap', 'trapezes-haut'), (r'part_of_trap|rhomboid', 'trapezes'), (r'latissimus', 'dorsaux'), (r'clavicular_head_of_pec', 'pec-haut'), (r'pectoralis|subclavius', 'pectoraux'),
 (r'serratus_anterior', 'dentele'), (r'external_intercostal', 'dentele'), (r'rectus_abdominis|pyramidalis', 'abdos'), (r'external_abdominal', 'obliques'),
 (r'clavicular_part_of_delt', 'epaule-avant'), (r'acromial_part_of_delt', 'epaule-cote'), (r'spinal_part_of_delt', 'epaule-arriere'), (r'infraspin|supraspin|teres_m|subscap', 'rotateurs'),
 (r'biceps_brachii', 'biceps'), (r'triceps_brachii|anconeus', 'triceps'), (r'brachialis', 'brachial'), (r'coracobrach', 'biceps'), (r'brachioradialis', 'long-supinateur'),
 (r'of_hand|pollicis_b|pollicis_muscle|opponens_p|adductor_poll|palmar_inter', 'main'), (r'of_foot|hallucis_brevis|abductor_hallucis|adductor_hallucis|digitorum_brevis|plantar_int|quadratus_plantae', 'pied'),
 (r'extensor_carpi', 'extenseurs'), (r'flexor_(digitorum|hallucis)_longus', 'soleaire'), (r'pronator|carpi_ulnaris_l|flexor_carpi|palmaris|flexor_digitorum_(sup|prof)|flexor_pollicis_l|(head_of_)flexor', 'flechisseurs'), (r'extensor_(carpi|digiti_m|digitorum_[lr]$|indicis|poll)|extensor_carpi|supinator|abductor_pollicis', 'extenseurs'),
 (r'gluteus_max', 'fessiers'), (r'gluteus|tensor_fas', 'moyen-fessier'), (r'rectus_femoris', 'droit-femoral'), (r'vastus_(lat|int)', 'vaste-externe'), (r'vastus_med', 'vaste-interne'), (r'sartorius', 'couturier'),
 (r'adductor|gracilis|pectineus|iliopsoas|psoas|iliacus|obturator|gemellus|piriformis|quadratus_fem', 'adducteurs'), (r'biceps_femoris', 'biceps-femoral'), (r'semi(memb|tend)', 'semi'),
 (r'medial_head_of_gastro', 'mollet-interne'), (r'lateral_head_of_gastro', 'mollet-externe'), (r'tibialis_anterior|digitorum_longus|hallucis_longus|fibularis_tertius', 'tibial'), (r'soleus|fibularis|tibialis_post|popliteus|plantaris', 'soleaire'),
 (r'iliocostalis|longissimus|spinalis_thor|multifidus|quadratus_lumb|serratus_post|intertrans|interspin|rotatores|semispinalis_thor', 'lombaires'),
 (r'sternocleido|scalen|hyoid|digastric|splenius|levator_scap|longus_c|capitis|colli', 'cou')]
FASCIAS = r'iliotibial|epicranial|calcaneal_tendon|posterior_layer_of_thoraco|extensor_retinaculum|palmar_aponeurosis|patellar_retinac|linea_alba|inguinal_lig|plantar_apon'
PEAU = {'tete': r'helix|tragus|^auricular_tub|apex_of_auric|auricle|concha|cymba|scapha|triangular_fossa|lobule|intertragic|nasal_region|^oral_region|labial|philtrum|lip|orbital_region|mental_region|angle_of_mouth',
        'main': r'^palm_|palmar_surfaces|dorsal_surfaces_of_digits_of_hand|nail_plate_[lr]|perionyx_[lr]',
        'pied': r'of_digits_of_foot|nail_plate_foot|perionyx_foot|dorsum_of_foot|sole_|heel_region|border_of_foot|longitudinal_arch|transverse_arch|hallucial|metatarsal_region'}
def classe(x):
    n, s = x['nom'], x['sys']
    if s == 'nervous' or s == 'skeletal': return 'tendons'
    if re.search(r'nasal_septum|septi_nasi', n): return None
    if s == 'regions':
        if re.search(r'eminentia|infra_orb', n): return None
        return next((k for k, r in PEAU.items() if re.search(r, n)), None)
    if re.search(FASCIAS, n) and 'ankle' not in n: return 'tendons'
    if 'extensor_retinaculum_of_ankle' in n: return 'tendons'
    if re.search(r'fascia|retinac|septum|ligament|arch|sheath', n): return None
    for r, k in REGLES:
        if re.search(r, n): return k
    return 'tete'

# ---------- lecture, soudure ----------
obj = json.load(open(SRC + '/o.json')); P0 = np.fromfile(SRC + '/P.bin', 'f4').reshape(-1, 3).astype(float); I0 = np.fromfile(SRC + '/I.bin', 'u4').reshape(-1, 3).astype(int)
Ps, Is, piece, lab, noms = [], [], [], [], []; n = 0
for x in obj:
    c = classe(x); double = x['nom'].endswith('_r')   # le cote gauche est refait en miroir du droit
    if c is None or x['nom'].endswith('_l'): continue
    a, b = x['v']; i0, i1 = x['i']; p = P0[a:b]; t = I0[i0 // 3:i1 // 3] - a; q, inv = np.unique(np.round(p / 2e-5).astype(int), axis=0, return_inverse=True); inv = inv.ravel()
    pm = np.zeros((len(q), 3)); pm[inv] = p; t = inv[t]; t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
    Ps.append(pm); Is.append(t + n); piece += [len(noms)] * len(pm); lab += [ID[c]] * len(pm); noms.append(x['nom']); n += len(pm)
    if double: Ps.append(pm * [-1, 1, 1]); Is.append(t[:, ::-1] + n); piece += [len(noms)] * len(pm); lab += [ID[c]] * len(pm); noms.append(x['nom'][:-1] + 'l'); n += len(pm)
P = np.concatenate(Ps); I = np.concatenate(Is); piece = np.array(piece); lab = np.array(lab)
if '-v' in sys.argv:
    for k in NOMS: print(k, sorted({m[:-2] for m, i in zip(noms, range(len(noms))) if lab[np.searchsorted(piece, i)] == ID[k] and m.endswith('_l')})[:60])
print(len(noms), 'pieces', len(P), 'sommets', len(I), 'triangles')
nomde = np.array(noms); par_piece = lambda r: np.array([bool(re.search(r, m)) for m in noms])[piece]

# ---------- mise aux dimensions du squelette de l'appli (memes longueurs d'os que les mouvements) ----------
oreille = par_piece(r'helix|tragus|auric|concha|cymba|scapha|triangular_fossa|lobule|intertragic'); P[oreille, 0] -= .0055 * np.sign(P[oreille, 0])
cote = np.where(P[:, 0] >= 0, 1., -1.); Q = np.c_[np.abs(P[:, 0]), P[:, 1:]]
S0, E0, W0 = V(.1696, 1.3856, .031), V(.2177, 1.0988, .0191), V(.259, .849, .0715)
YM, YA = [-.02, .0105, .0666, .445, .869, .98, 1.107, 1.385, 1.50, 1.72], [-.035, 0, .085, .505, .95, 1.055, 1.175, 1.452, 1.57, 1.803]
fy = PchipInterpolator(YM, YA, extrapolate=True); T0 = lambda q: np.c_[q[:, 0] * 1.06, fy(q[:, 1]), q[:, 2] * 1.06 - .041]
# carrure : largeurs, profondeurs et ecart des jambes selon la hauteur, autour de l'axe des membres
YC = [0, .05, .10, .14, .20, .26, .32, .38, .44, .50, .58, .64, .70, .76, .82, .88, .94, .98, 1.02, 1.06, 1.10, 1.14, 1.22, 1.30, 1.38, 1.60, 1.68, 1.74, 1.80]
LARG = [.92, .92, .95, 1.0, 1.22, 1.24, 1.17, 1.14, 1.12, 1.08, 1.06, 1.02, 1.0, 1.0, 1.02, 1.02, 1.0, .98, .97, 1.0, 1.02, 1.03, 1.0, 1.0, 1.0, 1.0, .95, .86, .80]
PROF = [1, 1, 1.0, 1.10, 1.32, 1.36, 1.27, 1.20, 1.10, 1.16, 1.32, 1.36, 1.38, 1.38, 1.34, 1.26, 1.22, 1.20, 1.18, 1.13, 1.08, 1.06, 1.04, 1.03, 1.0, 1.0, .97, .95, .93]
ECART = [-.028, -.028, -.027, -.025, -.024, -.021, -.014, -.009, -.006, -.004, -.002, -.002, 0, 0] + [0] * 15
def T(q):
    t = T0(q); y = t[:, 1]; j = 1 - sst(y, .82, .98); cx = np.interp(y, [.085, .505, .95], [.077, .083, .09]) * j; cz = np.interp(y, [.085, .505, .75, .95, 1.1, 1.5, 1.7], [-.022, -.018, -.004, -.004, -.004, -.010, .02])
    fl, fp, ec = [PchipInterpolator(YC, k, extrapolate=True)(np.clip(y, 0, 1.8)) for k in (LARG, PROF, ECART)]
    return np.c_[cx + (t[:, 0] - cx) * fl + ec * j, y, cz + (t[:, 2] - cz) * fp]
SH = V(.178, 1.452, -.012); u0, w0 = nz(E0 - S0), nz(W0 - E0); EL = SH + u0 * .30; WR = EL + w0 * .262
def segment(q, a, d, l0, A, l1, e): t = (q - a) @ d; return A + d * (t * l1 / l0)[:, None] + (q - a - d * t[:, None]) * e
bis = nz(u0 + w0); co = sst((Q - E0) @ bis, -.03, .03); po = sst((Q - W0) @ w0, -.018, .018)
B1 = segment(Q, S0, u0, np.linalg.norm(E0 - S0), SH, .30, 1.10); B2 = segment(Q, E0, w0, np.linalg.norm(W0 - E0), EL, .262, 1.10); B3 = WR + (Q - W0) * 1.05
B = B1 * (1 - co)[:, None] + (B2 * (1 - po)[:, None] + B3 * po[:, None]) * co[:, None]
est = lambda *k: np.isin(lab, [ID[n] for n in k])
bras = est('biceps', 'brachial', 'triceps', 'flechisseurs', 'extenseurs', 'long-supinateur', 'main') | par_piece(r'humerus|radius|ulna_|metacarp|of_hand|_finger_of_hand|capitate|hamate|lunate|scaphoid|trapez(ium|oid)_bone|triquetrum|pisiform|of_wrist|palmar_apo')
ins = S0 + V(-.012, -.045, .012)   # haut de l'humerus, ou s'accrochent pectoral, dorsal et grand rond
dI = np.linalg.norm(Q - ins, axis=1); A = np.zeros(len(P)); A[bras] = 1
m = est('biceps', 'triceps', 'brachial') & ~par_piece('humerus'); A[m] = sst(1.425 - Q[m, 1], 0, .035)
m = est('epaule-avant', 'epaule-cote', 'epaule-arriere'); A[m] = sst(np.linalg.norm(Q[m] - (S0 + V(-.03, .035, 0)), axis=1), .02, .11) * sst(1.44 - Q[m, 1], 0, .09)
m = est('pec-haut', 'pectoraux', 'dorsaux') | par_piece('teres_major'); A[m] = (1 - sst(dI[m], .010, .165)) ** 1.15
m = par_piece('infraspin|supraspin|teres_minor|subscap'); A[m] = sst(Q[m, 0], .125, .165)
P1 = T(Q) * (1 - A[:, None]) + B * A[:, None]

# ---------- poids des os ----------
HIP = V(.09, .95, 0); KN = T(V(.0784, .445, .0216)[None])[0]; AN = T(V(.0727, .0666, .0175)[None])[0]
KN = HIP + nz(KN - HIP) * np.linalg.norm(V(.09, .95, 0) - V(.097, .505, .004)); AN = KN + nz(AN - KN) * np.linalg.norm(V(.097, .505, .004) - V(.10, .085, -.012))
m0 = {k: P0[slice(*next(x['v'] for x in obj if x['nom'] == k))] for k in ('third_metacarpal_bone_l', 'proximal_phalanx_of_third_finger_of_hand_l', 'second_metacarpal_bone_l', 'fifth_metacarpal_bone_l', 'first_metacarpal_bone_l')}
bas = lambda k: m0[k][m0[k][:, 1] < m0[k][:, 1].min() + .006].mean(0).astype(float); haut = lambda k: m0[k][m0[k][:, 1] > m0[k][:, 1].max() - .006].mean(0).astype(float); H = lambda p: WR + (p - W0) * 1.05
dg = nz(bas('third_metacarpal_bone_l') - W0); pc = bas('second_metacarpal_bone_l') - bas('fifth_metacarpal_bone_l'); pc = nz(pc - dg * (pc @ dg)); ds = np.cross(dg, pc); ds = ds * (1 if ds[2] < 0 else -1)   # paume vers l'avant
f1, f2, fp = bas('third_metacarpal_bone_l'), bas('proximal_phalanx_of_third_finger_of_hand_l'), haut('first_metacarpal_bone_l')
def poids():
    x, y, z = P1.T; W = {k: np.zeros(len(P)) for k in OS}; ta = (P1 - SH) @ u0; tf = (P1 - EL) @ w0
    h = co * po; q = Q - W0; qx, qf = q @ dg, q @ pc; d1, d2 = (f1 - W0) @ dg, (f2 - W0) @ dg
    pouce = sst(((Q - fp) @ nz(pc * .8 + dg * .45)), -.004, .016) * sst(qf, .022, .032) * (qx < d1 + .012); k1 = sst(qx, d1 - .010, d1 + .008) * (1 - pouce); k2 = sst(qx, d2 - .007, d2 + .007) * (1 - pouce)
    W['Main'] = A * h * (1 - k1) * (1 - pouce); W['Pouce'] = A * h * pouce; W['Doigts1'] = A * h * k1 * (1 - k2); W['Doigts2'] = A * h * k1 * k2
    f = co * (1 - po); tw = sst(tf, .02, .25); W['AvBras'] = A * f * (1 - tw); W['AvBras2'] = A * f * tw; tb = sst(ta, .0, .17); W['Bras0'] = A * (1 - co) * (1 - tb); W['Bras'] = A * (1 - co) * tb
    R = 1 - A; av = sst(z, -.09, .06); c = 1 - sst(y, .845 + .05 * av, .985 + .02 * av); c = c * (1 - (1 - sst(x, .0, .035)) * sst(y, .83, .90)); g = 1 - sst(y, .455, .555); p = 1 - sst(y, .075, .125)
    c = np.where(par_piece('hip_bone|sacrum|coccyx'), 0, np.where(par_piece('femur'), 1, c)); g = np.where(par_piece('femur|patella'), par_piece('patella') * .4, np.where(par_piece('tibia_|fibula_'), 1, g))
    W['Pied'] = R * c * p; W['Tibia'] = R * c * g * (1 - p); W['Cuisse'] = R * c * (1 - g)
    t = R * (1 - c); s1, s2, s3, s4 = sst(y, 1.0, 1.12), sst(y, 1.12, 1.26), sst(y + z * .3, 1.45, 1.55), sst(y - z * .35, 1.575, 1.640); s4 = np.where(est('tete') | par_piece('iris|sclera|mandible|occipital|temporal_bone|zygom|maxilla|frontal_b|parietal'), 1, s4); s3 = np.maximum(s3, s4)
    cl = sst(x, .035, .13) * sst(y, 1.30, 1.44) * (1 - s3) * .75; cl = np.where(est('rotateurs') | par_piece('scapula'), .9, cl); cl = np.where(par_piece('clavicle'), sst(x, .01, .05), cl); cl = np.where(est('dentele') | par_piece('rib|sternum|vertebra|costal'), cl * .15, cl); cl = np.where(est('epaule-avant', 'epaule-cote', 'epaule-arriere'), .95, cl); cl = np.where(est('pec-haut'), sst(x, .02, .09) * .9, cl); s3 = np.where(par_piece('clavicle|scapula') | est('rotateurs', 'epaule-avant', 'epaule-cote', 'epaule-arriere'), 0, s3)
    W['Bassin'] = t * (1 - s1); W['Dos1'] = t * s1 * (1 - s2); W['Dos2'] = t * s2 * (1 - s3) * (1 - cl); W['Clav'] = t * s2 * (1 - s3) * cl; W['Cou'] = t * s3 * (1 - s4); W['Tete'] = t * s3 * s4
    return np.stack([W[k] for k in OS], 1)
W = poids(); P = P1.copy(); P[:, 0] *= cote

# ---------- la gaine des obliques cache les abdos : on l'ouvre ----------
gd = np.ones(len(I), bool); mo = lab[I[:, 0]] == ID['obliques']; ab = P[est('abdos')]; ab = np.c_[np.abs(ab[:, 0]), ab[:, 1:]]
yb = np.linspace(ab[:, 1].min(), ab[:, 1].max(), 60); lx = np.array([np.percentile(ab[np.abs(ab[:, 1] - y) < .012, 0], 97) if (np.abs(ab[:, 1] - y) < .012).any() else 0 for y in yb])
c = P[I].mean(1); gd &= ~(mo & (np.abs(c[:, 0]) < np.interp(c[:, 1], yb, lx) - .003) & (c[:, 1] > yb[0]) & (c[:, 1] < yb[-1]) & (c[:, 2] > 0)); I = I[gd]

# ---------- ce qui se voit, et les creux ----------
from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
def rayons(I, n, sel, port=1.):
    sc = rs.EmbreeScene(); TriangleMesh(sc, P[I].astype('f4')); t = P[I[sel]]; c = t.mean(1); f = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); f /= np.linalg.norm(f, axis=1)[:, None] + 1e-12
    vu = np.zeros(len(sel)); occ = np.zeros(len(sel)); dos = np.zeros(len(sel)); g = (1 + 5 ** .5) / 2
    for k in range(n):
        z = 1 - 2 * (k + .5) / n; r = np.sqrt(1 - z * z); d = V(r * np.cos(2 * np.pi * k / g), z, r * np.sin(2 * np.pi * k / g)); fd = f @ d; D = np.tile(d, (len(sel), 1)).astype('f4')
        s = np.where(fd > 0, 1, -1); o = (c + f * (s * 2e-4)[:, None]).astype('f4'); h = sc.run(o, D, query='DISTANCE'); libre = h > port; vu += libre & (fd > .05); dos += libre & (fd < -.05); occ += np.where(fd > .05, np.clip(h / .11, 0, 1) * fd, 0)
    return vu, occ / (n / 4), dos
vu, _, dos = rayons(I, 40, np.arange(len(I))); print('visibles', (vu > 0).sum())
v = np.zeros(len(P), bool); v[I[vu > 0]] = True
# bras leves : ce qui se decouvre dessous (cotes, dentele, omoplate) doit rester
sous = np.where((A[I].max(1) < .02) & ~est('dorsaux', 'epaule-avant', 'epaule-cote', 'epaule-arriere')[I[:, 0]] & (P[I[:, 0], 1] > 1.10) & (P[I[:, 0], 1] < 1.50) & (np.abs(P[I[:, 0], 0]) > .06))[0]
I2 = I[sous]; v2, _, _ = rayons(I2, 40, np.arange(len(I2))); v[I2[v2 > 1]] = True
for _ in range(3): t = v[I].any(1); v[I[t]] = True
I = I[v[I].all(1)]; vu, occ, dos = rayons(I, 96, np.arange(len(I)))
ut = np.unique(I); rn = np.full(len(P), -1); rn[ut] = np.arange(len(ut)); I = rn[I]; P, W, lab, piece, Q, P1 = P[ut], W[ut], lab[ut], piece[ut], Q[ut], P1[ut]; n = len(P); print(n, 'sommets', len(I), 'triangles gardes')
E = np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); M = coo_matrix((np.ones(2 * len(E)), np.vstack([E, E[:, ::-1]]).T), shape=(n, n)).tocsr(); M.data[:] = 1; Sm = diags(1 / np.maximum(np.asarray(M.sum(1)).ravel(), 1)) @ M
f = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); ar = np.linalg.norm(f, axis=1); N = np.zeros_like(P); ao = np.zeros(n); w_ = np.zeros(n)
for c in range(3): np.add.at(N, I[:, c], f); np.add.at(ao, I[:, c], occ * ar); np.add.at(w_, I[:, c], ar)
N /= np.linalg.norm(N, axis=1)[:, None] + 1e-15; ao /= w_ + 1e-15
for _ in range(2): ao = .5 * ao + .5 * (Sm @ ao)
ao = np.clip(ao * 1.25, 0, 1); W = W / W.sum(1)[:, None]
np.savez(TMP + '/forme.npz', P=P, N=N, I=I, lab=lab, ao=ao, W=W, piece=piece, noms=nomde, vu=vu, S0=SH, u0=u0, w0=w0, EL=EL, WR=WR)
J = dict(Bassin=V(0, .97, 0), Dos1=V(0, 1.07, -.02), Dos2=V(0, 1.2, -.02), Cou=V(0, 1.5, -.03), Tete=V(0, 1.61, -.005), Clav=V(.03, 1.455, .0), Bras=SH, AvBras=EL, Main=WR, Cuisse=HIP, Tibia=KN, Pied=AN)
json.dump(dict(joints={k: v.tolist() for k, v in J.items()}, os=OS, noms=NOMS, main=dict(doigts=dg.tolist(), pouce=pc.tolist(), dos=ds.tolist()), fd1=H(f1).tolist(), fd2=H(f2).tolist(), fpouce=H(fp).tolist()), open(TMP + '/os.json', 'w'))
print('coude', EL, 'poignet', WR, 'genou', KN, 'cheville', AN, 'main', dg, pc, ds)
