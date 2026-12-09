// Salvataggio su un file del PC. Usa l'API del browser (Chrome, Edge); altrove non è disponibile.
// Il riferimento al file si conserva in IndexedDB, perché non può stare nel localStorage.
const DB_NAME = 'mybudget-files';
const STORE = 'handles';
const KEY = 'save-file';

export const fileSaveSupported = () =>
  typeof window !== 'undefined' && 'showSaveFilePicker' in window && 'indexedDB' in window;

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore(mode, action) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const request = action(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = () => reject(tx.error);
  });
}

export const loadHandle = () => withStore('readonly', (s) => s.get(KEY)).catch(() => null);
export const saveHandle = (handle) => withStore('readwrite', (s) => s.put(handle, KEY));
export const forgetHandle = () => withStore('readwrite', (s) => s.delete(KEY));

// Chiede all'utente di scegliere (o creare) il file dove salvare
export const chooseSaveFile = () =>
  window.showSaveFilePicker({
    suggestedName: 'mybudget-data.json',
    types: [{ description: 'MyBudget data', accept: { 'application/json': ['.json'] } }],
  });

export const permissionOf = (handle) => handle.queryPermission({ mode: 'readwrite' });
export const requestPermission = (handle) => handle.requestPermission({ mode: 'readwrite' });

export async function writeFile(handle, text) {
  const writable = await handle.createWritable();
  await writable.write(text);
  await writable.close();
}
