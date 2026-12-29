// Génère les pages publiques (programmes, exercices, calculateur) et sitemap.xml à partir des données de index.html.
// À relancer après un changement de PROGS, EXI, CAT ou des dessins :  node outils/pages.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), SITE = 'https://gopeck-sport.vercel.app/';
const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const cut = (a, b) => { const i = src.indexOf('\n' + a), j = src.indexOf('\n' + b, i + 1); if (i < 0 || j < 0) throw new Error('Repère introuvable : ' + a + ' / ' + b); return src.slice(i, j) };
const D = vm.runInNewContext(cut('const esc=', 'const ').concat(cut('const TY=', 'const kmOk'), cut('const PROGS=', 'function progGoalDays'), cut('const EXI=', 'function exInfoH'), cut('const OB_X=', 'const QZ_BASE'),
  '\n;({esc,PROGS,progSes,exInfo,mvSvg,bodyMap,CAT})'));
const { esc, PROGS, progSes, exInfo, mvSvg, bodyMap, CAT } = D;
const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const nom = s => s === 'Squats' ? 'Squat' : s.replace(' (secondes)', '');
const JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const font = src.match(/@font-face\{font-family:'GPeck'[^}]*\}/)[0];
const LOGO = '<svg viewBox="0 0 256 110" width="1.84em" height=".79em" aria-hidden="true"><rect x="60" y="44" width="96" height="22" rx="11" fill="currentColor"/><path d="M100 16 A42 42 0 1 0 104 84 L104 66" fill="none" stroke="currentColor" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/><circle cx="196" cy="55" r="40" fill="none" stroke="currentColor" stroke-width="18"/></svg><span>PECK</span>';

const css = `${font}
:root{color-scheme:dark;--bg:#0c0c0d;--ink:#fff;--mu:rgba(255,255,255,.78);--li:rgba(255,255,255,.18);--ac:#ff5a4f;--lk:#fff;--bm:#4a4644;--bm2:#5d5855}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
html{background:var(--bg)}body::before{content:"";position:fixed;left:0;top:0;width:100%;height:100lvh;z-index:-1;background:linear-gradient(rgba(0,0,0,.6),rgba(0,0,0,.5)),url(fonds/halteres.jpg) 50% 0/cover}@media(min-width:1000px){body::before{background-image:linear-gradient(rgba(0,0,0,.6),rgba(0,0,0,.6)),url(fonds/halteres-l.jpg)}}
body{margin:0;color:var(--ink);font:17px/1.55 -apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif}
.w{max-width:760px;margin:0 auto;padding:0 20px}
header .w{display:flex;align-items:center;justify-content:space-between;gap:16px;padding-top:max(16px,env(safe-area-inset-top));padding-bottom:16px}
.logo{display:inline-flex;align-items:center;gap:.14em;font:600 25px/1 GPeck,Inter,system-ui,sans-serif;color:inherit;text-decoration:none}
a{color:var(--lk)}h1{font-size:clamp(29px,7vw,40px);line-height:1.12;letter-spacing:-.025em;margin:20px 0 12px;text-wrap:balance}h2{font-size:23px;line-height:1.25;letter-spacing:-.015em;margin:36px 0 10px}h3{font-size:19px;line-height:1.3;margin:0 0 6px}p{margin:0 0 14px}
.fil{font-size:14px;color:var(--mu);margin:8px 0 0}.mu{color:var(--mu)}.sm{font-size:15px}
.c{background:linear-gradient(145deg,rgba(255,255,255,.2),rgba(255,255,255,.07) 45%,rgba(255,255,255,.12));-webkit-backdrop-filter:blur(18px) saturate(155%) brightness(.62);backdrop-filter:blur(18px) saturate(155%) brightness(.62);box-shadow:inset 0 1px 0 rgba(255,255,255,.5),inset 1px 0 0 rgba(255,255,255,.2),inset 0 -1px 0 rgba(255,255,255,.16),inset 0 10px 22px -14px rgba(255,255,255,.55),0 14px 34px -14px rgba(0,0,0,.6);border-radius:26px;padding:18px;margin:0 0 14px}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 20px;border:0;border-radius:99px;background:linear-gradient(145deg,rgba(255,255,255,.97),rgba(255,255,255,.86));color:#111;font:inherit;font-weight:650;line-height:1.2;text-decoration:none;cursor:pointer}
header .btn{min-height:44px;font-size:15px;padding:0 18px}
.tb{overflow-x:auto}table{width:100%;border-collapse:collapse;font-size:16px}th,td{text-align:left;padding:10px 8px 10px 0;border-top:1px solid var(--li);vertical-align:top}thead th{border:0;font-size:14px;color:var(--mu);font-weight:500}td.n{white-space:nowrap;font-variant-numeric:tabular-nums}
.li{list-style:none;padding:0;margin:0}.li a.c{display:block;color:inherit;text-decoration:none}.li a.c b{display:block;font-size:19px}
.ex{display:grid;gap:4px 22px;scroll-margin-top:12px}@media(min-width:640px){.ex{grid-template-columns:200px 1fr}}.ex ol,.ex ul{margin:0 0 10px;padding-left:20px}
.som{columns:2;column-gap:24px;padding-left:18px;font-size:16px}.som li{break-inside:avoid;padding:4px 0}
.mv{margin:0;text-align:center}.mv svg{width:100%;max-width:200px;height:auto;color:var(--ink)}.mv .mva{animation:mvA 2.6s ease-in-out infinite}.mv .mvb{animation:mvB 2.6s ease-in-out infinite}.mv.still .mva{animation:none}
@keyframes mvA{0%,38%{opacity:1}50%,88%{opacity:.12}100%{opacity:1}}@keyframes mvB{0%,38%{opacity:.12}50%,88%{opacity:1}100%{opacity:.12}}@media(prefers-reduced-motion:reduce){.mv .mva{animation:none;opacity:.25}.mv .mvb{animation:none}html{scroll-behavior:auto}}
form{display:grid;gap:14px}@media(min-width:560px){form{grid-template-columns:1fr 1fr}form .btn{grid-column:1/-1}}label{display:grid;gap:6px;font-size:15px;color:var(--mu);min-width:0}input,select{width:100%;min-height:48px;font:inherit;font-size:17px;color:var(--ink);background:rgba(255,255,255,.12);border:1px solid var(--li);border-radius:16px;padding:0 12px}
:focus-visible{outline:3px solid var(--ac);outline-offset:2px}.res b.k{font-size:34px;letter-spacing:-.02em;display:block;line-height:1.15}
option{background:#1c1c1e;color:#fff}input::placeholder{color:rgba(255,255,255,.72)}.cta{margin:36px 0}footer{border-top:1px solid var(--li);margin-top:40px;padding:22px 0 40px;font-size:15px;color:var(--mu)}footer a{display:inline-block;margin:0 16px 8px 0}
`;

const PAGES = [
  ['programmes-musculation.html', 'Programmes'], ['exercices-musculation.html', 'Exercices'], ['calcul-calories-proteines.html', 'Calcul calories et protéines'], ['confidentialite.html', 'Confidentialité'],
];
// adresse de contact affichée sur la page confidentialité
const CONTACT = 'gopeck.contact@gmail.com';
const page = ({ file, title, desc, h1, crumb, body, script = '' }) => {
  const url = SITE + file, up = crumb ? [['GoPeck', SITE], crumb, [h1, url]] : [['GoPeck', SITE], [h1, url]];
  const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: up.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) };
  fs.writeFileSync(path.join(ROOT, file), `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:site_name" content="GoPeck"><meta property="og:type" content="article"><meta property="og:locale" content="fr_FR">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}gopeck-512.png">
<link rel="icon" type="image/png" href="gopeck-192.png"><link rel="apple-touch-icon" href="gopeck-180.png">
<link rel="stylesheet" href="pages.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<header><div class="w"><a class="logo" href="./" aria-label="GoPeck, accueil">${LOGO}</a><a class="btn" href="./">Ouvrir GoPeck</a></div></header>
<main class="w">
<nav class="fil" aria-label="Fil d’Ariane"><a href="./">GoPeck</a> › ${crumb ? `<a href="${crumb[1].replace(SITE, '')}">${esc(crumb[0])}</a> › ` : ''}${esc(h1)}</nav>
<h1>${esc(h1)}</h1>
${body}
</main>
<footer><div class="w">${PAGES.map(([f, t]) => `<a href="${f}">${t}</a>`).join('')}<p>GoPeck : suivi de musculation, de repas et de progression. Ces informations sont générales et ne remplacent pas l’avis d’un médecin ou d’un coach.</p></div></footer>
${script}</body>
</html>
`);
};
const cta = t => `<section class="c cta"><h2 style="margin-top:0">Suis tes séances avec GoPeck</h2><p>${t}</p><a class="btn" href="./">Commencer gratuitement</a></section>`;

/* ---------- programmes ---------- */
const PR = [
  { ids: ['fb3'], file: 'programme-full-body.html', h1: 'Programme full body 3 jours', short: 'Full body, 3 jours',
    title: 'Programme full body 3 jours : séances et exercices | GoPeck', desc: 'Programme full body débutant en salle, 3 séances par semaine : les deux séances détaillées, les séries, les répétitions et comment progresser.',
    intro: 'Le full body fait travailler tout le corps à chaque séance. Avec trois séances par semaine, tu répètes souvent les mêmes mouvements : c’est une bonne façon de les apprendre quand tu débutes ou que tu reprends.',
    qui: 'Pour toi si tu débutes, si tu reprends après une pause, ou si tu ne peux venir que trois fois par semaine à la salle.',
    org: 'Tu alternes les séances A et B, avec au moins un jour de repos entre deux. La semaine suivante, tu peux commencer par la B pour équilibrer.' },
  { ids: ['hb4'], file: 'programme-haut-bas.html', h1: 'Programme haut / bas 4 jours', short: 'Haut / bas, 4 jours',
    title: 'Programme haut / bas du corps 4 jours (half body) | GoPeck', desc: 'Programme haut / bas (half body) sur 4 jours en salle : les quatre séances avec exercices, séries, répétitions, et la répartition dans la semaine.',
    intro: 'Le programme haut / bas, aussi appelé half body ou upper / lower, sépare le haut et le bas du corps. En quatre séances, chaque groupe musculaire travaille deux fois dans la semaine.',
    qui: 'Pour toi si tu as déjà quelques mois de pratique et que tu peux t’entraîner quatre fois par semaine.',
    org: 'Deux jours d’entraînement, un jour de repos, puis deux jours d’entraînement. Les séances A et B utilisent des exercices différents pour varier le travail.' },
  { ids: ['ppl3', 'ppl6'], file: 'programme-push-pull-legs.html', h1: 'Programme push pull legs', short: 'Push pull legs, 3 ou 6 jours',
    title: 'Programme push pull legs (PPL) : 3 ou 6 jours | GoPeck', desc: 'Programme push pull legs (PPL) complet : séances poussée, tirage et jambes, séries et répétitions, avec une version 3 jours et une version 6 jours.',
    intro: 'Le push pull legs (PPL) range les exercices par type de mouvement : la poussée (pectoraux, épaules, triceps), le tirage (dos, biceps) et les jambes.',
    qui: 'La version 3 jours convient si tu connais déjà les mouvements de base. La version 6 jours s’adresse aux pratiquants avancés qui récupèrent bien.',
    org: 'Sur 3 jours, chaque muscle est surtout travaillé une fois par semaine. Sur 6 jours, tu fais le cycle deux fois et tu gardes un jour de repos complet.' },
  { ids: ['pdc3'], file: 'programme-poids-du-corps.html', h1: 'Programme de musculation au poids du corps', short: 'Poids du corps, 3 jours',
    title: 'Programme musculation au poids du corps, sans matériel | GoPeck', desc: 'Programme de musculation à la maison sans matériel, 3 jours par semaine : pompes, squats, fentes, gainage, avec les séries et les répétitions.',
    intro: 'Ce programme se fait à la maison, sans matériel de musculation. Une table solide et une chaise stable suffisent pour travailler tout le corps.',
    qui: 'Pour toi si tu débutes, si tu n’as pas de salle près de chez toi ou si tu veux garder le rythme en vacances.',
    org: 'Tu alternes les séances A et B, avec un jour de repos entre deux. Avant de commencer, vérifie que la table et la chaise ne bougent pas.' },
  { ids: ['hal4'], file: 'programme-halteres-maison.html', h1: 'Programme haltères à la maison', short: 'Haltères à la maison, 4 jours',
    title: 'Programme musculation avec haltères à la maison, 4 jours | GoPeck', desc: 'Programme de musculation à la maison avec une paire d’haltères, 4 jours par semaine : haut et bas du corps, séries, répétitions et progression.',
    intro: 'Avec une seule paire d’haltères, tu peux faire travailler le haut et le bas du corps chez toi. Le programme alterne deux séances, chacune faite deux fois par semaine.',
    qui: 'Pour toi si tu as des haltères, de préférence réglables, et un peu de place au sol.',
    org: 'Haut, bas, repos, haut, bas. Si tes haltères sont légers, ralentis la descente et vise le haut de la fourchette de répétitions.' },
];
const exLien = n => `<a href="exercices-musculation.html#${slug(nom(n))}">${esc(nom(n))}</a>`;
const reps = (n, r) => r.replace('-', ' à ') + (/secondes/.test(n) ? ' s' : '');
for (const p of PR) {
  const gs = p.ids.map(i => PROGS.find(x => x.id === i)); if (gs.includes(undefined)) throw new Error('Programme introuvable : ' + p.ids);
  const home = gs[0].place === 'home', bodyw = p.ids[0] === 'pdc3';
  page({ ...p, crumb: ['Programmes', SITE + 'programmes-musculation.html'], body: `<p>${p.intro}</p><p>${p.qui}</p>
<p class="mu">Lieu : ${home ? 'à la maison' : 'en salle'}. Niveau : ${[...new Set(gs.map(g => g.level.toLowerCase()))].join(' à ')}.</p>
<h2>La semaine type</h2>
${gs.map(g => `${gs.length > 1 ? `<h3>Version ${g.days} jours</h3>` : ''}<div class="c tb"><table><thead><tr><th scope="col">Jour</th><th scope="col">Séance</th></tr></thead><tbody>${[1, 2, 3, 4, 5, 6, 0].map(j => `<tr><td>${JOURS[j]}</td><td>${g.plan[j] ? `<b>${esc(g.plan[j])}</b>` : '<span class="mu">Repos</span>'}</td></tr>`).join('')}</tbody></table></div>`).join('\n')}
<p>${p.org}</p>
<h2>Les séances</h2>
${progSes(gs[0]).map(s => `<section class="c"><h3>${esc(s.name)}</h3><div class="tb"><table><thead><tr><th scope="col">Exercice</th><th scope="col">Séries</th><th scope="col">Répétitions</th></tr></thead><tbody>${s.ex.map(([n, m, k, r]) => `<tr><td>${exLien(n)}<br><span class="mu sm">${esc(m)}</span></td><td class="n">${k}</td><td class="n">${reps(n, r)}</td></tr>`).join('')}</tbody></table></div></section>`).join('\n')}
<p>Touche un exercice pour voir le mouvement, les étapes et les erreurs à éviter.</p>
<h2>Comment progresser</h2>
<p>${bodyw ? 'Commence avec un nombre de répétitions que tu peux faire proprement. Ajoute une ou deux répétitions quand la séance devient plus facile. Une fois en haut de la fourchette sur toutes les séries, ralentis le mouvement ou choisis une version plus difficile.' : 'Choisis une charge que tu contrôles sur toutes les séries. Quand tu atteins le haut de la fourchette de répétitions partout, augmente un peu la charge, puis recommence en bas de la fourchette.'}</p>
<p>Entre les séries, repose-toi environ 1 min 30, et un peu plus sur les exercices les plus durs. Échauffe-toi avant de commencer, et arrête un exercice s’il provoque une douleur.</p>
${cta('Ce programme est déjà dans l’appli, dans Muscu puis Programmes. Installe-le, note tes charges et retrouve tes records.')}
<h2>Autres programmes</h2><ul class="li">${PR.filter(x => x !== p).map(x => `<li><a href="${x.file}">${x.short}</a></li>`).join('')}</ul>` });
}
page({ file: 'programmes-musculation.html', h1: 'Programmes de musculation gratuits', title: 'Programmes de musculation gratuits, salle et maison | GoPeck',
  desc: 'Cinq programmes de musculation gratuits, en salle ou à la maison : full body, haut / bas, push pull legs, poids du corps et haltères.',
  body: `<p>Choisis d’abord selon le nombre de jours où tu peux vraiment t’entraîner, puis selon ton matériel. Un programme simple que tu suis chaque semaine vaut mieux qu’un programme parfait que tu abandonnes.</p>
${[['En salle', 'gym'], ['À la maison', 'home']].map(([t, k]) => `<h2>${t}</h2><ul class="li">${PR.filter(p => PROGS.find(x => x.id === p.ids[0]).place === k).map(p => `<li><a class="c" href="${p.file}"><b>${p.short}</b><span class="mu">${esc(PROGS.find(x => x.id === p.ids[0]).desc)}</span></a></li>`).join('')}</ul>`).join('\n')}
<h2>Lequel choisir ?</h2><p><b>Tu débutes :</b> le <a href="programme-full-body.html">full body</a> en salle, ou le <a href="programme-poids-du-corps.html">poids du corps</a> à la maison.</p><p><b>Tu peux venir quatre fois :</b> le <a href="programme-haut-bas.html">haut / bas</a> fait travailler chaque muscle deux fois par semaine.</p><p><b>Tu t’entraînes déjà beaucoup :</b> le <a href="programme-push-pull-legs.html">push pull legs</a> sur six jours.</p>
<p>Pense aussi à ton alimentation : <a href="calcul-calories-proteines.html">calcule tes calories et tes protéines</a>.</p>
${cta('Réponds à 8 questions dans l’appli pour avoir un programme sur mesure, installe un de ces programmes, ou crée tes propres séances.')}` });

/* ---------- exercices ---------- */
const EX = []; for (const [n, m] of [...CAT.filter(c => !c[2]), ...PROGS.flatMap(p => progSes(p).flatMap(s => s.ex))]) if (!EX.some(e => slug(nom(e[0])) === slug(nom(n)))) EX.push([n, m]);
for (const [n] of EX) if (!exInfo({ name: n })) throw new Error('Pas de fiche pour ' + n);
// Le dessin de l'appli est celui d'un mouvement voisin : on ne le montre pas ici.
const SANS = new Set(['crunch-a-la-machine', 'dips-sur-chaise', 'extension-triceps-haltere', 'rowing-inverse-sous-une-table', 'squat-bulgare', 'pont-fessier', 'developpe-halteres-au-sol', 'developpe-halteres-assis', 'developpe-epaules-halteres', 'pompes-inclinees']);
const dessin = n => SANS.has(slug(nom(n))) ? '' : mvSvg(n).replace('Dessin du mouvement', 'Dessin du mouvement : ' + esc(nom(n)));
const GR = [...new Set(EX.map(e => e[1]))];
page({ file: 'exercices-musculation.html', h1: `${EX.length} exercices de musculation expliqués`, title: `${EX.length} exercices de musculation par muscle, avec dessins | GoPeck`,
  desc: `Les ${EX.length} exercices de musculation de GoPeck, classés par muscle : muscles travaillés, étapes, erreurs à éviter et dessins du mouvement.`,
  body: `<p>Chaque fiche donne les muscles travaillés, les étapes et les erreurs les plus courantes, le plus souvent avec un dessin du mouvement. Choisis un muscle :</p><ul class="som">${GR.map(g => `<li><a href="#${slug(g)}">${esc(g)}</a></li>`).join('')}</ul>
${GR.map(g => `<h2 id="${slug(g)}">${esc(g)}</h2>\n${EX.filter(e => e[1] === g).map(([n]) => { const f = exInfo({ name: n }); return `<article class="c${dessin(n) ? ' ex' : ''}" id="${slug(nom(n))}">${dessin(n)}<div><h3>${esc(nom(n))}</h3><p class="mu sm">${esc(f.m)}</p><ol>${f.s.map(t => `<li>${esc(t)}</li>`).join('')}</ol><p style="margin:0"><b>À éviter</b></p><ul>${f.e.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div></article>` }).join('\n')}`).join('\n')}
<p>Pour assembler ces exercices, regarde les <a href="programmes-musculation.html">programmes de musculation</a>.</p>
${cta('Ajoute ces exercices à tes séances, note tes charges et suis tes records.')}` });

/* ---------- calculateur (mêmes formules que goals() dans index.html) ---------- */
page({ file: 'calcul-calories-proteines.html', h1: 'Calcule tes calories et tes protéines', title: 'Calcul calories et protéines par jour en musculation | GoPeck',
  desc: 'Calculateur gratuit : estime tes calories et tes protéines par jour selon ton poids, ta taille, ton activité et ton objectif de musculation.',
  body: `<p>Remplis les cases pour estimer ce que tu peux manger par jour, que tu veuilles prendre du muscle, rester stable ou perdre du gras. Rien n’est envoyé ni enregistré.</p>
<form id="f" class="c"><label>Sexe<select name="s"><option value="m">Homme</option><option value="f">Femme</option></select></label><label>Âge<input name="a" type="number" inputmode="numeric" min="18" max="90" required placeholder="25"></label><label>Taille (cm)<input name="h" type="number" inputmode="numeric" min="130" max="220" required placeholder="175"></label><label>Poids (kg)<input name="p" type="number" inputmode="decimal" step="0.1" min="35" max="250" required placeholder="70"></label><label>Activité<select name="v"><option value="1.4">Peu actif</option><option value="1.55" selected>Moyennement actif</option><option value="1.72">Très actif</option></select></label><label>Objectif<select name="o"><option value="300">Prendre du muscle</option><option value="0">Rester stable</option><option value="-400">Perdre du gras</option></select></label><button class="btn">Calculer</button></form>
<div id="r" class="c res" role="status" hidden></div>
<h2>Comment c’est calculé</h2><p>On estime d’abord l’énergie que ton corps dépense au repos avec la formule de Mifflin-St Jeor :</p><div class="c"><p><b>Homme :</b> 10 × poids + 6,25 × taille − 5 × âge + 5</p><p style="margin:0"><b>Femme :</b> 10 × poids + 6,25 × taille − 5 × âge − 161</p></div>
<p>On multiplie ensuite par ton niveau d’activité : 1,4 si tu bouges peu, 1,55 si tu es moyennement actif, 1,72 si tu es très actif. Enfin, on ajoute 300 kcal pour prendre du muscle, ou on en retire 400 pour perdre du gras.</p>
<p>Pour les protéines, GoPeck utilise un repère simple : 2 g par kilo de poids par jour. Une personne de 70 kg vise donc 140 g.</p>
<h2>Ajuste avec ta balance</h2><p>Ce résultat est un point de départ, pas une vérité. Pèse-toi régulièrement pendant deux ou trois semaines, puis regarde la tendance. Si ton poids ne va pas dans le sens voulu, change ton total de 150 kcal environ et attends encore.</p>
<p>Ce calcul ne convient pas aux moins de 18 ans, pendant une grossesse ou l’allaitement, ni en cas de maladie ou de trouble alimentaire. Dans ces cas, demande conseil à un médecin ou à un diététicien.</p>
${cta('L’appli fait ce calcul pour toi, l’ajuste selon ton poids et compte tes repas à partir d’une photo ou d’une phrase.')}
<p>Il te manque un entraînement ? Regarde les <a href="programmes-musculation.html">programmes de musculation gratuits</a>.</p>`,
  script: `<script>
document.getElementById('f').addEventListener('submit',e=>{e.preventDefault();
const d=new FormData(e.target),n=k=>+d.get(k),p=n('p'),h=n('h'),o=n('o'),r=document.getElementById('r'),fr=x=>x.toLocaleString('fr-FR');
const keep=(10*p+6.25*h-5*n('a')+(d.get('s')==='f'?-161:5))*n('v'),k=x=>Math.round(x/10)*10;r.hidden=false;
if(o<0&&p/(h/100)**2<18.5){r.innerHTML='<p style="margin:0">Ton poids est déjà bas pour ta taille, donc on ne te propose pas de perte de poids. Pour rester stable, compte environ <b>'+fr(k(keep))+' kcal</b> par jour, et parle à un médecin si tu veux maigrir.</p>'}
else r.innerHTML='<p><b class="k">'+fr(k(keep+o))+' kcal</b>par jour pour ton objectif</p><p><b class="k">'+Math.round(p*2)+' g</b>de protéines par jour</p><p class="mu sm" style="margin:0">Pour rester stable : environ '+fr(k(keep))+' kcal.</p>';
r.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'nearest'})});
</script>
` });

fs.writeFileSync(path.join(ROOT, 'pages.css'), css);
/* ---------- confidentialité ---------- */
page({
  file: 'confidentialite.html', title: 'Confidentialité | GoPeck', h1: 'Confidentialité',
  desc: 'Ce que GoPeck enregistre, pourquoi, avec qui c’est partagé, et comment récupérer ou effacer tes données.',
  body: `<p>GoPeck sert à suivre tes séances, tes repas et tes progrès. Cette page dit ce qui est enregistré, pourquoi, et comment tout effacer. Dernière mise à jour : 29 décembre 2026.</p>
<section class="c"><h2 style="margin-top:0">En bref</h2><ul><li>Pas de publicité, pas de vente de données, pas d’outil qui te suit sur d’autres sites.</li><li>Tes données servent uniquement à faire marcher GoPeck.</li><li>Rien n’est envoyé à une IA sans ton accord.</li><li>Tu peux supprimer ton compte et tes données toi-même, à tout moment.</li></ul></section>
<h2>Ce que GoPeck enregistre</h2>
<ul><li><b>Ton compte :</b> ton email et ton mot de passe, qui est chiffré : GoPeck ne peut pas le lire. Si tu te connectes avec Google, GoPeck reçoit ton email, ton nom et ta photo de profil Google.</li>
<li><b>Ton profil :</b> prénom, sexe, date de naissance, taille, poids, objectif et niveau d’activité. Ils servent à calculer tes calories et tes protéines.</li>
<li><b>Ton suivi :</b> séances, pesées, repas, habitudes, sommeil et programme.</li>
<li><b>Tes photos :</b> photos de repas et photos de progression, dans un espace privé lié à ton compte.</li></ul>
<p>Certaines de ces informations parlent de ton corps ou de ta santé. Tu choisis de les donner, et GoPeck les utilise avec ton accord. Tu peux les modifier ou les effacer dans l’appli.</p>
<h2>Les services utilisés</h2>
<ul><li><b>Supabase</b> garde les comptes, les données et les photos.</li>
<li><b>Vercel</b> affiche le site. Comme tout hébergeur, il reçoit ton adresse IP et le type de ton appareil.</li>
<li><b>Google (Gemini)</b> analyse un repas ou écrit une fiche d’exercice, seulement si tu as donné ton accord et quand tu le demandes. Google reçoit la photo ou le texte, sans ton nom, ton email ni ton poids. Google peut s’en servir pour améliorer ses produits, et des personnes peuvent les relire. Tu peux retirer ton accord dans Paramètres. GoPeck compte tes analyses du jour, pour limiter leur nombre par personne.</li>
<li><b>Google (connexion)</b>, si tu choisis « Continuer avec Google ».</li>
<li><b>Open Food Facts</b> reçoit le nom du produit que tu cherches.</li></ul>
<p>Certains de ces services peuvent traiter des données hors de l’Union européenne.</p>
<h2>Sur ton appareil</h2>
<p>GoPeck garde sur ton appareil ta connexion, les changements pas encore envoyés et de quoi s’ouvrir sans réseau. Il n’y a pas de cookie publicitaire.</p>
<h2>Combien de temps</h2>
<p>Tes données restent tant que ton compte existe. Quand tu le supprimes, tes données et tes photos sont effacées tout de suite. Des copies de sécurité techniques peuvent rester un temps limité chez l’hébergeur.</p>
<h2 id="supprimer">Supprimer ton compte</h2>
<p>Dans GoPeck, va dans <b>Paramètres</b>, ouvre <b>Mon compte</b> et touche <b>Supprimer mon compte</b>. Tu peux d’abord télécharger une copie de tes données dans <b>Sauvegarde</b>.</p>
<h2>Tes droits</h2>
<p>Tu peux demander à voir, corriger, récupérer ou effacer tes données, et retirer ton accord. Si la réponse ne te convient pas, tu peux écrire à la <a href="https://www.cnil.fr/fr/plaintes">CNIL</a>.</p>
<h2>Âge</h2>
<p>Si tu as moins de 15 ans, demande l’accord d’un parent avant de créer un compte.</p>
<h2>Contact</h2>
<p>${CONTACT ? `Pour toute question sur tes données : <a href="mailto:${CONTACT}">${CONTACT}</a>.` : '<b>[adresse de contact à ajouter]</b>'}</p>`,
});
if (!CONTACT) console.warn('confidentialite.html : adresse de contact manquante, ne pas mettre en ligne');

const today = new Date().toISOString().slice(0, 10), all = ['', ...PAGES.map(p => p[0]), ...PR.map(p => p.file)];
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${all.map(f => `<url><loc>${SITE}${f}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
console.log(all.length + ' adresses, ' + EX.length + ' exercices');
