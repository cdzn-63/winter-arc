// Fabrique langues/xx.json à partir de outils/langues/fr.txt (une phrase par ligne) et outils/langues/xx.txt (même ordre).
// {} = une partie variable, (s) = pluriel facultatif en français, [a|b] = singulier|pluriel dans la traduction.
const fs = require('fs'), path = require('path'), d = path.join(__dirname, 'langues'), o = path.join(__dirname, '..', 'langues');
const lire = f => fs.readFileSync(path.join(d, f), 'utf8').replace(/\n$/, '').split('\n'), fr = lire('fr.txt');
fs.mkdirSync(o, { recursive: true });
for (const f of fs.readdirSync(d)) {
  const l = f.replace('.txt', ''); if (l === 'fr') continue;
  const t = lire(f); if (t.length !== fr.length) throw new Error(`${f} : ${t.length} lignes au lieu de ${fr.length}`);
  const m = {}; fr.forEach((k, i) => {
    if (!t[i].trim()) throw new Error(`${f} ligne ${i + 1} vide : ${k}`);
    if ((k.match(/\{\}/g) || []).length !== (t[i].match(/\{\d?\}/g) || []).length) throw new Error(`${f} ligne ${i + 1} : parties variables différentes : ${k} / ${t[i]}`);
    if (!(k in m)) m[k] = t[i];
  });
  fs.writeFileSync(path.join(o, l + '.json'), JSON.stringify(m)); console.log(l, Object.keys(m).length);
}
