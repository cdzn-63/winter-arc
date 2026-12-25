/* GoPeak dans l'appli iPhone : fonctions que le site ne peut pas avoir. Ce fichier n'existe pas sur le site. */
(() => {
  const P = window.Capacitor.registerPlugin('GoPeak');
  const calme = p => p.catch(() => {});
  window.__native = {
    site: 'https://gopeak-sport.vercel.app/',
    retour: 'fr.gopeak.app://connexion',
    // widget : les habitudes de la semaine
    widget: o => calme(P.widget({ data: JSON.stringify(o) })),
    widgetVide: () => calme(P.widget({ data: '' })),
    // fin du repos, annoncée même écran verrouillé
    repos: secondes => calme(P.repos({ secondes })),
    reposStop: () => calme(P.reposStop()),
    // feuille de partage de l'iPhone
    partager: (nom, texte) => P.partager({ nom, texte }),
    // page de connexion Google dans une fenêtre sécurisée ; rend l'adresse de retour
    connexion: async url => (await P.connexion({ url, schema: 'fr.gopeak.app' })).url,
  };
})();
