/**
 * Local Browser Photo Storage (IndexedDB + localStorage)
 * ----------------------------------------------------
 * Stores user-inserted photos as Blobs in IndexedDB so high-res images
 * persist across page reloads with zero backend or database server.
 */

const DB_NAME = 'petal-pearl-gallery-db';
const DB_VERSION = 2;
const STORE_NAME = 'custom_photos';
const AUDIO_STORE_NAME = 'custom_audio';
const AUDIO_KEY = 'background-song';
const DELETED_BUILTINS_KEY = 'petal-pearl-deleted-builtins';
const PHOTO_EDITS_KEY = 'petal-pearl-photo-edits';

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(AUDIO_STORE_NAME)) {
        db.createObjectStore(AUDIO_STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error('Failed to open photo storage.'));
  });
}

export async function getAllCustomPhotos() {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? req.result : [];
        rows.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
        resolve(rows);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveCustomPhotoRecord(record) {
  const db = await openDatabase();
  return await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(record);
    req.onsuccess = () => resolve(record);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteCustomPhotoRecord(id) {
  const db = await openDatabase();
  return await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export function getDeletedBuiltInIds() {
  try {
    const raw = localStorage.getItem(DELETED_BUILTINS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDeletedBuiltInIds(ids) {
  try {
    localStorage.setItem(DELETED_BUILTINS_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearDeletedBuiltInIds() {
  try {
    localStorage.removeItem(DELETED_BUILTINS_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getPhotoEditsMap() {
  try {
    const raw = localStorage.getItem(PHOTO_EDITS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function savePhotoEditsMap(editsMap) {
  try {
    localStorage.setItem(PHOTO_EDITS_KEY, JSON.stringify(editsMap));
  } catch {
    // Ignore storage errors
  }
}

export function cleanFileTitle(filename) {
  const withoutExt = filename.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
  if (!withoutExt) return 'Captured Moment';
  return withoutExt.charAt(0).toUpperCase() + withoutExt.slice(1);
}

export async function getCustomSongRecord() {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(AUDIO_STORE_NAME, 'readonly');
      const store = tx.objectStore(AUDIO_STORE_NAME);
      const req = store.get(AUDIO_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function saveCustomSongRecord(file) {
  const db = await openDatabase();
  const record = {
    id: AUDIO_KEY,
    filename: file.name,
    title: cleanFileTitle(file.name),
    blob: file,
    updatedAt: Date.now(),
  };
  return await new Promise((resolve, reject) => {
    const tx = db.transaction(AUDIO_STORE_NAME, 'readwrite');
    const store = tx.objectStore(AUDIO_STORE_NAME);
    const req = store.put(record);
    req.onsuccess = () => resolve(record);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteCustomSongRecord() {
  const db = await openDatabase();
  return await new Promise((resolve, reject) => {
    const tx = db.transaction(AUDIO_STORE_NAME, 'readwrite');
    const store = tx.objectStore(AUDIO_STORE_NAME);
    const req = store.delete(AUDIO_KEY);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}
