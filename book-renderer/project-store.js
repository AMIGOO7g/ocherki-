/* Ocherki project store: keeps the manuscript (sections, pages, photos) so a
 * reload or a closed tab never loses work. Today it writes to the browser's
 * IndexedDB; when an account server is configured (OcherkiStore.useRemote)
 * the same calls also sync to it, and the local copy stays as the offline
 * cache. Everything is asynchronous and never throws into the editor. */
(function (root) {
  'use strict';

  const DB = 'ocherki', STORE = 'projects', PHOTOS = 'photos', VERSION = 2;
  let dbPromise = null, remote = null, lastSync = null;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!root.indexedDB) { reject(new Error('IndexedDB недоступен')); return; }
      const request = root.indexedDB.open(DB, VERSION);
      request.onupgradeneeded = () => { for (const name of [STORE, PHOTOS]) if (!request.result.objectStoreNames.contains(name)) request.result.createObjectStore(name); };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return dbPromise;
  }

  function tx(mode, run, name = STORE) {
    return open().then(db => new Promise((resolve, reject) => {
      const t = db.transaction(name, mode), result = run(t.objectStore(name));
      t.oncomplete = () => resolve(result && 'result' in result ? result.result : undefined);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    }));
  }

  // Photos are large, so the manuscript keeps only a reference
  // («ocherki-photo:<key>») and each image is written once to its own store.
  const PHOTO_REF = 'ocherki-photo:';
  const photoKey = src => `${src.length}:${src.slice(22, 86)}:${src.slice(src.length >> 1, (src.length >> 1) + 64)}:${src.slice(-64)}`;
  /* v389: the editor keeps only the screen copy of a big photograph (about 1600 px); its original is written once, under its key, in
     the photos store and never written again. All windows of the constructor share one register: copy → the key of its original.
     Saving puts the original's key in place of the copy, so a copy can never take the original's place; the PDF and the book file
     take the originals from the store. The copy itself is kept beside it («screen:<key>»), so the next visit opens with copies. */
  const REG = (() => { try { const t = root.top; if (t && t.__ocPhotoReg) return t.__ocPhotoReg; const r = { copyRef: new Map(), written: new Set() }; if (t) t.__ocPhotoReg = r; return r; } catch (_) { return { copyRef: new Map(), written: new Set() }; } })();
  const written = REG.written, SCREEN = 'screen:';
  const refOf = src => typeof src !== 'string' ? null : REG.copyRef.get(src) || (src.startsWith('data:image/') && src.length > 2048 ? photoKey(src) : null);
  function detachPhotos(value, found) {
    if (Array.isArray(value)) return value.map(item => detachPhotos(item, found));
    if (value && typeof value === 'object') {
      const out = {};
      for (const [key, item] of Object.entries(value)) {
        if (typeof item === 'string' && REG.copyRef.has(item)) out[key] = PHOTO_REF + REG.copyRef.get(item);
        else if (typeof item === 'string' && item.startsWith('data:image/') && item.length > 2048) { const ref = photoKey(item); found.set(ref, item); out[key] = PHOTO_REF + ref; }
        else out[key] = detachPhotos(item, found);
      }
      return out;
    }
    return value;
  }
  // The account server (server/server.js), found by asking /api/me once.
  // Opened from disk or from a plain static server there is none, and the
  // store works locally only.
  const api = (url, options = {}) => fetch(url, { credentials: 'same-origin', ...options, headers: { 'X-Ocherki': '1', ...(options.headers || {}) } });
  const serverReady = (typeof fetch === 'function' && /^https?:$/u.test(String(root.location?.protocol || '')))
    ? api('/api/me').then(response => response.ok, () => false) : Promise.resolve(false);
  const refsOf = value => { const refs = new Set(); (function walk(item) { if (typeof item === 'string') { if (item.startsWith(PHOTO_REF)) refs.add(item.slice(PHOTO_REF.length)); } else if (item && typeof item === 'object') Object.values(item).forEach(walk); })(value); return [...refs]; };
  const serverAdapter = {
    async save(id, record) {
      const refs = refsOf(record);
      const { missing } = await (await api('/api/photos/missing', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refs }) })).json();
      for (const ref of missing || []) {
        const src = await tx('readonly', store => store.get(ref), PHOTOS);
        if (src) { const put = await api(`/api/photos?ref=${encodeURIComponent(ref)}`, { method: 'PUT', body: src }); if (!put.ok) throw new Error('photo upload failed'); }
      }
      const response = await api(`/api/projects/${encodeURIComponent(id)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(record) });
      if (!response.ok) throw new Error('project upload failed');
    },
    async load(id) {
      const response = await api(`/api/projects/${encodeURIComponent(id)}`);
      return response.ok ? response.json() : null;
    },
    async photo(ref) {
      const response = await api(`/api/photos?ref=${encodeURIComponent(ref)}`);
      return response.ok ? response.text() : null;
    },
    async list() {
      const response = await api('/api/projects');
      return response.ok ? response.json() : [];
    },
    async remove(id) { await api(`/api/projects/${encodeURIComponent(id)}`, { method: 'DELETE' }); }
  };
  const remoteReady = serverReady.then(ok => { if (ok && !remote) remote = serverAdapter; return ok; });

  async function attachPhotos(value, full) {
    const refs = new Set();
    (function walk(item) { if (typeof item === 'string') { if (item.startsWith(PHOTO_REF)) refs.add(item.slice(PHOTO_REF.length)); } else if (item && typeof item === 'object') Object.values(item).forEach(walk); })(value);
    const images = new Map();
    await Promise.all([...refs].map(async ref => {
      try {
        // v389: the screen copy when there is one (the original stays in the store until the PDF or the book file needs it)
        if (!full) { const copy = await tx('readonly', store => store.get(SCREEN + ref), PHOTOS); if (copy) { REG.copyRef.set(copy, ref); images.set(ref, copy); written.add(ref); return; } }
        let src = await tx('readonly', store => store.get(ref), PHOTOS);
        // A photo saved on another computer comes from the account and is
        // kept locally from then on.
        if (!src && remote?.photo) { src = await remote.photo(ref); if (src) await tx('readwrite', store => store.put(src, ref), PHOTOS); }
        if (src) { images.set(ref, src); written.add(ref); }
      } catch (_) {}
    }));
    return (function put(item) {
      if (typeof item === 'string') return item.startsWith(PHOTO_REF) ? images.get(item.slice(PHOTO_REF.length)) || '' : item;
      if (Array.isArray(item)) return item.map(put);
      if (item && typeof item === 'object') { const out = {}; for (const [key, inner] of Object.entries(item)) out[key] = put(inner); return out; }
      return item;
    })(value);
  }

  // Saves {savedAt, ...data} under the project id. The newest of the local
  // and remote copies wins on load.
  async function save(id, data) {
    const found = new Map(), record = { ...detachPhotos(data, found), savedAt: Date.now() };
    /* v389: once, before the first save of this version, the book as it was is kept aside (its text and the keys of its photos) */
    try { const mark = 'ocherkiBackup389:' + id; if (!root.localStorage?.getItem(mark)) { const old = await tx('readonly', store => store.get(id)); if (old) await tx('readwrite', store => store.put(old, id + BACKUP)); root.localStorage?.setItem(mark, String(Date.now())); } } catch (_) {}
    const fresh = [...found].filter(([ref]) => !written.has(ref));
    if (fresh.length) await tx('readwrite', store => { for (const [ref, src] of fresh) store.put(src, ref); }, PHOTOS);
    fresh.forEach(([ref]) => written.add(ref));
    await tx('readwrite', store => store.put(record, id));
    await remoteReady;
    if (remote) { try { await remote.save(id, record); lastSync = { ok: true, at: record.savedAt }; } catch (_) { lastSync = { ok: false, at: record.savedAt }; /* offline: local copy is kept */ } }
    return record.savedAt;
  }

  async function load(id, options) {
    let local = null, cloud = null;
    await remoteReady;
    try { local = await tx('readonly', store => store.get(id)); } catch (_) { local = null; }
    if (remote) { try { cloud = await remote.load(id); } catch (_) { cloud = null; } }
    const newest = cloud && (!local || Number(cloud.savedAt) > Number(local.savedAt)) ? cloud : local;
    return newest ? attachPhotos(newest, !!options?.originals) : null;
  }

  async function remove(id) {
    await tx('readwrite', store => store.delete(id));
    if (remote) { try { await remote.remove(id); } catch (_) {} }
  }

  // Every book of this computer and of the account: [{id, title, author,
  // pages, savedAt}], newest copy of each. Records keep a small «book»
  // summary so the list never loads photos or text.
  const summary = (id, record) => ({ id: String(id), title: String(record?.book?.title || '').trim(), author: String(record?.book?.author || '').trim(), pages: Number(record?.book?.pages) || 0, savedAt: Number(record?.savedAt) || 0 });
  async function list() {
    const books = new Map();
    try {
      await open().then(db => new Promise((resolve, reject) => {
        const t = db.transaction(STORE, 'readonly'), request = t.objectStore(STORE).openCursor();
        request.onsuccess = () => { const cursor = request.result; if (cursor) { if (String(cursor.key).endsWith(BACKUP)) { cursor.continue(); return; } books.set(String(cursor.key), summary(cursor.key, cursor.value)); cursor.continue(); } };
        t.oncomplete = resolve; t.onerror = () => reject(t.error);
      }));
    } catch (_) {}
    await remoteReady;
    if (remote?.list) { try { for (const item of await remote.list()) { const book = summary(item.id, item); if (!books.has(book.id) || book.savedAt > books.get(book.id).savedAt) books.set(book.id, book); } } catch (_) {} }
    return [...books.values()].sort((a, b) => b.savedAt - a.savedAt);
  }

  const BACKUP = '@backup-v389';
  // v389: the original is written (once) before its copy takes its place anywhere; resolves to its key
  async function keep(src, copy) {
    if (typeof src !== 'string' || typeof copy !== 'string' || !src.startsWith('data:image/') || copy === src) return null;
    const ref = photoKey(src);
    if (!written.has(ref)) { await tx('readwrite', store => store.put(src, ref), PHOTOS); written.add(ref); }
    await tx('readwrite', store => store.put(copy, SCREEN + ref), PHOTOS);
    REG.copyRef.set(copy, ref); return ref;
  }
  // the original of a screen copy (any other text is given back as it is)
  async function original(src) {
    const ref = typeof src === 'string' ? REG.copyRef.get(src) : null; if (!ref) return src;
    let out = null; try { out = await tx('readonly', store => store.get(ref), PHOTOS); } catch (_) {}
    if (!out && remote?.photo) { try { out = await remote.photo(ref); } catch (_) {} }
    return out || src;
  }
  root.OcherkiStore = Object.freeze({
    save, load, remove, list, keep, original, refOf, isCopy: src => REG.copyRef.has(src),
    // adapter: {save(id, record), load(id), photo(ref), remove(id), list()}.
    useRemote(adapter) { remote = adapter || null; },
    // Resolves to true when the book is also kept in the user's account.
    signedIn() { return remoteReady; },
    lastSync() { return lastSync; }
  });
})(typeof window !== 'undefined' ? window : globalThis);
