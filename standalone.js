/* Winter Arc hors de Claude : données sur l'appareil (IndexedDB), photos sur l'appareil, IA via Gemini (clé gratuite de l'utilisateur). */
(() => {
  if (window.claude) return;
  window.__standalone = true;
  const open = () => new Promise((res, rej) => {
    const r = indexedDB.open('winter-arc', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('docs'); r.result.createObjectStore('blobs') };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  let dbp = null; const idb = () => dbp || (dbp = open());
  const tx = async (store, mode, fn) => { const d = await idb(); return new Promise((res, rej) => { const t = d.transaction(store, mode), s = t.objectStore(store); const out = fn(s); t.oncomplete = () => res(out && 'result' in out ? out.result : out); t.onerror = () => rej(t.error) }) };
  const get = (store, k) => tx(store, 'readonly', s => s.get(k));
  const set = (store, k, v) => tx(store, 'readwrite', s => s.put(v, k));
  const del = (store, k) => tx(store, 'readwrite', s => s.delete(k));
  const all = async (store, prefix) => { const d = await idb(); return new Promise((res, rej) => { const t = d.transaction(store, 'readonly'), out = []; const r = t.objectStore(store).openCursor(IDBKeyRange.bound(prefix, prefix + '\uffff')); r.onsuccess = () => { const c = r.result; if (c) { if (!c.key.slice(prefix.length).includes('/')) out.push(c.value); c.continue() } else res(out) }; r.onerror = () => rej(r.error) }) };
  const doc = path => ({
    async get() { const v = await get('docs', path); return { exists: v !== undefined, data: () => v, metadata: {} } },
    set: v => set('docs', path, JSON.parse(JSON.stringify(v))),
    delete: () => del('docs', path),
  });
  const collection = path => ({ doc: id => doc(path + '/' + id), async get() { const v = await all('docs', path + '/'); return { docs: v.map(x => ({ data: () => x })) } } });

  // photos: un lien local par photo, préparé au démarrage
  const urls = new Map();
  window.__blobURL = id => urls.get(id) || '';
  window.__blobReady = (async () => { try { const d = await idb(); await new Promise(res => { const r = d.transaction('blobs', 'readonly').objectStore('blobs').openCursor(); r.onsuccess = () => { const c = r.result; if (c) { urls.set(c.key, URL.createObjectURL(c.value)); c.continue() } else res() }; r.onerror = () => res() }) } catch (e) {} })();
  const putBlob = async (id, blob) => { await set('blobs', id, blob); urls.set(id, URL.createObjectURL(blob)); return { id } };
  window.__putBlob = putBlob;
  window.__getBlob = id => get('blobs', id);
  const uid = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');

  // IA : Gemini, avec la clé gratuite gardée sur cet appareil seulement
  const KEY = 'wa-gemini-key';
  window.__aiKey = { get: () => { try { return localStorage.getItem(KEY) || '' } catch (e) { return '' } }, set: v => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY) } catch (e) {} } };
  const b64 = blob => new Promise(res => { const f = new FileReader(); f.onload = () => res(String(f.result).split(',')[1]); f.readAsDataURL(blob) });
  const sample = {
    async limits() { return { images: !!window.__aiKey.get() } },
    async json(prompt, o = {}) {
      const key = window.__aiKey.get(); if (!key) throw { code: 'na' };
      const parts = [{ text: prompt }];
      for (const im of o.images || []) parts.push({ inline_data: { mime_type: im.type || 'image/jpeg', data: await b64(im) } });
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } }) });
      if (r.status === 429) throw { code: 'rate_limited' };
      if (r.status === 400 || r.status === 401 || r.status === 403) throw { code: 'key' };
      if (!r.ok) throw { code: 'http' };
      const j = await r.json(), t = j?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
      try { return JSON.parse(t) } catch (e) { const m = t.match(/\{[\s\S]*\}/); if (m) return JSON.parse(m[0]); throw { code: 'parse' } }
    },
  };

  window.claude = {
    async use(name) {
      if (name === 'db') return { collection };
      if (name === 'user') return { id: async () => 'me' };
      if (name === 'assets') return { upload: b => putBlob(uid(), b), delete: async id => { await del('blobs', id); urls.delete(id) } };
      if (name === 'sample') return sample;
      throw new Error('indisponible');
    },
  };
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
