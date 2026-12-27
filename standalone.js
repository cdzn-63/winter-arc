/* GoPeak hors de Claude.
   Avec config.js (Supabase) : chaque personne a un compte, ses données et ses photos sont dans son compte.
   Sans config.js : données sur l'appareil (IndexedDB).
   IA des repas : Gemini, avec la clé gratuite de chaque personne, gardée sur son appareil. */
(() => {
  if (window.claude) return;
  window.__standalone = true;
  const CFG = window.WA_CONFIG || null;
  const uid = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');

  /* ---------- stockage de l'appareil (mode sans compte, et ancienne version à récupérer) ---------- */
  const open = () => new Promise((res, rej) => {
    const r = indexedDB.open('winter-arc', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('docs'); r.result.createObjectStore('blobs') };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  let dbp = null; const idb = () => dbp || (dbp = open());
  const tx = async (store, mode, fn) => { const d = await idb(); return new Promise((res, rej) => { const t = d.transaction(store, mode), s = t.objectStore(store); const out = fn(s); t.oncomplete = () => res(out && 'result' in out ? out.result : out); t.onerror = () => rej(t.error) }) };
  const iget = (store, k) => tx(store, 'readonly', s => s.get(k));
  const iset = (store, k, v) => tx(store, 'readwrite', s => s.put(v, k));
  const idel = (store, k) => tx(store, 'readwrite', s => s.delete(k));
  const iall = async (store, prefix) => { const d = await idb(); return new Promise((res, rej) => { const t = d.transaction(store, 'readonly'), out = []; const r = t.objectStore(store).openCursor(IDBKeyRange.bound(prefix, prefix + '\uffff')); r.onsuccess = () => { const c = r.result; if (c) { if (!c.key.slice(prefix.length).includes('/')) out.push(c.value); c.continue() } else res(out) }; r.onerror = () => rej(r.error) }) };
  const iblobs = async () => { const d = await idb(), out = new Map(); await new Promise(res => { const r = d.transaction('blobs', 'readonly').objectStore('blobs').openCursor(); r.onsuccess = () => { const c = r.result; if (c) { out.set(c.key, c.value); c.continue() } else res() }; r.onerror = () => res() }); return out };

  const urls = new Map();
  window.__blobURL = id => urls.get(id) || '';

  /* ---------- IA : Gemini ---------- */
  const KEY = 'wa-gemini-key';
  window.__aiKey = { get: () => { try { return localStorage.getItem(KEY) || '' } catch (e) { return '' } }, set: v => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY) } catch (e) {} } };
  const b64 = blob => new Promise(res => { const f = new FileReader(); f.onload = () => res(String(f.result).split(',')[1]); f.readAsDataURL(blob) });
  const sample = {
    async limits() { return { images: !!(window.__aiKey.get() || window.__relay) } },
    async json(prompt, o = {}) {
      const key = window.__aiKey.get(); if (!key && !window.__relay) throw { code: 'na' };
      const parts = [{ text: prompt }];
      for (const im of o.images || []) parts.push({ inline_data: { mime_type: im.type || 'image/jpeg', data: await b64(im) } });
      // réflexion au minimum : réponse plus rapide (si le modèle refuse ce réglage, on réessaie sans)
      const payload = (think, model) => JSON.stringify({ model, contents: [{ parts }], generationConfig: { responseMimeType: 'application/json', temperature: 0.2, ...(think ? { thinkingConfig: { thinkingLevel: 'low' } } : {}) } });
      // avec sa propre clé : direct ; sinon : relais du site (clé partagée, gardée dans Supabase)
      const call = async (think, model) => key
        ? fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: payload(think, model) })
        : window.__relay(payload(think, model));
      // si un modèle est saturé, on passe au suivant
      const MODELS = ['gemini-flash-latest', 'gemini-flash-lite-latest'];
      let r;
      for (const model of MODELS) {
        r = await call(true, model);
        if (r.status === 400) { const t = await r.clone().text(); if (/thinking/i.test(t)) r = await call(false, model) }
        if ([429, 500, 502, 503, 504].includes(r.status)) {
          if (r.status === 503 && !key && /nokey/.test(await r.clone().text())) break;
          await new Promise(w => setTimeout(w, 1200)); r = await call(true, model);
          if (r.status === 400) { const t = await r.clone().text(); if (/thinking/i.test(t)) r = await call(false, model) }
        }
        if (r.ok || ![404, 429, 500, 502, 503, 504].includes(r.status)) break;
      }
      if (r.status === 429) throw { code: 'rate_limited' };
      if (r.status === 503 && !key && /nokey/.test(await r.clone().text())) throw { code: 'na' };
      if (r.status === 404) throw { code: 'na' };
      if (r.status >= 500) throw { code: 'busy' };
      if (r.status === 400 || r.status === 401 || r.status === 403) throw { code: 'key' };
      if (!r.ok) throw { code: 'http', status: r.status };
      const j = await r.json(), t = j?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
      try { return JSON.parse(t) } catch (e) { const m = t.match(/\{[\s\S]*\}/); if (m) return JSON.parse(m[0]); throw { code: 'parse' } }
    },
  };

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

  /* ---------- mode sans compte ---------- */
  if (!CFG || !window.supabase) {
    const doc = path => ({
      async get() { const v = await iget('docs', path); return { exists: v !== undefined, data: () => v, metadata: {} } },
      set: v => iset('docs', path, JSON.parse(JSON.stringify(v))),
      delete: () => idel('docs', path),
    });
    const collection = path => ({ doc: id => doc(path + '/' + id), async get() { const v = await iall('docs', path + '/'); return { docs: v.map(x => ({ data: () => x })) } } });
    window.__blobReady = (async () => { try { for (const [k, b] of await iblobs()) urls.set(k, URL.createObjectURL(b)) } catch (e) {} })();
    const putBlob = async (id, blob) => { await iset('blobs', id, blob); urls.set(id, URL.createObjectURL(blob)); return { id } };
    window.__putBlob = putBlob;
    window.__getBlob = id => iget('blobs', id);
    window.claude = {
      async use(name) {
        if (name === 'db') return { collection };
        if (name === 'user') return { id: async () => 'me' };
        if (name === 'assets') return { upload: b => putBlob(uid(), b), delete: async id => { await idel('blobs', id); urls.delete(id) } };
        if (name === 'sample') return sample;
        return null;
      },
    };
    return;
  }

  /* ---------- mode comptes (Supabase) ---------- */
  window.__cloud = true;
  const NAT = window.__native || null;   // présent seulement dans l'appli iPhone
  const sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'wa-auth', ...(NAT ? { flowType: 'pkce', detectSessionInUrl: false } : {}) } });
  let me = null;                      // l'utilisateur connecté
  const mem = new Map();              // path -> données
  const pending = new Map();          // écritures pas encore arrivées
  const flush = async () => {
    for (const [path, v] of [...pending]) {
      const q = v === null ? sb.from('docs').delete().eq('path', path) : sb.from('docs').upsert({ path, data: v, updated_at: new Date().toISOString() }, { onConflict: 'user_id,path' });
      const { error } = await q;
      if (!error && pending.get(path) === v) pending.delete(path);
    }
    save();
  };
  let busy = false, again = false, tmr = 0;
  const save = () => { try { localStorage.setItem('wa-pending', JSON.stringify([...pending])) } catch (e) {} };
  const run = async () => { if (stopped) return; if (busy) { again = true; return } busy = true; try { await flush() } catch (e) {} busy = false; if (again) { again = false; run() } };
  let stopped = false;                // vrai pendant la suppression du compte : plus rien ne part
  const write = (path, v) => { if (stopped) return; pending.set(path, v); save(); clearTimeout(tmr); tmr = setTimeout(run, 250) };
  setInterval(() => { if (pending.size) run() }, 15000);
  window.__sync = async () => { clearTimeout(tmr); for (let i = 0; i < 3 && pending.size; i++) { while (busy) await new Promise(r => setTimeout(r, 100)); await flush().catch(() => {}) } return pending.size === 0 };
  addEventListener('visibilitychange', () => { if (document.hidden && pending.size) run() });
  addEventListener('online', () => { if (pending.size) run() });

  const doc = path => ({
    async get() { const v = mem.get(path); return { exists: v !== undefined, data: () => v, metadata: {} } },
    async set(v) { v = JSON.parse(JSON.stringify(v)); mem.set(path, v); write(path, v) },
    async delete() { mem.delete(path); write(path, null) },
  });
  const collection = path => ({
    doc: id => doc(path + '/' + id),
    async get() { const p = path + '/', out = []; for (const [k, v] of mem) if (k.startsWith(p) && !k.slice(p.length).includes('/')) out.push(v); return { docs: out.map(x => ({ data: () => x })) } },
  });

  const loadAll = async () => {
    mem.clear();
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from('docs').select('path,data').range(from, from + 999);
      if (error) throw error;
      for (const r of data) mem.set(r.path, r.data);
      if (data.length < 1000) break;
    }
    try { for (const [p, v] of JSON.parse(localStorage.getItem('wa-pending') || '[]')) { pending.set(p, v); v === null ? mem.delete(p) : mem.set(p, v) } } catch (e) {}
    if (pending.size) run();
  };
  const loadPhotos = async () => {
    const names = [];
    for (let off = 0; ; off += 1000) {
      const { data, error } = await sb.storage.from('photos').list(me.id, { limit: 1000, offset: off });
      if (error || !data) break;
      names.push(...data.filter(f => f.id).map(f => f.name));
      if (data.length < 1000) break;
    }
    for (let i = 0; i < names.length; i += 100) {
      const part = names.slice(i, i + 100);
      const { data } = await sb.storage.from('photos').createSignedUrls(part.map(n => me.id + '/' + n), 60 * 60 * 24 * 7);
      (data || []).forEach((d, j) => { if (d.signedUrl) urls.set(part[j], d.signedUrl) });
    }
  };
  /* supprimer le compte : photos, puis compte (ses données partent avec), puis copies de cet appareil */
  const removeAccount = async () => {
    const ready = await sb.rpc('supprimer_mon_compte', { confirmer: false });   // n'efface rien, vérifie que c'est possible
    if (ready.error) throw { code: ready.error.code === 'PGRST202' ? 'absent' : 'net' };
    stopped = true; clearTimeout(tmr);
    try {
      for (let i = 0; busy && i < 100; i++) await new Promise(r => setTimeout(r, 100));
      const box = sb.storage.from('photos');
      for (;;) {
        const { data, error } = await box.list(me.id, { limit: 100 });
        if (error) throw { code: 'photos' };
        const files = data.filter(f => f.id).map(f => me.id + '/' + f.name);
        if (!files.length) break;
        const del = await box.remove(files);
        if (del.error || !(del.data || []).length) throw { code: 'photos' };
      }
      const { error } = await sb.rpc('supprimer_mon_compte', { confirmer: true });
      if (error) throw { code: 'net' };
    } catch (e) { stopped = false; if (pending.size) run(); throw e }
    if (NAT) await NAT.widgetVide();
    pending.clear(); mem.clear();
    try { localStorage.removeItem('wa-pending'); localStorage.removeItem(KEY) } catch (e) {}
    try { (await idb()).close(); await new Promise(r => { const q = indexedDB.deleteDatabase('winter-arc'); q.onsuccess = q.onerror = q.onblocked = r }) } catch (e) {}
    await sb.auth.signOut({ scope: 'local' }).catch(() => {});
    try { localStorage.removeItem('wa-auth') } catch (e) {}
  };
  const putBlob = async (id, blob) => {
    const { error } = await sb.storage.from('photos').upload(me.id + '/' + id, blob, { contentType: blob.type || 'image/jpeg', upsert: true });
    if (error) throw error;
    urls.set(id, URL.createObjectURL(blob)); return { id };
  };
  window.__putBlob = putBlob;
  window.__relay = async body => { const { data: { session } } = await sb.auth.getSession(); return fetch(CFG.url + '/functions/v1/gemini', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: CFG.key, Authorization: 'Bearer ' + (session?.access_token || '') }, body }) };
  window.__getBlob = async id => { const { data } = await sb.storage.from('photos').download(me.id + '/' + id); return data || null };

  /* données laissées sur cet appareil par la version sans compte */
  window.__localTransfer = async () => {
    try {
      const core = await iget('docs', 'data/users/me/core'); if (!core) return null;
      const g = k => iget('docs', 'data/users/me/' + k), L = k => iall('docs', 'data/users/me/lists/' + k + '/');
      const [wk, wt, dr, sessions, meals, photos, bl] = await Promise.all([g('weeks'), g('weights'), g('draft'), L('sessions'), L('meals'), L('photos'), iblobs()]);
      const blobs = {}; for (const [k, b] of bl) blobs[k] = URL.createObjectURL(b);
      return { wa: 'transfer', v: 2, core, weeks: wk?.weeks || {}, weights: wt?.list || [], draft: dr?.d || null, sessions, meals, photos, blobs };
    } catch (e) { return null }
  };
  window.__hasLocal = (async () => { try { return !!(await iget('docs', 'data/users/me/core')) } catch (e) { return false } })();

  /* ---------- écran de connexion ---------- */
  const css = `#wa-auth{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:calc(env(safe-area-inset-top,0px) + 24px) 24px calc(env(safe-area-inset-bottom,0px) + 24px);background:#0c0c0d url(fonds/barre.jpg) 50% 0/cover;color:#fff;font:17px/1.4 -apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif}
#wa-auth form{width:100%;max-width:360px;display:flex;flex-direction:column;gap:12px;padding:24px;border-radius:30px;background:linear-gradient(145deg,rgba(255,255,255,.2),rgba(255,255,255,.07) 45%,rgba(255,255,255,.12));-webkit-backdrop-filter:blur(18px) saturate(155%) brightness(.62);backdrop-filter:blur(18px) saturate(155%) brightness(.62);box-shadow:inset 0 1px 0 rgba(255,255,255,.5),inset 1px 0 0 rgba(255,255,255,.2),inset 0 -1px 0 rgba(255,255,255,.16),inset 0 10px 22px -14px rgba(255,255,255,.55),0 14px 34px -14px rgba(0,0,0,.6)}
#wa-auth h1{margin:0;font-size:34px;letter-spacing:-.02em}#wa-auth p{margin:0;color:rgba(255,255,255,.8);font-size:15px}
#wa-auth input{font:inherit;color:inherit;padding:14px 16px;border-radius:16px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.12);outline:none}
#wa-auth input:focus{border-color:#fff}#wa-auth input::placeholder{color:rgba(255,255,255,.72)}
#wa-auth button{font:inherit;min-height:50px;border-radius:99px;border:0;cursor:pointer}
#wa-auth .go{background:linear-gradient(145deg,rgba(255,255,255,.97),rgba(255,255,255,.86));color:#111;font-weight:650}#wa-auth .alt{background:transparent;color:#fff}
#wa-auth .bk{align-self:flex-start;min-height:36px!important;padding:0 4px}#wa-auth .or{display:flex;align-items:center;gap:10px;margin:6px 0 2px;color:rgba(255,255,255,.75);font-size:13px}#wa-auth .or::before,#wa-auth .or::after{content:"";flex:1;height:1px;background:rgba(255,255,255,.14)}#wa-auth .sso{display:flex;align-items:center;justify-content:center;gap:10px;background:rgba(255,255,255,.15);box-shadow:inset 0 1px 0 rgba(255,255,255,.32);color:#fff;font-weight:600}
@font-face{font-family:'GPeak';src:url(data:font/woff2;base64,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) format('woff2');font-weight:100 900;font-display:block}.pk{font-family:'GPeak',system-ui;font-weight:600;letter-spacing:.02em}
#wa-auth{flex-direction:column;justify-content:flex-start;overflow-y:auto;-webkit-overflow-scrolling:touch}#wa-auth form{flex:none;margin:auto 0}
#wa-auth .msg{min-height:20px;font-size:15px;color:#ff8a80}#wa-auth .msg.bad{color:#ff8d8d}`;
  const PV = CFG.providers || {};
  // Présentation visible sans compte, sous le formulaire : pour les nouveaux visiteurs et pour Google.
  const ABOUT = `<section class="about"><h2>GoPeak, ton suivi de musculation et de repas</h2><p>GoPeak réunit tes séances, ton alimentation et tes progrès au même endroit, à la salle comme à la maison.</p><ul>
<li><h3>Muscu</h3><p>Suis un programme ou crée tes séances. Note tes charges et tes répétitions, avec un minuteur de repos et une fiche pour les exercices.</p></li>
<li><h3>Alimentation</h3><p>Ajoute un repas en photo ou en quelques mots. GoPeak estime les calories, les protéines, les glucides et les lipides, et tu peux corriger.</p></li>
<li><h3>Suivi</h3><p>Regarde ton poids, tes records et tes photos de progression évoluer.</p></li>
<li><h3>Objectifs et habitudes</h3><p>Prise de muscle, maintien ou perte de poids&nbsp;: coche chaque jour tes habitudes, comme le sommeil ou l’hydratation.</p></li>
</ul><h2 style="margin-top:32px">À lire sans compte</h2><p class="lk"><a href="programmes-musculation.html">Programmes de musculation gratuits</a><a href="exercices-musculation.html">Exercices expliqués en dessins</a><a href="calcul-calories-proteines.html">Calcul des calories et des protéines</a><a href="confidentialite.html">Confidentialité</a></p></section>`;
  window.__aboutH = ABOUT;
  let guestOk; window.__guest = new Promise(r => { guestOk = r });   // vrai : personne n'est connecté sur cet appareil
  // La page montre d'abord le quiz ; cet écran s'ouvre à la fin (up = true) ou avec « Déjà un compte ? »
  const showLogin = () => new Promise(resolve => { window.__login = up => {
    if (document.getElementById('wa-auth')) return;
    const quiz = !!up;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const w = document.createElement('div'); w.id = 'wa-auth';
    let signup = quiz;
    const quit = () => { w.remove(); st.remove(); document.body.style.overflow = '' };
    document.body.style.overflow = 'hidden';
    const draw = () => {
      w.innerHTML = `<form novalidate><button class="alt bk" type="button" data-k="bk">‹ Retour</button><h1 aria-label="GoPeak"><svg viewBox="0 0 256 110" width="1.84em" height=".79em" aria-hidden="true" style="vertical-align:-.06em;margin-right:.14em"><rect x="60" y="44" width="96" height="22" rx="11" fill="currentColor"/><path d="M100 16 A42 42 0 1 0 104 84 L104 66" fill="none" stroke="currentColor" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/><circle cx="196" cy="55" r="40" fill="none" stroke="currentColor" stroke-width="18"/></svg><span class="pk">PEAK</span></h1><p>${signup ? 'Dernière étape : crée ton compte pour enregistrer tes réponses et les retrouver sur tous tes appareils.' : 'Connecte-toi pour retrouver tes données.'}</p>
<input name="e" type="email" autocomplete="email" inputmode="email" placeholder="Email" required aria-label="Email">
<input name="p" type="password" autocomplete="${signup ? 'new-password' : 'current-password'}" placeholder="Mot de passe${signup ? ' (8 caractères min.)' : ''}" required minlength="${signup ? 8 : 1}" aria-label="Mot de passe">
<div class="msg" role="status"></div>
<button class="go" type="submit">${signup ? 'Créer mon compte' : 'Se connecter'}</button>
<button class="alt" type="button" data-k="sw">${signup ? 'J’ai déjà un compte' : 'Créer un compte'}</button>
${signup ? '' : '<button class="alt" type="button" data-k="fg">Mot de passe oublié ?</button>'}${PV.google || PV.apple || PV.phone ? `<div class="or"><span>ou</span></div>${PV.apple ? '<button class="sso" type="button" data-k="apple"><svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.6 2.1-3.6-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.3 1.2 9.7.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.2-.8s1.9.8 3.2.8c1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.6-1-2.6-3.9zM14 5.4c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.1-.6 2.8-1.4z"/></svg>Continuer avec Apple</button>' : ''}${PV.google ? '<button class="sso" type="button" data-k="google"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1 .7-2.4 1.1-4 1.1-3.1 0-5.7-2.1-6.6-4.9h-4v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.4 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z"/></svg>Continuer avec Google</button>' : ''}${PV.phone ? '<button class="sso" type="button" data-k="phone"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M8 1.5h8A2.5 2.5 0 0 1 18.5 4v16a2.5 2.5 0 0 1-2.5 2.5H8A2.5 2.5 0 0 1 5.5 20V4A2.5 2.5 0 0 1 8 1.5zm2 17.5a.8.8 0 0 0 0 1.6h4a.8.8 0 0 0 0-1.6z"/></svg>Avec mon numéro de téléphone</button>' : ''}` : ''}</form>`;
    };
    draw(); document.body.appendChild(w);
    const msg = (t, bad) => { const m = w.querySelector('.msg'); m.textContent = t; m.classList.toggle('bad', !!bad) };
    const fr = e => { const s = String(e?.message || ''); if (/invalid login/i.test(s)) return 'Email ou mot de passe incorrect.'; if (/already registered|already exists/i.test(s)) return 'Un compte existe déjà avec cet email.'; if (/not confirmed/i.test(s)) return 'Confirme d’abord ton email (regarde ta boîte mail).'; if (/password/i.test(s)) return 'Mot de passe trop faible : 8 caractères minimum.'; if (/rate|limit/i.test(s)) return 'Trop d’essais, réessaie dans quelques minutes.'; return 'Ça n’a pas marché. Vérifie ta connexion et réessaie.' };
    w.addEventListener('click', async ev => {
      const k = ev.target.closest('button')?.dataset.k; if (!k) return;
      if (k === 'bk') { quit(); return }
      if (k === 'sw') { if (!signup && !quiz) { quit(); scrollTo(0, 0); return } signup = !signup; draw(); return }
      if (NAT && (k === 'google' || k === 'apple')) {
        msg('Ouverture…');
        try {
          const { data, error } = await sb.auth.signInWithOAuth({ provider: k, options: { redirectTo: NAT.retour, skipBrowserRedirect: true } }); if (error) throw error;
          const code = new URL(await NAT.connexion(data.url)).searchParams.get('code'); if (!code) throw new Error('code');
          const r = await sb.auth.exchangeCodeForSession(code); if (r.error) throw r.error;
          quit(); resolve(r.data.session.user);
        } catch (e) { msg('Connexion annulée ou impossible. Réessaie.', 1) }
        return;
      }
      if (k === 'google' || k === 'apple') { msg('Ouverture…'); const { error } = await sb.auth.signInWithOAuth({ provider: k, options: { redirectTo: location.origin + location.pathname } }); if (error) msg(fr(error), 1); return }
      if (k === 'phone') {
        const ph = (prompt((window.__tr||String)('Ton numéro de téléphone (ex : 06 12 34 56 78)')) || '').replace(/[\s.-]/g, ''); if (!ph) return;
        const num = ph.startsWith('+') ? ph : ph.startsWith('0') ? '+33' + ph.slice(1) : '+' + ph;
        msg('Envoi du code par SMS…'); let { error } = await sb.auth.signInWithOtp({ phone: num }); if (error) { msg(fr(error), 1); return }
        const code = (prompt((window.__tr||String)('Code reçu par SMS')) || '').trim(); if (!code) { msg(''); return }
        const r = await sb.auth.verifyOtp({ phone: num, token: code, type: 'sms' }); if (r.error || !r.data.session) { msg('Code incorrect ou expiré.', 1); return }
        quit(); resolve(r.data.session.user); return
      }
      if (k === 'fg') { const e = w.querySelector('[name=e]').value.trim(); if (!e) { msg('Écris ton email au-dessus.', 1); return }
        // depuis l'appli, le lien du mail s'ouvre sur le site : il faut un lien qui n'a pas besoin de l'appli
        const via = NAT ? window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: false, autoRefreshToken: false, storageKey: 'wa-oubli', flowType: 'implicit' } }) : sb;
        const { error } = await via.auth.resetPasswordForEmail(e, { redirectTo: NAT ? NAT.site : location.origin + location.pathname }); msg(error ? fr(error) : 'Si ce compte existe, un lien t’a été envoyé par mail.', !!error) }
    });
    w.addEventListener('submit', async ev => {
      ev.preventDefault();
      const e = w.querySelector('[name=e]').value.trim(), p = w.querySelector('[name=p]').value, b = w.querySelector('.go');
      if (!e || !p) { msg('Remplis l’email et le mot de passe.', 1); return }
      if (signup && p.length < 8) { msg('Mot de passe trop court : 8 caractères minimum.', 1); return }
      b.disabled = true; msg(signup ? 'Création du compte…' : 'Connexion…');
      const { data, error } = signup ? await sb.auth.signUp({ email: e, password: p }) : await sb.auth.signInWithPassword({ email: e, password: p });
      b.disabled = false;
      if (error) { msg(fr(error), 1); return }
      if (!data.session) { msg('Compte créé. Ouvre le mail de confirmation, puis reviens te connecter.'); signup = false; return }
      quit(); resolve(data.session.user);
    });
  } });
  const askNewPassword = () => new Promise(resolve => {
    const p = prompt((window.__tr||String)('Choisis ton nouveau mot de passe (8 caractères minimum)'));
    if (p && p.length >= 8) sb.auth.updateUser({ password: p }).then(({ error }) => { alert((window.__tr||String)(error ? 'Le mot de passe n’a pas pu être changé.' : 'Mot de passe changé.')); resolve() }); else resolve();
  });

  window.__authReady = (async () => {
    const recovery = /type=recovery/.test(location.hash);
    let { data: { session } } = await sb.auth.getSession();
    if (recovery && session) { await askNewPassword(); history.replaceState(null, '', location.pathname) }
    if (!session) { const p = showLogin(); guestOk(true); me = await p } else me = session.user;
    window.__account = { email: me.email || me.phone || (me.user_metadata && me.user_metadata.email) || '', signOut: async () => { if (NAT) await NAT.widgetVide(); await flush().catch(() => {}); try { localStorage.removeItem('wa-pending') } catch (e) {} await sb.auth.signOut(); location.reload() }, remove: removeAccount };
    await loadAll();
  })();
  window.__blobReady = window.__authReady.then(loadPhotos).catch(() => {});

  window.claude = {
    async use(name) {
      if (name === 'db') { await window.__authReady; return { collection } }
      if (name === 'user') { await window.__authReady; return { id: async () => 'me' } }
      if (name === 'assets') { await window.__authReady; return { upload: b => putBlob(uid(), b), delete: async id => { await sb.storage.from('photos').remove([me.id + '/' + id]); urls.delete(id) } } }
      if (name === 'sample') return sample;
      return null;
    },
  };
})();

// Tirer vers le bas en haut de page pour actualiser (comme dans les applis iPhone).
(() => {
  const TH = 72, MAX = 110;
  let y0 = null, d = 0, busy = false, el = null;
  const ui = () => {
    if (el) return el;
    el = document.createElement('div');
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 6px);z-index:60;width:34px;height:34px;margin-left:-17px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--sf,#1a1817);box-shadow:0 0 0 .5px var(--ln,rgba(128,128,128,.3)),0 4px 12px rgba(0,0,0,.2);opacity:0;transform:translateY(-44px);pointer-events:none;transition:none';
    el.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff3b30" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/></svg>';
    document.body.appendChild(el);
    return el;
  };
  const blocked = t => document.getElementById('sh')?.classList.contains('on') || document.getElementById('wa-auth') ||
    (t.closest && t.closest('nav,input,textarea,select,[contenteditable]'));
  const show = (p, spin) => {
    const e = ui(), k = Math.min(p / TH, 1);
    e.style.transition = spin ? 'transform .2s,opacity .2s' : 'none';
    e.style.opacity = String(k);
    e.style.transform = `translateY(${Math.min(p, MAX) * .55 - 44 + (spin ? 0 : 0)}px) rotate(${spin ? 0 : k * 270}deg)`;
    e.firstChild.style.animation = spin ? 'waspin .8s linear infinite' : '';
  };
  const st = document.createElement('style');
  st.textContent = '@keyframes waspin{to{transform:rotate(360deg)}}';
  document.head.appendChild(st);
  addEventListener('touchstart', e => {
    if (busy || e.touches.length !== 1 || (document.scrollingElement?.scrollTop || 0) > 0 || blocked(e.target)) { y0 = null; return }
    y0 = e.touches[0].clientY; d = 0;
  }, { passive: true });
  addEventListener('touchmove', e => {
    if (y0 === null) return;
    d = (e.touches[0].clientY - y0) * .6;
    if (d <= 0 || (document.scrollingElement?.scrollTop || 0) > 0) { d = 0; show(0); return }
    show(d);
  }, { passive: true });
  addEventListener('touchend', async () => {
    if (y0 === null) return;
    y0 = null;
    if (d < TH) { const e = ui(); e.style.transition = 'transform .2s,opacity .2s'; e.style.opacity = '0'; e.style.transform = 'translateY(-44px)'; return }
    busy = true; show(TH, true);
    try { if (window.__sync) await Promise.race([window.__sync(), new Promise(r => setTimeout(r, 4000))]) } catch (e) {}
    try { const r = await navigator.serviceWorker?.getRegistration(); await r?.update() } catch (e) {}
    location.reload();
  }, { passive: true });
})();
