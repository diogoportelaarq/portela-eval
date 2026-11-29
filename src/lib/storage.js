// Persistência: estado no localStorage (sem as imagens) + fotos no IndexedDB (cota muito maior no iPhone).
const LS_KEY = 'portela-eval-v1';
const DB_NAME = 'portela-eval';
const STORE = 'fotos';
const CAD = 'cadastro'; // vistorias lançadas (registro completo, com fotos)

let dbPromise = null;
function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      if (!('indexedDB' in window)) return resolve(null);
      const req = indexedDB.open(DB_NAME, 2);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
        if (!db.objectStoreNames.contains(CAD)) db.createObjectStore(CAD);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

function tx(db, mode, fn, store = STORE) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const st = t.objectStore(store);
    const out = fn(st);
    t.oncomplete = () => resolve(out && out.result !== undefined ? out.result : undefined);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || new Error('abort'));
  });
}

export async function idbDisponivel() {
  return !!(await openDB());
}

export async function fotoPut(id, data) {
  const db = await openDB();
  if (!db) throw new Error('IndexedDB indisponível');
  await tx(db, 'readwrite', (st) => st.put(data, id));
}
export async function fotoDel(id) {
  const db = await openDB();
  if (!db) return;
  await tx(db, 'readwrite', (st) => st.delete(id));
}
export async function fotoGet(id) {
  const db = await openDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const r = db.transaction(STORE).objectStore(STORE).get(id);
      r.onsuccess = () => resolve(r.result || null);
      r.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}
export async function fotosClear() {
  const db = await openDB();
  if (!db) return;
  await tx(db, 'readwrite', (st) => st.clear());
}

/** Salva o estado. Fotos vão ao IndexedDB; se indisponível, tenta embutir no localStorage. */
export function salvarLS(state, { embutirFotos = false } = {}) {
  const enxuto = {
    ...state,
    fotos: state.fotos.map((f) => (embutirFotos ? f : { id: f.id, categoria: f.categoria, legenda: f.legenda, w: f.w, h: f.h, bytes: f.bytes })),
  };
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(enxuto));
    return { ok: true };
  } catch (e) {
    const quota = e && (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014);
    return { ok: false, quota, erro: e };
  }
}

export function carregarLS() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function limparLS() {
  try {
    localStorage.removeItem(LS_KEY);
  } catch {
    /* ignore */
  }
}

export function lsDisponivel() {
  try {
    const k = '__pe_test__';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

// ---------- Cadastro de vistorias ----------
export async function cadPut(id, rec) {
  const db = await openDB();
  if (!db) throw new Error('IndexedDB indisponível');
  await tx(db, 'readwrite', (st) => st.put(rec, id), CAD);
}
export async function cadDel(id) {
  const db = await openDB();
  if (!db) return;
  await tx(db, 'readwrite', (st) => st.delete(id), CAD);
}
export async function cadGet(id) {
  const db = await openDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const r = db.transaction(CAD).objectStore(CAD).get(id);
      r.onsuccess = () => resolve(r.result || null);
      r.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
}
export async function cadTodos() {
  const db = await openDB();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const r = db.transaction(CAD).objectStore(CAD).getAll();
      r.onsuccess = () => resolve(r.result || []);
      r.onerror = () => resolve([]);
    } catch { resolve([]); }
  });
}
