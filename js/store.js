/* Margin for the web: the archive.
   Reads and writes the same files the Mac app keeps in
   ~/Library/Application Support/Margin/Archive:
     entries.json   every capture (Entry in Sources/Margin/Model/Entry.swift)
     images/        pictures and recordings the entries point to
     projects.json  a line about each project
     summaries.json story headlines Margin wrote
   Three ways in: the bundled demo, a folder opened read/write (Chrome, Edge,
   Arc: File System Access API), or a folder picked read-only (Safari, Firefox),
   where edits are kept in this browser. */

const Store = (() => {
  const DB_NAME = 'margin-web';
  let dbp = null;

  function db() {
    if (!dbp) {
      dbp = new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          req.result.createObjectStore('kv');
          req.result.createObjectStore('files');
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }
    return dbp;
  }
  async function idb(store, mode, fn) {
    const d = await db();
    return new Promise((resolve, reject) => {
      const tx = d.transaction(store, mode);
      const req = fn(tx.objectStore(store));
      tx.oncomplete = () => resolve(req && req.result);
      tx.onerror = () => reject(tx.error);
    });
  }
  const kvGet = (k) => idb('kv', 'readonly', (s) => s.get(k));
  const kvSet = (k, v) => idb('kv', 'readwrite', (s) => s.put(v, k));
  const kvDel = (k) => idb('kv', 'readwrite', (s) => s.delete(k));
  const fileGet = (k) => idb('files', 'readonly', (s) => s.get(k));
  const fileSet = (k, v) => idb('files', 'readwrite', (s) => s.put(v, k));

  /* Swift's JSONDecoder with .iso8601 refuses fractional seconds, so dates go
     back without milliseconds: 2026-03-03T17:05:00Z. */
  function isoDate(d) {
    return new Date(d).toISOString().replace(/\.\d{3}Z$/, 'Z');
  }
  function uuid() {
    return (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      return (c === 'x' ? r : (r & 3) | 8).toString(16);
    })).toUpperCase();
  }
  /* Same order and indentation as the Mac app's encoder (sortedKeys, prettyPrinted). */
  function sortKeys(v) {
    if (Array.isArray(v)) return v.map(sortKeys);
    if (v && typeof v === 'object') {
      const o = {};
      for (const k of Object.keys(v).sort()) if (v[k] !== undefined && v[k] !== null) o[k] = sortKeys(v[k]);
      return o;
    }
    return v;
  }
  const pretty = (v) => JSON.stringify(sortKeys(v), null, 2);

  /* ---------- sources ---------- */

  class Source {
    constructor() { this.urls = new Map(); this.local = new Map(); }
    get writable() { return false; }
    async readJSON() { return null; }
    async fileBlob() { return null; }
    async url(name) {
      if (!name) return null;
      if (this.urls.has(name)) return this.urls.get(name);
      const p = (async () => {
        const local = this.local.get(name) || (await fileGet(this.key + ':' + name));
        if (local) return URL.createObjectURL(local);
        return this.remoteURL(name);
      })();
      this.urls.set(name, p);
      return p;
    }
    async remoteURL(name) {
      const b = await this.fileBlob(name);
      return b ? URL.createObjectURL(b) : null;
    }
    async blob(name) {
      const local = this.local.get(name) || (await fileGet(this.key + ':' + name));
      if (local) return local;
      return this.fileBlob(name);
    }
    /* A new picture or recording: into images/ when the folder is writable,
       otherwise kept in this browser. */
    async addFile(blob, ext) {
      const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..*/, '').replace('T', '-');
      const name = `${stamp}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      this.local.set(name, blob);
      if (this.writable) await this.writeImage(name, blob);
      else await fileSet(this.key + ':' + name, blob);
      return name;
    }
    async loadEdits() { return kvGet(this.key + ':entries'); }
    async saveEntries(entries) { await kvSet(this.key + ':entries', entries); }
    async resetEdits() { await kvDel(this.key + ':entries'); }
  }

  class DemoSource extends Source {
    constructor() { super(); this.key = 'demo'; this.label = 'Demo archive'; }
    async readJSON(name) {
      const r = await fetch('demo/' + name);
      return r.ok ? r.json() : null;
    }
    async remoteURL(name) { return 'demo/images/' + encodeURIComponent(name); }
    async fileBlob(name) {
      const r = await fetch('demo/images/' + encodeURIComponent(name));
      return r.ok ? r.blob() : null;
    }
  }

  /* Read/write folder through the File System Access API. */
  class FolderSource extends Source {
    constructor(handle) {
      super();
      this.dir = handle;
      this.key = 'folder:' + handle.name;
      this.label = handle.name;
      this.backedUp = false;
    }
    get writable() { return true; }
    async readJSON(name) {
      try {
        const f = await (await this.dir.getFileHandle(name)).getFile();
        return JSON.parse(await f.text());
      } catch { return null; }
    }
    async fileBlob(name) {
      try {
        const images = await this.dir.getDirectoryHandle('images');
        return await (await images.getFileHandle(name)).getFile();
      } catch { return null; }
    }
    async writeFile(dir, name, data) {
      const h = await dir.getFileHandle(name, { create: true });
      const w = await h.createWritable();
      await w.write(data);
      await w.close();
    }
    async writeImage(name, blob) {
      const images = await this.dir.getDirectoryHandle('images', { create: true });
      await this.writeFile(images, name, blob);
    }
    async loadEdits() { return null; }
    /* The first save of a visit keeps a copy of entries.json as it was. */
    async saveEntries(entries) {
      if (!this.backedUp) {
        try {
          const old = await (await this.dir.getFileHandle('entries.json')).getFile();
          await this.writeFile(this.dir, `entries-web-backup-${Date.now()}.json`, await old.text());
        } catch { /* no entries.json yet */ }
        this.backedUp = true;
      }
      await this.writeFile(this.dir, 'entries.json', pretty(entries));
    }
    async writeJSON(name, value) { await this.writeFile(this.dir, name, pretty(value)); }
  }

  /* A folder picked with <input webkitdirectory>: read-only. */
  class FilesSource extends Source {
    constructor(files) {
      super();
      this.files = new Map();
      let root = '';
      for (const f of files) {
        const parts = f.webkitRelativePath.split('/');
        root = parts[0];
        this.files.set(parts.slice(1).join('/'), f);
      }
      this.key = 'files:' + root;
      this.label = root;
      this.rootName = root;
    }
    async readJSON(name) {
      const f = this.files.get(name);
      if (!f) return null;
      try { return JSON.parse(await f.text()); } catch { return null; }
    }
    async fileBlob(name) { return this.files.get('images/' + name) || null; }
  }

  async function rememberFolder(handle) { try { await kvSet('lastFolder', handle); } catch { /* not cloneable */ } }
  async function lastFolder() { try { return await kvGet('lastFolder'); } catch { return null; } }

  function fingerprintFiles(rootName) {
    const input = String(rootName || 'archive');
    let hash = 2166136261;
    for (const char of input) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
    return `files-${(hash >>> 0).toString(36)}`;
  }
  async function archiveIdentity(source) {
    if (source instanceof DemoSource) return 'demo';
    if (source instanceof FilesSource) return fingerprintFiles(source.rootName);
    if (source instanceof FolderSource && source.dir && typeof source.dir.isSameEntry === 'function') {
      try {
        const identities = (await kvGet('archive-identities')) || [];
        for (const item of identities) if (item.handle && await source.dir.isSameEntry(item.handle)) return item.id;
        const id = `folder-${uuid()}`;
        identities.push({ id, handle: source.dir });
        await kvSet('archive-identities', identities);
        return id;
      } catch { /* fall through to a session-scoped identity */ }
    }
    return `archive-${uuid()}`;
  }

  return {
    DemoSource, FolderSource, FilesSource,
    isoDate, uuid, pretty, kvGet, kvSet, rememberFolder, lastFolder, archiveIdentity,
    canOpenFolder: typeof window.showDirectoryPicker === 'function',
  };
})();
