// GoPeak : widget pour l'appli Scriptable (iPhone). Le code ci-dessous est personnel : ne le partage pas.
const CLE = '__CLE__', URL_API = '__URL__/rest/v1/rpc/widget_gopeak', PUBLIQUE = '__PUB__', SITE = '__SITE__';
const ROUGE = new Color('#ff3b30');
const dyn = (a, b) => Color.dynamic(new Color(a), new Color(b));
const FOND = dyn('#ffffff', '#000000'), TEXTE = dyn('#111111', '#f2f2f2'), GRIS = dyn('#6b6b6b', '#a0a0a0'), PISTE = dyn('#e4e4e4', '#2b2b2b');
const deux = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate());
const jour = new Date(), AUJ = iso(jour);
const lundi = new Date(jour); lundi.setDate(jour.getDate() - (jour.getDay() + 6) % 7);
const SEMAINE = [0, 1, 2, 3, 4, 5, 6].map(i => { const d = new Date(lundi); d.setDate(lundi.getDate() + i); return iso(d) });
const milliers = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u202f');

const fm = FileManager.local(), copie = fm.joinPath(fm.documentsDirectory(), 'gopeak-widget.json');
let d = null, erreur = '';
try {
  const r = new Request(URL_API);
  r.method = 'POST'; r.timeoutInterval = 12;
  r.headers = { apikey: PUBLIQUE, 'Content-Type': 'application/json' };
  r.body = JSON.stringify({ k: CLE });
  const rep = await r.loadJSON();
  if (rep && Array.isArray(rep.habits)) { d = rep; fm.writeString(copie, JSON.stringify(d)) }
  else erreur = rep === null ? 'Lien coupé. Recrée ton widget dans GoPeak.' : 'GoPeak ne répond pas.';
} catch (e) { erreur = 'Pas de connexion.' }
if (!d && erreur !== 'Lien coupé. Recrée ton widget dans GoPeak.' && fm.fileExists(copie)) { try { d = JSON.parse(fm.readString(copie)) } catch (e) {} }

const w = new ListWidget();
w.backgroundColor = FOND; w.url = SITE; w.setPadding(14, 14, 14, 14);
w.refreshAfterDate = new Date(Date.now() + 15 * 60000);
const ecrire = (s, t, taille, gras, couleur) => { const x = s.addText(String(t)); x.font = gras ? Font.boldSystemFont(taille) : Font.systemFont(taille); x.textColor = couleur || TEXTE; x.lineLimit = 1; x.minimumScaleFactor = 0.7; return x };
const barre = (s, valeur, but, largeur, couleur) => {
  const p = s.addStack(); p.size = new Size(largeur, 6); p.cornerRadius = 3; p.backgroundColor = PISTE; p.layoutHorizontally();
  const l = but > 0 ? Math.min(1, valeur / but) * largeur : 0;
  if (l >= 1) { const f = p.addStack(); f.size = new Size(l, 6); f.cornerRadius = 3; f.backgroundColor = couleur }
  p.addSpacer();
};
const mesure = (s, titre, valeur, but, unite, largeur, couleur) => {
  const l = s.addStack(); l.size = new Size(largeur, 0); l.bottomAlignContent();
  ecrire(l, milliers(valeur), 17, true); l.addSpacer(3); ecrire(l, '/ ' + milliers(but) + ' ' + unite, 11, false, GRIS);
  l.addSpacer(); s.addSpacer(3); barre(s, valeur, but, largeur, couleur);
};

const famille = config.widgetFamily || 'medium';
if (!d) {
  ecrire(w, 'GoPeak', 17, true); w.addSpacer(6);
  const t = ecrire(w, erreur || 'Aucune donnée.', 13, false, GRIS); t.lineLimit = 4;
} else {
  const ajd = d.date === AUJ, kcal = ajd ? d.kcal : 0, prot = ajd ? d.prot : 0;
  const hab = d.habits, faites = hab.filter(h => h.days.includes(AUJ)).length;
  const seance = (d.plan || {})[jour.getDay()] || 'Repos';
  // Petit : la grille des habitudes. Avec « repas » dans Parameter : séance, calories et protéines.
  if (famille === 'small' && !/repas/i.test(args.widgetParameter || '')) {
    const ecran = Math.min(Device.screenSize().width, Device.screenSize().height);
    const dedans = (ecran >= 428 ? 170 : ecran >= 390 ? 158 : ecran >= 375 ? 148 : 141) - 24, pt = 8, esp = 3, nom = dedans - 7 * pt - 6 * esp - 5;
    w.setPadding(12, 12, 12, 12);
    const vues = hab.length > 8 ? hab.slice(0, 7) : hab, ecart = vues.length > 6 ? 2 : vues.length > 4 ? 5 : 9;
    const rang = (texte, gras, h, points) => {
      const l = w.addStack(); l.centerAlignContent();
      const n = l.addStack(); n.size = new Size(nom, h); n.centerAlignContent(); if (texte) ecrire(n, texte, 10, gras); n.addSpacer(); l.addSpacer(5);
      SEMAINE.forEach((j, i) => { if (i) l.addSpacer(esp); const p = l.addStack(); p.size = new Size(pt, h === 11 ? 11 : pt); p.centerAlignContent(); points(p, j, i) });
    };
    w.addSpacer();
    rang('', false, 11, (p, j, i) => { const x = ecrire(p, 'LMMJVSD'[i], 8, j === AUJ, j === AUJ ? TEXTE : GRIS); x.centerAlignText() });
    for (const h of vues) {
      w.addSpacer(ecart);
      rang(h.name, false, 13, (p, j) => { const ok = h.days.includes(j); p.cornerRadius = 2.5; p.backgroundColor = ok ? ROUGE : PISTE; if (j === AUJ && !ok) { p.borderWidth = 1; p.borderColor = GRIS } });
    }
    if (vues.length < hab.length) { w.addSpacer(2); ecrire(w, '+ ' + (hab.length - vues.length) + ' autres', 9, false, GRIS) }
    if (!hab.length) { w.addSpacer(6); ecrire(w, 'Aucune habitude.', 12, false, GRIS) }
    w.addSpacer();
  } else if (famille === 'small') {
    ecrire(w, 'Aujourd’hui', 11, false, GRIS); ecrire(w, seance, 18, true); w.addSpacer();
    mesure(w, 'Calories', kcal, d.kcalGoal, 'kcal', 126, ROUGE); w.addSpacer(8);
    mesure(w, 'Protéines', prot, d.protGoal, 'g prot.', 126, TEXTE); w.addSpacer();
    ecrire(w, faites + ' / ' + hab.length + ' habitudes', 12, false, GRIS);
  } else {
    const grand = famille === 'large', r = w.addStack(); r.layoutHorizontally(); r.topAlignContent();
    const g = r.addStack(); g.layoutVertically(); g.size = new Size(122, 0);
    ecrire(g, 'Aujourd’hui', 11, false, GRIS); ecrire(g, seance, 18, true); g.addSpacer(12);
    mesure(g, 'Calories', kcal, d.kcalGoal, 'kcal', 122, ROUGE); g.addSpacer(9);
    mesure(g, 'Protéines', prot, d.protGoal, 'g prot.', 122, TEXTE);
    r.addSpacer(16);
    const c = r.addStack(); c.layoutVertically();
    const max = grand ? 12 : 5, vues = hab.length > max ? hab.slice(0, max - 1) : hab;
    ecrire(c, 'Habitudes ' + faites + ' / ' + hab.length, 11, false, GRIS); c.addSpacer(6);
    for (const h of vues) {
      const l = c.addStack(); l.centerAlignContent();
      const n = l.addStack(); n.size = new Size(76, 16); ecrire(n, h.name, 12, false); n.addSpacer(); l.addSpacer(6);
      for (const j of SEMAINE) { const p = l.addStack(); p.size = new Size(8, 8); p.cornerRadius = 4; p.backgroundColor = h.days.includes(j) ? ROUGE : PISTE; if (j === AUJ && !h.days.includes(j)) { p.borderWidth = 1; p.borderColor = GRIS } l.addSpacer(3) }
      c.addSpacer(5);
    }
    if (vues.length < hab.length) ecrire(c, '+ ' + (hab.length - vues.length) + ' autres', 11, false, GRIS);
    if (grand) w.addSpacer();
  }
}
Script.setWidget(w);
if (!config.runsInWidget) await w.presentMedium();
Script.complete();
