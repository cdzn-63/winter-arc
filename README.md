# Winter Arc

Appli personnelle de suivi : musculation, repas, habitudes, poids et photos.

- Les données restent sur l'appareil (IndexedDB), rien n'est envoyé ailleurs.
- L'IA des repas utilise une clé Google Gemini saisie dans Profil, gardée sur l'appareil.
- La recherche de produits utilise Open Food Facts.

## Comptes
Les comptes et les données passent par Supabase (`config.js` : adresse du projet et clé publishable, publiques par nature).
La base se prépare avec `supabase-setup.sql` : chaque compte ne lit et n'écrit que ses propres données et photos.
`supabase.js` est la bibliothèque officielle @supabase/supabase-js 2.121.0 (licence MIT, voir LICENSE-supabase-js).
