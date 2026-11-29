import {catalog,catalogImages,refreshSample} from './catalog.js';
const STORE = 'wardrobe';
const KEY = 'current';
const FORMAT = 'SwipeLook';
const VERSION = 1;
const categories = new Set([
  'tops', 'bottoms', 'shoes', 'coats', 'socks', 'bags', 'accessories', 'dresses', 'hats', 'jewelry', 'blouses', 'jackets', 'vests', 'glasses', 'necklaces'
]);
let opening;
let revision;

function openDatabase() {
  if (opening) return opening;
  opening = new Promise((resolve, reject) => {
    const request = indexedDB.open('SwipeLookCloset', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => { db.close(); opening = undefined; };
      resolve(db);
    };
    request.onerror = () => { opening = undefined; reject(request.error); };
  });
  return opening;
}

function invalid() {
  throw new Error('El respaldo contiene datos incompletos o incompatibles.');
}

function validId(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,120}$/.test(value);
}

function cleanState(state) {
  if (!state || !Array.isArray(state.items) || !Array.isArray(state.looks)) invalid();
  const ids = new Set();
  const items = state.items.map(item => {
    if (!item || !validId(item.id) || ids.has(item.id) || !categories.has(item.category) ||
        typeof item.name !== 'string' || typeof item.image !== 'string') invalid();
    const image = item.image;
    if (!catalogImages.has(image) && !/^art\/[\w-]+\.svg$/.test(image)) {
      const header = /^data:image\/(jpeg|jpg|png|webp);base64,/i.exec(image);
      if (!header) invalid();
      const encoded = image.slice(header[0].length);
      if (!encoded.length || encoded.length % 4 || !/^[A-Za-z0-9+/]+=*$/.test(encoded)) invalid();
      let magic;
      try { magic = atob(encoded.slice(0, 32)); } catch { invalid(); }
      const type = header[1].toLowerCase();
      if (type === 'png' && !magic.startsWith('\x89PNG\r\n\x1a\n')) invalid();
      if ((type === 'jpg' || type === 'jpeg') && !magic.startsWith('\xff\xd8\xff')) invalid();
      if (type === 'webp' && (!magic.startsWith('RIFF') || magic.slice(8, 12) !== 'WEBP')) invalid();
    }
    ids.add(item.id);
    return refreshSample({ id: item.id, name: item.name, category: item.category, image });
  });
  const lookIds = new Set();
  const looks = state.looks.map(look => {
    if (!look || !validId(look.id) || lookIds.has(look.id) || !Array.isArray(look.items) ||
        !look.items.length || !look.items.every(id => ids.has(id)) || typeof look.date !== 'string' ||
        !Number.isFinite(Date.parse(look.date))) invalid();
    lookIds.add(look.id);
    return { id: look.id, items: [...look.items], date: look.date };
  });
  return { items, looks };
}

// A single read/write transaction also serializes first launches from two tabs.
export async function loadCloset(seed) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const read = store.get(KEY);
    let record, failure;
    read.onsuccess = () => {
      try {
        record = read.result;
        if (record === undefined) {
          record = { catalog: 3, revision: 1, state: cleanState(typeof seed === 'function' ? seed() : seed) };
          store.add(record, KEY);
        } else if (!record.catalog) {
          const demos = typeof seed === 'function' ? seed() : seed;
          const existing = new Set(record.state.items.map(item => item.id));
          if (record.state.items.some(item => item.image.startsWith('art/'))) {
            for (const item of demos.items) {
              if (['scarf','blouse-demo','jacket','vest','pearls','beret'].includes(item.id) && !existing.has(item.id)) record.state.items.push(item);
            }
          }
          for (const item of record.state.items) {
            if (item.id === 'shades' && item.image === 'art/shades.svg' && item.category === 'accessories') item.category = 'glasses';
          }
          record.catalog = 2;
          record.revision++;
          store.put(record, KEY);
        }
        if (record.catalog === 2) {
          const hadDemo = record.state.items.some(item=>item.image.startsWith('art/'));
          record.state.items = record.state.items.map(refreshSample);
          if(hadDemo && !record.state.items.some(item=>item.id==='dress-demo')){
            record.state.items.push(catalog.find(item=>item.id==='dress-demo'));
          }
          record.catalog = 3;
          record.revision++;
          store.put(record, KEY);
        }
      } catch (error) { failure = error; tx.abort(); }
    };
    tx.oncomplete = () => { revision = record.revision; resolve(record.state); };
    tx.onabort = () => reject(failure || tx.error || new Error('No se pudo abrir el clóset.'));
  });
}

export async function saveCloset(state) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const read = store.get(KEY);
    let next, failure;
    read.onsuccess = () => {
      if (!read.result || read.result.revision !== revision) {
        failure = new Error('Tu clóset cambió en otra ventana. Vuelve a abrir SwipeLook antes de guardar.');
        tx.abort();
        return;
      }
      next = revision + 1;
      store.put({ catalog: 3, revision: next, state }, KEY);
    };
    tx.oncomplete = () => { revision = next; resolve(); };
    tx.onabort = () => reject(failure || tx.error || new Error('No se pudo guardar el clóset.'));
  });
}

export function downloadBackup(state) {
  const contents = JSON.stringify({ format: FORMAT, version: VERSION, closet: cleanState(state) });
  const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'SwipeLook-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function readBackup(file) {
  let data;
  try { data = JSON.parse(await file.text()); }
  catch { throw new Error('Selecciona un archivo de respaldo JSON de SwipeLook.'); }
  if (data?.format !== FORMAT || data?.version !== VERSION) {
    throw new Error('El archivo no es un respaldo compatible de SwipeLook.');
  }
  return cleanState(data.closet);
}
