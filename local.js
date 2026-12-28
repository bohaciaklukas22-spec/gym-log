/* Everything is stored in this phone (IndexedDB). This file gives the app the same storage calls it had inside Claude. */
(() => {
  const PRE = 'data/users/me/lists/', subs = [], urls = {}; let dbp = null, blobs = {};
  const open = () => dbp ??= new Promise((ok, no) => {
    const r = indexedDB.open('gym-log', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('docs'); r.result.createObjectStore('blobs'); };
    r.onsuccess = () => { r.result.onclose = r.result.onversionchange = () => { r.result.close(); dbp = null; }; ok(r.result); }; r.onerror = () => { dbp = null; no(r.error); };
  });
  /* iOS sometimes drops the connection while the app sleeps, so every job gets a second try on a fresh one */
  const tx = async (mode, job, again = true) => {
    try { const d = await open(); return await new Promise((ok, no) => { const t = d.transaction(['docs', 'blobs'], mode), out = job(t.objectStore('docs'), t.objectStore('blobs')); t.oncomplete = () => ok(out?.result ?? out); t.onerror = t.onabort = () => no(t.error || new Error('storage')); }); }
    catch (e) { if (e?.name === 'QuotaExceededError') throw Object.assign(new Error('full'), { code: 'quota_exceeded' }); if (!again) throw e; dbp = null; return tx(mode, job, false); }
  };
  const all = async (store, pre = '') => { const o = {}; await tx('readonly', (a, b) => { (store === 'docs' ? a : b).openCursor().onsuccess = e => { const c = e.target.result; if (c) { if (c.key.startsWith(pre)) o[c.key.slice(pre.length)] = c.value; c.continue(); } }; }); return o; };
  const fire = async col => { const o = await all('docs', col + '/'), docs = Object.keys(o).map(id => ({ id, data: () => o[id] })); subs.filter(s => s.col === col).forEach(s => s.cb({ docs, metadata: { fromCache: false } })); };
  const up = p => p.split('/').slice(0, -1).join('/');
  const db = {
    doc: p => ({ async set(v) { await tx('readwrite', d => { d.put(v, p); }); await fire(up(p)); }, async delete() { await tx('readwrite', d => { d.delete(p); }); await fire(up(p)); } }),
    collection: col => ({ onSnapshot(cb, bad) { subs.push({ col, cb }); fire(col).catch(e => bad?.(e)); } })
  };
  const show = (id, b) => { blobs[id] = b; urls[id] = URL.createObjectURL(b); };
  const assets = {
    async upload(b) { const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); await tx('readwrite', (d, s) => { s.put(b, id); }); show(id, b); return { id }; },
    async delete(id) { await tx('readwrite', (d, s) => { s.delete(id); }); if (urls[id]) URL.revokeObjectURL(urls[id]); delete urls[id]; delete blobs[id]; }
  };
  const phone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const downloads = {
    async save({ filename, data }) {
      const type = filename.endsWith('.png') ? 'image/png' : filename.endsWith('.csv') ? 'text/csv' : 'application/json', file = new File([data], filename, { type });
      if (phone && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e?.name === 'AbortError') throw Object.assign(new Error('declined'), { code: 'declined' }); } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
    }
  };
  let good = true; const caps = { db, assets, downloads, user: { id: async () => 'me' } };
  window.claude = { use: async k => { if (!good) throw new Error('no storage'); return caps[k]; } };
  const b64 = b => new Promise((ok, no) => { const r = new FileReader; r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(b); });
  window.LOCAL = {
    phone, standalone: navigator.standalone === true || matchMedia('(display-mode: standalone)').matches,
    pic: id => urls[id] || '',
    async photos(ids) { await LOCAL.pics; const o = {}; for (const i of ids) if (blobs[i]) o[i] = await b64(blobs[i]); return o; },
    restore(docs, photos) { return tx('readwrite', (d, s) => { for (const [p, v] of docs) d.put(v, PRE + p); for (const [i, b] of photos) s.put(b, i); }); }
  };
  const start = () => { const s = document.createElement('script'); s.src = 'app.js'; document.body.append(s); };
  open().catch(() => { good = false; }).finally(start);
  LOCAL.pics = all('blobs').then(o => { for (const i in o) if (!urls[i]) show(i, o[i]); document.dispatchEvent(new Event('pics')); }).catch(() => {}); // photos come later, the start does not wait for them
  navigator.storage?.persist?.().catch(() => {});
  /* a new version downloads in the background and then tells the app, which restarts itself at a safe moment */
  if ('serviceWorker' in navigator) {
    const sw = navigator.serviceWorker; let had = !!sw.controller, asked = 0; const look = () => sw.getRegistration().then(r => r?.update()).catch(() => {});
    sw.addEventListener('controllerchange', () => { if (had) { LOCAL.ready = true; document.dispatchEvent(new Event('newversion')); } had = true; });
    sw.register('sw.js', { updateViaCache: 'none' }).then(() => { asked = Date.now(); return look(); }).catch(() => {});
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - asked > 6e4) { asked = Date.now(); look(); } });
    LOCAL.check = async () => { const r = await sw.getRegistration(); if (!r) throw 0; await r.update(); if (await LOCAL.stale()) LOCAL.ready = true; return !!(r.installing || r.waiting || LOCAL.ready); };
    LOCAL.stale = async () => { const k = (await caches.keys()).filter(n => n.startsWith('gym-log-')); return k.length > 0 && !k.includes('gym-log-' + LOCAL.v); };
  }
})();
