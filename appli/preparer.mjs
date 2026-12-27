// Copie le site dans www/ pour l'appli iPhone, en ajoutant le lien vers les fonctions natives.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url)), SITE = path.join(ICI, '..'), WWW = path.join(ICI, 'www');
fs.rmSync(WWW, { recursive: true, force: true });
fs.mkdirSync(WWW);
for (const f of fs.readdirSync(SITE)) {
  if (/\.(html|css|js|png|bin)$/.test(f) && f !== 'sw.js') fs.copyFileSync(path.join(SITE, f), path.join(WWW, f));
}
fs.copyFileSync(path.join(ICI, 'node_modules/@capacitor/core/dist/capacitor.js'), path.join(WWW, 'capacitor.js'));
for (const d of ['langues', 'fonds']) fs.cpSync(path.join(SITE, d), path.join(WWW, d), { recursive: true });
fs.copyFileSync(path.join(ICI, 'natif.js'), path.join(WWW, 'natif.js'));

const page = path.join(WWW, 'index.html'), html = fs.readFileSync(page, 'utf8'), repere = '<script src="supabase.js"></script>';
if (!html.includes(repere)) throw new Error('index.html : repère introuvable');
fs.writeFileSync(page, html.replace(repere, '<script src="capacitor.js"></script>\n<script src="natif.js"></script>\n' + repere));
