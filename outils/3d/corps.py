"""Sculpte le corps 3D de l'appli, muscle par muscle, sans modele exterieur.
Chaque muscle = un ou plusieurs faisceaux (courbe + epaisseur), fondus ensemble puis transformes en maillage.
Usage : python3 corps.py  ->  corps.npz, que compacter.mjs transforme en ../../corps3d.bin
Repere : metres, y vers le haut, z vers l'avant, x sur le cote (le corps est symetrique)."""
import sys, tempfile, os, numpy as np
from skimage.measure import marching_cubes
from scipy.sparse import coo_matrix, diags
V = lambda *a: np.array(a, float)
TMP = os.environ.get('SORTIE', tempfile.gettempdir())
PAS = float(sys.argv[1]) if len(sys.argv) > 1 else .006

# ---------- squelette (cote x > 0) ----------
u = V(.643, -.766, 0); lat = V(.766, .643, 0); fr = V(0, 0, 1)
SH = V(.178, 1.452, -.012); EL = SH + u * .30
ud = V(.60, -.72, .30); ud /= np.linalg.norm(ud); WR = EL + ud * .262
HIP = V(.09, .95, 0); KN = V(.097, .505, .004); AN = V(.10, .085, -.012)
J = dict(Bassin=V(0, .97, 0), Dos1=V(0, 1.07, -.02), Dos2=V(0, 1.2, -.02), Cou=V(0, 1.5, -.03), Tete=V(0, 1.61, -.005),
         Clav=V(.03, 1.455, .0), Bras=SH, AvBras=EL, Main=WR, Cuisse=HIP, Tibia=KN, Pied=AN)
a = lambda t, f=0, l=0: SH + u * .30 * t + fr * f + lat * l
hz = np.cross(ud, np.cross(fr, ud)); hz /= np.linalg.norm(hz); ls = np.cross(hz, ud); ls *= np.sign(ls @ lat)
b = lambda t, f=0, l=0: EL + ud * .262 * t + hz * f + ls * l

NOMS = ['peau', 'trapezes-haut', 'trapezes', 'dorsaux', 'pec-haut', 'pectoraux', 'dentele', 'abdos', 'obliques', 'epaule-avant', 'epaule-cote', 'epaule-arriere',
        'rotateurs', 'biceps', 'brachial', 'triceps', 'flechisseurs', 'extenseurs', 'long-supinateur', 'fessiers', 'moyen-fessier', 'droit-femoral', 'vaste-externe', 'vaste-interne',
        'couturier', 'adducteurs', 'biceps-femoral', 'semi', 'tibial', 'mollet-interne', 'mollet-externe', 'soleaire', 'lombaires', 'cou', 'tendons', 'pied', 'tete', 'main']
ID = {n: i for i, n in enumerate(NOMS)}
F = []   # faisceaux : (muscle, groupe de fusion, points, rayons, normale d'aplatissement, taux)
POS = []   # rang du faisceau dans son eventail, en mm (None = muscle en fuseau)
def fa(m, pts, r, n=None, k=1., g=None, pos=None): F.append((ID[m], g or m, np.array(pts, float), np.array(r, float), None if n is None else np.array(n, float) / np.linalg.norm(n), k)); POS.append(pos)

def nappe(m, L, r, dens=3, n=None, k=1., g=None):   # muscle en eventail : faisceaux intermediaires pour une surface pleine
    L = [np.array(x, float) for x in L]; pos = 0
    for i in range(len(L) - 1):
        pas = np.linalg.norm(L[i + 1] - L[i], axis=1).max() * 1000 / dens
        for j in range(dens): fa(m, L[i] + (L[i + 1] - L[i]) * j / dens, r, n, k, g, pos); pos += pas
    fa(m, L[-1], r, n, k, g, pos)
LIE = {'pec-haut': .020, 'pectoraux': .020, 'dorsaux': .022, 'trapezes': .022, 'trapezes-haut': .022, 'obliques': .030, 'fessiers': .030, 'moyen-fessier': .022, 'rotateurs': .016, 'vaste-externe': .02, 'adducteurs': .03, 'lombaires': .012}
# pectoraux : eventail du sternum vers l'humerus
ins = a(.2, .032, -.004)
nappe('pec-haut', [[(.114, 1.468, .034), (.152, 1.450, .060), ins + V(0, .014, .004)], [(.030, 1.454, .062), (.110, 1.428, .090), ins + V(0, .008, .004)]], [.010, .0205, .012], 4, (0, .2, 1), .8)
nappe('pectoraux', [[o, m, ins + V(0, -.006 - .003 * q, 0)] for q, (o, m) in enumerate([((.018, 1.434, .072), (.102, 1.404, .094)), ((.014, 1.398, .086), (.098, 1.374, .104)), ((.013, 1.360, .092), (.097, 1.347, .108)), ((.018, 1.325, .093), (.097, 1.325, .108)), ((.046, 1.306, .090), (.110, 1.312, .101))])], [.012, .0215, .012], 3, (.2, 0, 1), .85)
# deltoides
di = a(.50, 0, .024)
for m, l in (('epaule-avant', [((.100, 1.476, .036), (.10, -.10, .98)), ((.134, 1.486, .026), (.48, .08, .86))]), ('epaule-cote', [((.160, 1.494, .012), (.78, .34, .50)), ((.173, 1.496, -.014), (.90, .42, .02)), ((.168, 1.492, -.036), (.78, .36, -.46))]), ('epaule-arriere', [((.144, 1.484, -.062), (.52, .16, -.82)), ((.110, 1.470, -.086), (.16, -.02, -.98))])):
    for o, d in l:
        d = V(*d); d /= np.linalg.norm(d); fa(m, [o, SH + d * .041 + u * .012, SH + d * .031 + u * .075, di + d * .004], [.010, .0215, .021, .007])
# bras
fa('biceps', [a(.12, .030, .010), a(.36, .034, .011), a(.62, .038, .010), a(.84, .028, .004), a(1.02, .016, -.002)], [.009, .019, .0245, .017, .006])
fa('biceps', [a(.12, .026, -.012), a(.36, .030, -.013), a(.62, .034, -.012), a(.84, .026, -.006), a(1.02, .016, -.002)], [.009, .018, .0235, .016, .006])
fa('brachial', [a(.46, .004, .026), a(.72, .010, .027), a(.98, .012, .012)], [.008, .0165, .010])
fa('triceps', [a(.06, -.026, -.016), a(.32, -.036, -.016), a(.55, -.036, -.014), a(.80, -.026, -.006), a(.99, -.022, 0)], [.011, .024, .024, .013, .009])
fa('triceps', [a(.16, -.022, .016), a(.36, -.032, .020), a(.54, -.033, .020), a(.76, -.026, .010), a(.98, -.022, .002)], [.010, .022, .0225, .013, .009])
fa('triceps', [a(.50, -.010, -.028), a(.72, -.012, -.026), a(.92, -.016, -.014)], [.008, .0155, .009])
# avant-bras : flechisseurs cote paume (vers le corps), extenseurs cote exterieur, long supinateur cote pouce
fa('long-supinateur', [a(.80, .010, .026), b(.10, .022, .020), b(.32, .024, .016), b(.62, .017, .010), b(.95, .014, .006)], [.008, .018, .0185, .010, .005])
for f, l, r in [(.014, -.018, .0175), (-.002, -.024, .0185), (-.018, -.018, .0165)]: fa('flechisseurs', [b(-.04, f * .6, -.018), b(.26, f, l), b(.60, f * .8, l * .75), b(.96, f * .5, l * .62)], [.009, r, r * .66, .0062])
for f, l, r in [(.008, .024, .015), (-.010, .024, .0165), (-.024, .010, .0155)]: fa('extenseurs', [b(-.03, f * .6, .018), b(.26, f, l), b(.60, f * .8, l * .72), b(.96, f * .5, l * .55)], [.009, r, r * .66, .0062])
# dos
li = a(.17, -.004, -.024)
LD = [((.010, 1.270, -.099), (.092, 1.318, -.114)), ((.010, 1.205, -.097), (.101, 1.284, -.108)), ((.010, 1.135, -.094), (.104, 1.238, -.100)), ((.012, 1.070, -.094), (.102, 1.194, -.092)), ((.045, 1.040, -.093), (.101, 1.158, -.082)), ((.080, 1.044, -.078), (.103, 1.124, -.071))]
nappe('dorsaux', [[o, V(*m), (V(*m) + li) / 2 + V(-.010, 0, -.008), li] for o, m in LD], [.009, .0125, .0135, .009], 4)
fa('dorsaux', [(.088, 1.326, -.113), (.128, 1.348, -.105), a(.14, -.012, -.022)], [.010, .014, .010])
nappe('rotateurs', [[(.082, 1.330, -.112), (.122, 1.352, -.115), (.166, 1.402, -.068)], [(.066, 1.352, -.110), (.110, 1.385, -.120), (.178, 1.432, -.064)], [(.060, 1.420, -.104), (.115, 1.432, -.110), (.182, 1.458, -.056)]], [.012, .0150, .010], 3)
nappe('trapezes-haut', [[(.016, 1.610, -.060), (.050, 1.536, -.050), (.150, 1.490, -.008)], [(.010, 1.570, -.062), (.060, 1.520, -.060), (.166, 1.488, -.028)], [(.006, 1.525, -.070), (.070, 1.502, -.074), (.158, 1.480, -.050)]], [.012, .021, .011], 3)
nappe('trapezes', [[V(*o), (V(*o) + V(*e)) / 2 + V(.002, 0, -.018), V(*e)] for o, e in [((.004, 1.500, -.078), (.148, 1.474, -.068)), ((.004, 1.456, -.092), (.130, 1.466, -.084)), ((.004, 1.410, -.102), (.114, 1.456, -.096)), ((.004, 1.360, -.108), (.100, 1.446, -.104)), ((.004, 1.305, -.108), (.090, 1.438, -.107)), ((.004, 1.250, -.103), (.082, 1.430, -.108)), ((.004, 1.198, -.101), (.082, 1.404, -.111))]], [.010, .0125, .008], 4)
nappe('lombaires', [[(.024, .985, -.094), (.026, 1.06, -.088), (.026, 1.14, -.086), (.024, 1.26, -.094)], [(.050, 1.000, -.088), (.056, 1.07, -.082), (.056, 1.14, -.082), (.046, 1.24, -.092)]], [.014, .021, .020, .010], 2)
# ventre : trois tablettes par cote puis le grand bas du ventre, larges et plates
for i, (a0, a1, b0, b1, z) in enumerate([(1.300, 1.266, 1.284, 1.236, .100), (1.232, 1.190, 1.202, 1.190, .101), (1.156, 1.122, 1.156, 1.122, .099)]):
    nappe('abdos', [[(.0245, a0, z), (.0245, a1, z)], [(.0640, b0, z - .008), (.0640, b1, z - .008)]], [.0235, .0235], 2, (0, 0, 1), .78, f'abdos{i}')
nappe('abdos', [[(.0245, 1.088, .098), (.0235, 1.020, .094), (.018, .950, .085), (.008, .886, .069)], [(.0640, 1.088, .090), (.062, 1.020, .086), (.046, .950, .078), (.018, .890, .067)]], [.0235, .023, .019, .010], 2, (0, 0, 1), .78, 'abdos3')
# flancs : quatre festons bombes, puis la nappe qui descend vers l'aine
for i, (y, w) in enumerate([(1.296, .139), (1.256, .138), (1.216, .133), (1.177, .127)]): fa('obliques', [(w + .000, y + .026, -.046), (w - .003, y + .002, .040), (w - .022, y - .014, .080)], [.012, .0225, .0165], (.75, 0, .66), .60, 'festons', i * 40.)
nappe('obliques', [[(.103, 1.215, -.058), (.122, 1.176, -.018), (.122, 1.140, .044), (.093, 1.112, .085)], [(.110, 1.112, -.066), (.124, 1.098, -.022), (.118, 1.080, .044), (.090, 1.040, .083)], [(.112, 1.070, -.062), (.129, 1.060, -.012), (.118, 1.030, .048), (.073, .985, .083)], [(.128, 1.050, -.030), (.134, 1.040, .014), (.115, .995, .058), (.051, .925, .077)], [(.134, 1.040, -.004), (.130, 1.012, .036), (.110, .970, .066), (.030, .886, .067)]], [.010, .0135, .0135, .009], 5)
# crete du bassin et vertebres
fa('tendons', [(.132, 1.066, -.030), (.086, 1.036, -.091), (.032, .994, -.099)], [.0055, .0065, .005]); fa('tendons', [(.132, 1.066, -.020), (.140, 1.054, .012), (.137, 1.036, .040)], [.0055, .006, .005])
for y in np.arange(1.00, 1.52, .0265): z = -np.interp(y, [1.0, 1.08, 1.15, 1.25, 1.33, 1.40, 1.45, 1.52], [.103, .103, .104, .117, .125, .122, .111, .086]); fa('tendons', [(0, y, z), (0, y + .009, z)], [.0085, .0075], None, 1., f'vert{y:.3f}')
for i in range(3): fa('dentele', [(.150, 1.372 - .029 * i, -.010), (.145, 1.352 - .029 * i, .036), (.126, 1.336 - .029 * i, .068)], [.009, .0135, .007])
fa('cou', [(.062, 1.640, -.022), (.044, 1.560, .008), (.012, 1.474, .040)], [.013, .0145, .008])
# fessiers et cuisse
nappe('fessiers', [[(.034, 1.030, -.078), (.096, .985, -.092), (.154, .915, -.048)], [(.022, 1.000, -.084), (.086, .950, -.104), (.156, .882, -.044)], [(.018, .965, -.088), (.078, .915, -.106), (.150, .852, -.042)], [(.020, .925, -.084), (.080, .880, -.102), (.142, .826, -.044)], [(.026, .890, -.078), (.078, .853, -.092), (.120, .812, -.054)]], [.020, .035, .016], 2)
nappe('moyen-fessier', [[(.080, 1.052, -.060), (.124, 1.000, -.056), (.160, .925, -.018)], [(.120, 1.058, -.028), (.144, 1.000, -.024), (.162, .925, -.004)], [(.134, 1.040, .018), (.152, .985, .020), (.163, .900, .012)]], [.011, .022, .013], 2)
fa('moyen-fessier', [(.140, 1.02, .044), (.160, .92, .042), (.164, .80, .012)], [.010, .018, .007])
fa('droit-femoral', [(.118, .975, .046), (.116, .860, .074), (.114, .740, .082), (.106, .625, .066), (.099, .555, .048)], [.012, .027, .032, .021, .010])
fa('vaste-externe', [(.150, .890, .024), (.158, .760, .044), (.150, .640, .046), (.124, .545, .040)], [.016, .033, .031, .012]); fa('vaste-externe', [(.156, .880, -.012), (.160, .740, .004), (.146, .620, .014), (.128, .545, .018)], [.015, .030, .025, .010])
fa('vaste-interne', [(.082, .790, .052), (.066, .670, .058), (.062, .588, .048), (.074, .528, .036)], [.012, .026, .031, .013])
fa('couturier', [(.138, 1.018, .052), (.092, .880, .074), (.052, .740, .054), (.040, .610, .010), (.056, .480, .002)], [.008, .0125, .0125, .0125, .007])
for p, r in [([(.030, .935, .056), (.054, .850, .056), (.080, .770, .046)], [.014, .024, .012]), ([(.020, .905, .008), (.040, .800, .020), (.062, .660, .012)], [.018, .034, .014]), ([(.022, .890, -.030), (.040, .780, -.026), (.052, .600, -.014)], [.018, .032, .012])]: fa('adducteurs', p, r)
fa('biceps-femoral', [(.074, .872, -.074), (.108, .770, -.074), (.126, .650, -.060), (.136, .520, -.030), (.136, .470, -.016)], [.014, .031, .029, .012, .008])
fa('semi', [(.058, .872, -.074), (.066, .760, -.078), (.062, .640, -.064), (.058, .520, -.034), (.064, .465, -.012)], [.014, .030, .028, .012, .008])
# genou, mollet
fa('tendons', [(.099, .535, .046), (.099, .500, .050), (.099, .478, .046)], [.014, .0195, .014], (0, 0, 1), .8); fa('tendons', [(.099, .480, .044), (.100, .440, .038)], [.012, .010])
fa('mollet-interne', [(.072, .515, -.034), (.064, .430, -.052), (.066, .350, -.054), (.088, .255, -.040)], [.012, .030, .032, .012]); fa('mollet-externe', [(.124, .515, -.034), (.130, .435, -.046), (.127, .365, -.048), (.108, .275, -.040)], [.012, .027, .028, .011])
fa('tendons', [(.099, .270, -.044), (.100, .170, -.050), (.100, .090, -.052)], [.013, .0095, .012])
fa('soleaire', [(.146, .420, -.012), (.142, .320, -.020), (.122, .180, -.026)], [.012, .020, .010]); fa('soleaire', [(.060, .340, -.018), (.068, .260, -.024), (.084, .150, -.028)], [.010, .018, .009])
fa('tibial', [(.116, .470, .024), (.122, .380, .032), (.114, .270, .030), (.096, .130, .022)], [.012, .021, .016, .008])

# ---------- briques simples ----------
def seg(P, pts, r, n=None, k=1.):
    best = np.full(len(P), 9.); T = np.zeros(len(P)); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]
    for i in range(len(pts) - 1):
        A, d = pts[i], pts[i + 1] - pts[i]; t = np.clip(((P - A) @ d) / (d @ d), 0, 1); q = P - A - t[:, None] * d
        if n is not None: q = q + (q @ n)[:, None] * n * (1 / k - 1)
        w = np.linalg.norm(q, axis=1) - (r[i] + (r[i + 1] - r[i]) * t); m = w < best; best[m] = w[m]; T[m] = L[i] + t[m] * (L[i + 1] - L[i])
    return best, T
def lisse(pts, r, m=14):   # courbe de Catmull-Rom
    if len(pts) < 3: return pts, r
    X = np.c_[pts, r]; X = np.vstack([2 * X[0] - X[1], X, 2 * X[-1] - X[-2]]); o = []
    for i in range(1, len(X) - 2):
        for t in np.linspace(0, 1, 6)[:-1]:
            p0, p1, p2, p3 = X[i - 1:i + 3]; o.append(.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    o.append(X[-2]); o = np.array(o); return o[:, :3], np.maximum(o[:, 3], .003)
def ell(P, c, r, rx=0):
    q = P - V(*c)
    if rx: c_, s_ = np.cos(rx), np.sin(rx); q = np.c_[q[:, 0], q[:, 1] * c_ + q[:, 2] * s_, -q[:, 1] * s_ + q[:, 2] * c_]
    r = V(*r); k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / (r * r), axis=1); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def boite(P, c, h, r, R=None):
    q = P - V(*c); q = q @ R.T if R is not None else q; q = np.abs(q) - (V(*h) - r); return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
def smin(x, y, k): h = np.maximum(k - np.abs(x - y), 0) / k; return np.minimum(x, y) - h * h * k * .25
TRONC = np.array([[.88, .090, .050, -.066], [.94, .140, .076, -.088], [1.0, .134, .085, -.090], [1.08, .118, .091, -.082], [1.15, .121, .094, -.084], [1.25, .135, .096, -.098], [1.33, .137, .092, -.108], [1.40, .139, .082, -.106], [1.45, .128, .060, -.095], [1.485, .105, .040, -.080], [1.53, .046, .016, -.064]])
def tronc(P):
    y = P[:, 1]; w, zf, zb = [np.interp(y, TRONC[:, 0], TRONC[:, c]) for c in (1, 2, 3)]; c = (zf + zb) / 2; d = (zf - zb) / 2
    q = ((np.abs(P[:, 0]) / w) ** 2.3 + (np.abs(P[:, 2] - c) / d) ** 2.3) ** (1 / 2.3); s = (q - 1) * np.minimum(w, d); return np.maximum(s, np.maximum(TRONC[0, 0] - y, y - TRONC[-1, 0]))
def tete(P):   # juste la forme d'une tete, sans visage (demande de Clem)
    d = ell(P, (0, 1.716, -.010), (.077, .087, .096)); d = smin(d, ell(P, (0, 1.672, .024), (.061, .074, .064)), .05); d = smin(d, ell(P, (0, 1.634, .040), (.044, .036, .046)), .05)
    return smin(d, ell(P, (0, 1.614, .058), (.024, .018, .022)), .04)
def cou(P): return seg(P, np.array([(0, 1.46, -.040), (0, 1.55, -.022), (0, 1.63, -.008)]), [.060, .053, .052])[0]
# main ouverte mi-fermee, dans le repere du poignet : ud = vers les doigts, hz = pouce, ls = dos de la main
mb = lambda x, f, l: WR + ud * x + hz * f + ls * l
def main(P):
    q = P - WR; q = np.c_[q @ ud, q @ hz, q @ ls]; d = boite(q, (.052, .001, .001), (.046, .040, .0145), .0135); d = smin(d, ell(q, (.034, .030, -.010), (.034, .019, .016)), .014); d = smin(d, ell(q, (.036, -.026, -.007), (.034, .016, .014)), .012)
    d = smin(d, seg(P, np.array([b(.90), mb(.02, 0, 0)]), [.021, .024], ls, .8)[0], .02); return d
DOIGTS = [(.031, .046, .0098), (.0105, .050, .0102), (-.0105, .047, .0098), (-.030, .037, .0088)]
def doigts(P):
    d = np.full(len(P), 9.)
    for f, L, r in DOIGTS:
        x0 = .092 - abs(f - .008) * .12; d = np.minimum(d, seg(P, np.array([mb(x0 - .012, f * .95, .001), mb(x0 + L * .9, f * 1.02, -.006), mb(x0 + L * 1.42, f * 1.0, -.017), mb(x0 + L * 1.80, f * .97, -.029)]), [r, r * .98, r * .92, r * .8])[0])
    return d
def pouce(P): return seg(P, np.array([mb(.018, .030, -.008), mb(.050, .050, -.017), mb(.078, .060, -.022), mb(.100, .063, -.026)]), [.0145, .0125, .0115, .0092])[0]
ORTEILS = [(.087, .128, .085, .170, .0135), (.1055, .134, .107, .166, .0098), (.121, .130, .1235, .158, .0092), (.1355, .121, .139, .145, .0088), (.149, .108, .1525, .129, .0084)]
def pied(P):   # pied nu
    d = ell(P, (.100, .036, -.046), (.029, .035, .034)); d = smin(d, seg(P, np.array([(.100, .108, -.014), (.101, .070, .010), (.104, .046, .058), (.110, .026, .112)]), [.030, .034, .031, .020])[0], .03)
    d = smin(d, ell(P, (.115, .024, .098), (.045, .019, .044)), .03); d = smin(d, ell(P, (.112, .022, .025), (.030, .020, .070)), .03)
    d = smin(d, ell(P, (.069, .088, -.012), (.011, .015, .014)), .016); d = smin(d, ell(P, (.131, .078, -.018), (.011, .016, .013)), .016)
    for x0, z0, x1, z1, r in ORTEILS: d = smin(d, seg(P, np.array([(x0, .020, z0 - .02), ((x0 + x1) / 2, .021, (z0 + z1) / 2), (x1, .012, z1)]), [r, r, r * .92])[0], .006)
    return np.maximum(d, .003 - P[:, 1])

# ---------- evaluation ----------
def boites(P, pts, marge): return np.all((P > pts.min(0) - marge) & (P < pts.max(0) + marge), axis=1)
FL = [(m, g, *lisse(p, r), n, k) for m, g, p, r, n, k in F]; GR = list(dict.fromkeys(f[1] for f in FL))
def champ(P, detail=False):
    P = np.c_[np.abs(P[:, 0]), P[:, 1:]]; N = len(P); base = np.full(N, 9.); 
    base = np.minimum(base, tronc(P)); base = smin(base, cou(P), .04); base = smin(base, ell(P, (0, .895, -.004), (.062, .050, .082)), .05)
    base = smin(base, seg(P, np.array([(.012, 1.462, .046), (.085, 1.476, .040), (.165, 1.492, -.004)]), [.012, .010, .013])[0], .010)
    for pts, r in [([SH + V(-.02, 0, 0), a(.5), a(1)], [.034, .029, .025]), ([a(.98), b(.4), b(1)], [.028, .025, .0205]), ([HIP + V(0, -.02, 0), (HIP + KN) / 2, KN], [.070, .056, .046]), ([KN, KN * .6 + AN * .4 + V(0, 0, -.006), AN], [.044, .036, .029])]: base = smin(base, seg(P, np.array(pts), r)[0], .03)
    H = np.full((len(GR), N), 9.) if detail else None; mus = np.full(N, 9.); lab = np.zeros(N, int)
    for gi, g in enumerate(GR):
        dg = np.full(N, 9.)
        for m, g2, p, r, n, k in FL:
            if g2 != g: continue
            i = np.where(boites(P, p, r.max() + .05))[0]
            if len(i): dg[i] = smin(dg[i], seg(P[i], p, r, n, k)[0], LIE.get(NOMS[m], .009))
        lab[dg < mus] = [f[0] for f in FL if f[1] == g][0]; mus = smin(mus, dg, .0035)
        if detail: H[gi] = dg
    d = smin(base, mus, .012); lab[base < mus - .002] = 0; pr = np.abs(base - mus + .002)
    for f, k, l in ((tete, .018, ID['tete']), (main, .014, ID['main']), (doigts, .006, ID['main']), (pouce, .010, ID['main']), (pied, .016, ID['pied'])): e = f(P); lab[e < d] = l; d = smin(d, e, k)
    return (d, lab, H, pr) if detail else d
# ---------- fibres, os et occlusion ----------
def axe(P, pts):   # point le plus proche sur la courbe, avancement 0-1, direction
    best = np.full(len(P), 9.); C = np.zeros_like(P); T = np.zeros(len(P)); D = np.zeros_like(P); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]
    for i in range(len(pts) - 1):
        d = pts[i + 1] - pts[i]; l = np.linalg.norm(d); t = np.clip(((P - pts[i]) @ d) / (l * l), 0, 1); c = pts[i] + t[:, None] * d; w = np.linalg.norm(P - c, axis=1); m = w < best; best[m] = w[m]; C[m] = c[m]; T[m] = (L[i] + t[m] * l) / L[-1]; D[m] = d / l
    return best, C, T, D
LONG = {'biceps', 'triceps', 'brachial', 'long-supinateur', 'flechisseurs', 'extenseurs', 'droit-femoral', 'biceps-femoral', 'semi', 'tibial', 'mollet-interne', 'mollet-externe', 'soleaire', 'couturier', 'epaule-avant', 'epaule-cote', 'epaule-arriere'}
def fibres(P, lab):   # coordonnee en mm en travers des fibres, creux entre les chefs d'un meme muscle, part de tendon
    P = np.c_[np.abs(P[:, 0]), P[:, 1:]]; fib = np.zeros(len(P)); chef = np.ones(len(P)); ten = np.zeros(len(P)); pres = np.full(len(P), .02)
    for g in GR:
        ix = [i for i, f in enumerate(FL) if f[1] == g]; m = np.where(lab == FL[ix[0]][0])[0]
        if not len(m): continue
        D = np.stack([seg(P[m], FL[i][2], FL[i][3], FL[i][4], FL[i][5])[0] for i in ix]); ok = D.min(0) < pres[m]; pres[m] = np.minimum(pres[m], D.min(0)); X = [axe(P[m], FL[i][2]) for i in ix]; q = D.argmin(0); T = np.stack([x[2] for x in X])[q, np.arange(len(m))]; r0, r1 = (.34, .34) if NOMS[lab[m[0]]] in LONG else (.22, .34 if g == 'trapezes' else .10 if g[:3] in ('obl', 'fes') else .22)
        te = np.maximum(1 - T / r0, 1 - (1 - T) / r1)
        if POS[ix[0]] is not None and len(ix) > 1:   # eventail : on interpole entre deux faisceaux voisins
            C = np.stack([x[1] for x in X]); pos = np.array([POS[i] if POS[i] is not None else 0 for i in ix], float); B = np.stack([x[0] for x in X]); nap = [k for k, i in enumerate(ix) if POS[i] is not None]; q = B[nap].argmin(0); a_ = np.arange(len(m)); v = pos[q].copy()
            bt = np.full(len(m), -9.); dv = np.zeros(len(m))
            for s in (1, -1):
                k = q + s; bon = (k >= 0) & (k < len(nap)) & (q < len(nap)); k = np.clip(k, 0, len(ix) - 1); e = C[k, a_] - C[q, a_]; t = np.where(bon, np.clip(((P[m] - C[q, a_]) * e).sum(1) / np.maximum((e * e).sum(1), 4e-6), -4, .5), -9); u_ = t > bt; bt[u_] = t[u_]; dv[u_] = (t * (pos[k] - pos[q]))[u_]
            v += np.where(bt > -9, dv, 0)
        else:
            v = np.zeros(len(m))
            for k, i in enumerate(ix):
                _, c, _, d = X[k]; o = P[m] - c; o -= (o * d).sum(1)[:, None] * d; e1 = np.cross(d, [.3, .2, 1.]); e1 /= np.linalg.norm(e1, axis=1)[:, None]; e2 = np.cross(d, e1); an = np.arctan2((o * e2).sum(1), (o * e1).sum(1)) * FL[i][3].max() * 1000; v[q == k] = an[q == k] + 97 * k
            if len(ix) > 1: S2 = np.sort(D, 0); chef[m[ok]] = np.minimum(chef[m[ok]], np.clip((S2[1] - S2[0]) / .006, .35, 1)[ok])
        fib[m[ok]] = v[ok]; ten[m[ok]] = np.clip(te, 0, 1)[ok]
    x, y, z = P.T; ab = lab == ID['abdos']; ten[ab] = 0; ob = lab == ID['obliques']; ten[ob] = 0;
    peint = lambda m, t: np.maximum.at(ten, np.where(m)[0], np.clip(t, 0, 1)[m])
    peint(ob & (z > .035), 1.75 - np.abs(x - .009 - np.interp(y, [.885, .95, 1.02, 1.09], [.026, .062, .082, .0855])) / .0068)
    # lignes blanches : milieu du ventre, tablettes, aine, colonne, losange du bas du dos, nuque
    peint(ab & (y > 1.098), 1.35 - x / .0078); peint(ab & (y <= 1.098), 1.0 - x / .0068)
    for yy in (1.251 - .42 * x, 1.173 + 0 * x, 1.105 + 0 * x): peint(ab, 1.35 - np.abs(y - yy) / .0085)
    peint(ab, 1 - (y - .885) / .03)
    dos = (z < -.02) & np.isin(lab, [ID[k] for k in ('dorsaux', 'lombaires', 'fessiers', 'moyen-fessier', 'trapezes', 'trapezes-haut')])
    los = np.interp(y, [.940, .985, 1.04, 1.09, 1.14, 1.205], [0, .040, .070, .078, .056, .004]); peint(dos & (y > .94) & (y < 1.205), .5 + (los - x) / .030)
    ech = np.interp(y, [1.19, 1.30, 1.42, 1.485, 1.56, 1.62], [.013, .012, .016, .026, .012, .008]); peint(dos & (y > 1.0), .5 + (ech - x) / .016)
    ten[lab == ID['tendons']] = 1; ten[lab == 0] = 1
    # tete : calotte claire, tempes et machoire en muscle, sans visage
    t = lab == ID['tete']; an = np.arctan2(z + .01, x); fib[t] = (an * 78 + 13)[t]; haut = np.interp(z, [-.085, -.045, -.005, .04, .09], [1.60, 1.665, 1.752, 1.766, 1.772]); ten[t] = np.clip(.5 + (y - haut) / .034, 0, 1)[t]
    # mains et pieds : tendons clairs sur fond de muscle
    q = P - WR; qx, qf, ql = q @ ud, q @ hz, q @ ls; h = lab == ID['main']; fib[h] = (qf * 1000)[h]; ray = np.min([np.abs(qf - f * np.clip(.55 + qx * 5, .5, 1)) for f, _, _ in DOIGTS], 0); doigt = sst(qx, .080, .100); po = 1 - sst(np.abs(qx + .004), .008, .018)
    ten[h] = np.where(ql > -.002, np.clip(1.5 - ray / .0045, .25, 1), np.clip(1.15 - np.abs(np.abs(qf) - .004) / .016, .05, 1))[h]; ten[h] = np.maximum(np.maximum(ten[h], doigt[h] * .85), po[h])
    h = lab == ID['pied']; fib[h] = (x * 1000)[h]; ray = np.min([np.abs(x - np.interp(z, [.0, .11], [.100 + (o[0] - .118) * .25, o[0]])) for o in ORTEILS], 0); ten[h] = np.maximum(np.clip(1.5 - ray / .0050, .2, 1), np.maximum(sst(z, .105, .125) * .85, np.maximum(1 - np.abs(y - .092) / .016, sst(-z, .03, .055))))[h]; ten[h & (y < .012)] = .9
    return fib, chef, ten
OS = ['Bassin', 'Dos1', 'Dos2', 'Cou', 'Tete', 'Clav', 'Bras0', 'Bras', 'AvBras', 'AvBras2', 'Main', 'Doigts1', 'Doigts2', 'Pouce', 'Cuisse', 'Tibia', 'Pied']
def sst(x, a_, b_): t = np.clip((x - a_) / (b_ - a_), 0, 1); return t * t * (3 - 2 * t)
def poids(P, lab):
    Q = np.c_[np.abs(P[:, 0]), P[:, 1:]]; x, y, z = Q.T; W = {k: np.zeros(len(P)) for k in OS}
    dA = np.minimum(seg(Q, np.array([SH, EL]), [.046, .040])[0], seg(Q, np.array([EL, WR, mb(.2, 0, 0)]), [.04, .03, .04])[0]); A = 1 / (1 + np.exp(-(tronc(Q) - dA - .006) / .011)); A[(y < 1.02) & (x < .25)] = 0; A = np.where(x < .09, 0, A)
    # bras
    ta = (Q - SH) @ u; bis = u + ud; bis /= np.linalg.norm(bis); co = sst((Q - EL) @ bis, -.035, .035); tf = (Q - EL) @ ud; po = sst((Q - WR) @ ud, -.018, .018)
    q = Q - WR; qx, qf, ql = q @ ud, q @ hz, q @ ls; P0 = pouce(Q); D0 = doigts(Q); estP = (P0 < D0) & (P0 < .004) & (qf > .030); d1 = np.where(estP, 0, sst(qx, .078, .094)); d2 = np.where(estP, 0, sst(qx, .128, .142)); pp = np.where(estP, sst(qf, .034, .048), 0)
    h = co * po; W['Main'] = A * h * (1 - d1) * (1 - pp); W['Pouce'] = A * h * pp; W['Doigts1'] = A * h * d1 * (1 - d2); W['Doigts2'] = A * h * d1 * d2
    f = co * (1 - po); tw = sst(tf, .02, .25); W['AvBras'] = A * f * (1 - tw); W['AvBras2'] = A * f * tw; tb = sst(ta, .0, .17); W['Bras0'] = A * (1 - co) * (1 - tb); W['Bras'] = A * (1 - co) * tb
    # jambes
    B = 1 - A; av = sst(z, -.09, .06); c = 1 - sst(y, .845 + .05 * av, .985 + .02 * av); c *= 1 - (1 - sst(x, .0, .035)) * sst(y, .83, .90); g = 1 - sst(y, .455, .555); p = 1 - sst(y, .075, .125);
    W['Pied'] = B * c * p; W['Tibia'] = B * c * g * (1 - p); W['Cuisse'] = B * c * (1 - g)
    T = B * (1 - c); s1, s2, s3, s4 = sst(y, 1.0, 1.12), sst(y, 1.12, 1.26), sst(y + z * .3, 1.45, 1.55), sst(y - z * .35, 1.575, 1.640); cl = sst(x, .035, .13) * sst(y, 1.30, 1.44) * (1 - s3) * .75
    W['Bassin'] = T * (1 - s1); W['Dos1'] = T * s1 * (1 - s2); W['Dos2'] = T * s2 * (1 - s3) * (1 - cl); W['Clav'] = T * s2 * (1 - s3) * cl; W['Cou'] = T * s3 * (1 - s4); W['Tete'] = T * s3 * s4
    return np.stack([W[k] for k in OS], 1)
def ao(P, N):
    o = np.zeros(len(P))
    for h, w in ((.012, .45), (.030, .35), (.065, .30)): o += w * np.clip((h - champ(P + N * h)) / h, 0, 1)
    return np.clip(1 - o, 0, 1)
def tranche(args): i, x, ay, az = args; yy, zz = np.meshgrid(ay, az, indexing='ij'); return champ(np.c_[np.full(yy.size, x), yy.ravel(), zz.ravel()]).reshape(len(ay), len(az)).astype(np.float32)
def par(pool, f, *X):
    n = len(X[0]); c = np.array_split(np.arange(n), 16); R = pool.starmap(f, [[a_[i] for a_ in X] for i in c]); return tuple(np.concatenate(k) for k in zip(*R)) if isinstance(R[0], tuple) else np.concatenate(R)
def poser(P):
    e = 5e-4
    for _ in range(2): d = champ(P); gr = np.stack([champ(P + e * k) - champ(P - e * k) for k in np.eye(3)], 1) / (2 * e); P = P - np.clip(d / np.maximum((gr ** 2).sum(1), .5), -.003, .003)[:, None] * gr
    return P
def details(P, N):
    _, lab, H, pr = champ(P, True); s = np.sort(H, 0); bord = np.minimum(np.where(lab == 0, 1, np.clip((s[1] - s[0]) / .010, 0, 1)), np.clip(.25 + pr / .007, 0, 1)); bord[lab >= ID['pied']] = 1; f, c, te = fibres(P, lab); x = np.abs(P[:, 0]); lab[(P[:, 2] < -.04) & np.isin(lab, [ID['dorsaux'], ID['tendons'], ID['trapezes']]) & (x < np.interp(P[:, 1], [.99, 1.01, 1.04, 1.09, 1.14, 1.20, 1.21], [0, .040, .070, .078, .056, .010, 0]))] = ID['lombaires']; return lab, np.minimum(bord, c), f, te, ao(P, N), poids(P, lab)
if __name__ == '__main__':
    from multiprocessing import get_context
    pool = get_context('fork').Pool(4); lo, hi = V(-.74, -.012, -.19), V(.74, 1.83, .20); n = np.ceil((hi - lo) / PAS).astype(int); n[0] += 1 - n[0] % 2; lo[0] = -(n[0] - 1) / 2 * PAS
    ax = [lo[i] + PAS * np.arange(n[i]) for i in range(3)]; mi = n[0] // 2; G = np.stack(pool.map(tranche, [(i, ax[0][mi + i], ax[1], ax[2]) for i in range(n[0] - mi)], chunksize=4))
    G = np.concatenate([G[:0:-1], G]); P, I, _, _ = marching_cubes(G, 0, spacing=(PAS,) * 3); P = P + lo; P = par(pool, poser, P)
    E = np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); M = coo_matrix((np.ones(2 * len(E)), np.vstack([E, E[:, ::-1]]).T), shape=(len(P),) * 2).tocsr(); M.data[:] = 1; S = diags(1 / np.asarray(M.sum(1)).ravel()) @ M
    for _ in range(3): P = P + .5 * (S @ P - P); P = P - .52 * (S @ P - P)
    f = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]])
    if (P[I].mean(1) * f).sum() < 0: I = I[:, ::-1].copy(); f = -f
    N = np.zeros_like(P)
    for c in range(3): np.add.at(N, I[:, c], f)
    N = N + .3 * (S @ N); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-12
    lab, bord, fib, ten, occ, W = par(pool, details, P, N); bord = .5 * bord + .5 * (S @ bord); occ = .5 * occ + .5 * (S @ occ)
    O = np.eye(len(NOMS), dtype=np.float32)[lab]   # frontieres des muscles adoucies
    for _ in range(7): O = .3 * O + .7 * (S @ O)
    lab = O.argmax(1)
    for _ in range(4): W = .4 * W + .6 * (S @ W)
    memes = lab[E[:, 0]] == lab[E[:, 1]]; E2 = E[memes]; M2 = coo_matrix((np.ones(2 * len(E2)), np.vstack([E2, E2[:, ::-1]]).T), shape=(len(P),) * 2).tocsr(); dg = np.maximum(np.asarray(M2.sum(1)).ravel(), 1); nap = np.isin(lab, [f[0] for f, p_ in zip(FL, POS) if p_ is not None])
    for _ in range(16): fib = np.where(nap & (dg > 2), .4 * fib + .6 * (M2 @ fib) / dg, fib)
    for _ in range(2): bord = .4 * bord + .6 * (S @ bord)
    for _ in range(3): ten = .4 * ten + .6 * (S @ ten)
    W /= W.sum(1)[:, None]
    np.savez(TMP + '/brut.npz', P=P, N=N, I=I, lab=lab, bord=bord, fib=fib, ten=ten, ao=occ, W=W); print(len(P), 'sommets', len(I), 'triangles')
    import json; rep = dict(doigts=ud, pouce=hz, dos=ls); json.dump(dict(joints={k: v.tolist() for k, v in J.items()}, os=OS, noms=NOMS, main={k: v.tolist() for k, v in rep.items()}, fd1=mb(.086, 0, 0).tolist(), fd2=mb(.135, 0, -.006).tolist(), fpouce=mb(.030, .036, -.010).tolist()), open(TMP + '/os.json', 'w'))
