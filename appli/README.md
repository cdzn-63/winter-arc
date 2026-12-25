# Appli iPhone GoPeak

La même appli que le site, dans une vraie appli iPhone (Capacitor), avec en plus :
le widget des habitudes, la fin du repos annoncée même écran verrouillé, et le partage de la sauvegarde.

- `npm ci && npm run preparer` : copie le site dans `www/` et met à jour le projet Xcode.
- `natif.js` : lien entre le site et le code Swift (`window.__native`, absent sur le site).
- `ios/App/App/GoPeakPlugin.swift` : fonctions iPhone. `ios/App/Widget/` : le widget.
- La fabrication se fait sur GitHub (`.github/workflows/appli-ios.yml`), sans Mac.

Avant l'envoi à Apple : compte développeur, groupe `group.fr.gopeak.app` à déclarer,
`fr.gopeak.app://connexion` à ajouter dans Supabase > Authentication > URL Configuration.
