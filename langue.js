/* Langue du site. Le code est écrit en français ; ici, chaque texte affiché est remplacé par sa traduction (langues/xx.json).
   Un texte sans traduction reste en français. Les données enregistrées ne changent pas de langue. */
(() => {
  // code : [nom affiché, nom en français pour l'IA, « j » de jour, lettres de protéines / glucides / lipides]
  const LG = {
    fr: ['Français', 'français', 'j', 'PGL'], en: ['English', 'anglais', 'd', 'PCF'], es: ['Español', 'espagnol', 'd', 'PCG'], de: ['Deutsch', 'allemand', 'T', 'EKF'], it: ['Italiano', 'italien', 'g', 'PCG'], pt: ['Português', 'portugais', 'd', 'PCG']
  };
  const lu = () => { try { const v = localStorage.getItem('gp-lang'); return LG[v] ? v : null } catch (e) { return null } };
  const auto = () => {
    if (/bot|crawl|spider|lighthouse/i.test(navigator.userAgent)) return 'fr';   // les moteurs de recherche lisent la version française
    for (const l of navigator.languages || [navigator.language || 'fr']) { const c = String(l).slice(0, 2).toLowerCase(); if (LG[c]) return c }
    return 'en';
  };
  const code = lu() || auto(), inf = LG[code];
  document.documentElement.lang = code;
  let D = null, R = [];
  const cache = new Map(), net = s => s.replace(/[\u00a0\u202f\s]+/g, ' '), L2 = /[A-Za-zÀ-ÿ]{2}/;
  const remplir = (v, S, brut) => {
    let i = 0; const nb = S.map(x => x.replace(',', '.').trim()).find(x => /^\d+(\.\d+)?$/.test(x)), un = nb !== undefined ? +nb === 1 : !/s$/.test(brut);
    return v.replace(/\[([^|\]]*)\|([^\]]*)\]/g, (m, a, b) => un ? a : b).replace(/\{(\d?)\}/g, (m, k) => { const x = S[k === '' ? i++ : +k] ?? ''; return L2.test(x) ? tr(x) : x });
  };
  const connu = t => D[t] !== undefined || D[t.replace(/ :$/, '')] !== undefined || R.some(([re]) => re.test(t));
  const chercher = t => {
    if (D[t] !== undefined) return remplir(D[t], [], t);
    let m = t.match(/^(\d+) j( \d+ h)?$/); if (m) return m[1] + ' ' + inf[2] + (m[2] || '');
    if ((m = t.match(/^([PGL]) (\S+ g)$/))) return inf[3]['PGL'.indexOf(m[1])] + ' ' + m[2];
    for (const [re, v] of R) if ((m = t.match(re))) return remplir(v, m.slice(1), t);
    const ph = t.split(/(?<=[.!?]) (?=[A-ZÀ-Ý«])/);
    if (ph.length > 1) {   // plusieurs phrases collées : on prend chaque fois le plus long morceau connu
      const q = []; let ok = false;
      for (let a = 0; a < ph.length;) { let b = ph.length - (a ? 0 : 1); for (; b > a + 1; b--) if (connu(ph.slice(a, b).join(' '))) break; const x = ph.slice(a, b).join(' '), y = tr(x); ok = ok || x !== y; q.push(y); a = b }
      if (ok) return q.join(' ');
    }
    for (const s of [' · ', ', ']) if (t.includes(s)) { const p = t.split(s), q = p.map(x => tr(x)); if (q.some((x, i) => x !== p[i])) return q.join(s) }
    if ((m = t.match(/^([^A-Za-zÀ-ÿ{(]*)(.*?)([^A-Za-zÀ-ÿ})!?.…%]*)$/)) && (m[1] || m[3]) && L2.test(m[2])) { const x = tr(m[2]); if (x !== m[2]) return m[1] + x + m[3].replace(/^ :/, ':') }
    if ((m = t.match(/^(.+?) : (.+)$/))) { const a = tr(m[1]), b = tr(m[2]); if (a !== m[1] || b !== m[2]) return a + ': ' + b }
    return null;
  };
  const manque = window.__trManque = new Set();
  function tr(s) {
    if (!D || !s) return s;
    const t = net(s), c = t.trim(); if (!c || !/[A-Za-zÀ-ÿ]/.test(c)) return s;
    let r = cache.get(c); if (r === undefined) { r = chercher(c); if (r === null) { manque.add(c); r = c } if (cache.size > 4000) cache.clear(); cache.set(c, r) }
    return r === c ? s : (t[0] === ' ' ? ' ' : '') + r + (t.at(-1) === ' ' ? ' ' : '');
  }
  const AT = ['placeholder', 'aria-label', 'alt', 'title', 'aria-valuetext'], NON = /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/;
  const attrs = e => { for (const a of AT) { const v = e.getAttribute(a); if (v) { const x = tr(v); if (x !== v) e.setAttribute(a, x) } } };
  const texte = n => {
    const p = n.parentNode; if (!p || NON.test(p.nodeName) || (p.closest && p.closest('[translate=no]'))) return;
    if (p.nodeName === 'OPTION' && !p.hasAttribute('value')) p.setAttribute('value', p.value);   // la valeur enregistrée reste la même
    const x = tr(n.nodeValue); if (x !== n.nodeValue) n.nodeValue = x;
  };
  const passe = n => {
    if (n.nodeType === 3) { texte(n); return } if (n.nodeType !== 1 || NON.test(n.nodeName)) return;
    attrs(n); const w = document.createTreeWalker(n, 5); const l = []; while (w.nextNode()) l.push(w.currentNode);
    for (const x of l) x.nodeType === 3 ? texte(x) : attrs(x);
  };
  window.__lang = {
    code, nom: inf[1], liste: Object.entries(LG).map(([k, v]) => [k, v[0]]), choisi: !!lu(),
    loc: code === 'fr' ? 'fr-FR' : code === 'en' ? ((navigator.languages || []).find(l => /^en/i.test(l)) || 'en-GB') : code,
    garder(l) { try { localStorage.setItem('gp-lang', l) } catch (e) {} },
  };
  window.__tr = tr;
  window.__langReady = code === 'fr' ? Promise.resolve() : fetch('langues/' + code + '.json').then(r => { if (!r.ok) throw 0; return r.json() }).then(j => {
    const E = s => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
    D = {}; for (const k in j) {
      if (/\{\}|\(s\)/.test(k)) R.push([new RegExp('^' + k.split(/(\{\}|\(s\))/).map(x => x === '{}' ? '(.*?)' : x === '(s)' ? 's?' : E(x)).join('') + '$'), j[k], k.replace(/\{\}/g, '').length]);
      else D[k] = j[k];
    }
    R.sort((a, b) => b[2] - a[2]);
    passe(document.body);
    new MutationObserver(l => { for (const m of l) if (m.type === 'attributes') attrs(m.target); else for (const n of m.addedNodes) passe(n) }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-valuetext'] });
  }).catch(() => {});
})();
