import Dexie from 'dexie';
import JSZip from 'jszip';

export const id = () => crypto.randomUUID();
export const today = () => new Date().toLocaleDateString('sv-SE');
const demo = new URLSearchParams(location.search).has('demo');
const db = new Dexie(demo ? 'somewhere-demo' : 'somewhere-personal');
const stores = ['trips', 'places', 'journals', 'photos', 'settings'];
db.version(1).stores(Object.fromEntries(stores.map(store => [store, 'id'])));
export { demo };

export const defaults = { id: 'preferences', language: 'en', currency: 'AUD', quality: 'standard' };
export async function read() {
  return db.transaction('r', stores, async () => {
    const rows = await Promise.all(stores.map(store => db[store].toArray()));
    return Object.fromEntries(stores.map((store, index) => [store, rows[index]]));
  });
}
export function change(operations) {
  return db.transaction('rw', stores, async () => {
    for (const [table, value, remove] of operations) {
      if (remove) await db[table].delete(value);
      else if (table === 'trips' && value.revision !== undefined) {
        const previous = await db.trips.get(value.id);
        if (previous && (previous.revision || 0) !== value.revision) {
          throw Object.assign(Error('Trip was edited in another view.'), {name:'StaleTripError'});
        }
        await db.trips.put({...value, revision:(previous?.revision || 0) + 1});
      } else await db[table].put(value);
    }
    const owners = await Promise.all(['trips', 'places', 'journals', 'settings'].map(table => db[table].toArray()));
    const used = new Set(owners.flat().flatMap(record => [
      ...(record.album || []).map(entry => entry.photoId), ...(record.photoIds || []), record.coverPhoto, record.photoId, record.avatarPhotoId,
    ]));
    const unused = (await db.photos.toCollection().primaryKeys()).filter(photoId => !used.has(photoId));
    await db.photos.bulkDelete(unused);
  });
}
export const one = (table, value) => change([[table, value]]);
export function tripRecord(fields) {
  const { startDate = '', endDate = '', type = 'day' } = fields;
  return {
    id: id(), revision: 0, createdAt: Date.now(), status: 'draft', items: [], album: [], expenses: [], reservations: [],
    currency: 'AUD', cover: 'mountain', dayCount: type === 'multi' ? 2 : 1,
    ...fields, startDate, endDate: type === 'multi' ? endDate : startDate,
  };
}
export function offsetDate(date, offset) {
  if (!date) return '';
  const day = new Date(date + 'T12:00:00Z');
  day.setUTCDate(day.getUTCDate() + offset);
  return day.toISOString().slice(0, 10);
}
export function dateCount(start, end) {
  return Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1;
}
export function status(trip) {
  if (['completed', 'cancelled'].includes(trip.status)) return trip.status;
  if (!trip.startDate) return 'draft';
  const now = today();
  if (trip.startDate > now) return 'upcoming';
  return trip.endDate >= now ? 'traveling' : 'elapsed';
}

export async function importPhoto(file, quality, maxEdge) {
  const edge = maxEdge ?? ({ saver: 1280, standard: 1920, high: 2560 }[quality] || 1920);
  const image = await createImageBitmap(file);
  let blob, width, height;
  try {
    const scale = Math.min(1, edge / Math.max(image.width, image.height));
    width = Math.max(1, Math.round(image.width * scale));
    height = Math.max(1, Math.round(image.height * scale));
    const canvas = Object.assign(document.createElement('canvas'), { width, height });
    canvas.getContext('2d').drawImage(image, 0, 0, width, height);
    blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', { saver: .72, standard: .83, high: .9 }[quality] || .83));
    if (!blob) throw Error('Image encoding failed');
  } finally {
    image.close();
  }
  return { id: id(), blob, width, height, createdAt: Date.now() };
}

export async function makeBackup() {
  const zip = new JSZip();
  const data = await read();
  data.photos = data.photos.map(({ blob, ...photo }) => {
    zip.file('photos/' + photo.id, blob);
    return { ...photo, mimeType: blob.type };
  });
  zip.file('manifest.json', JSON.stringify({ format: 'somewhere', version: 1, data }));
  return zip.generateAsync({ type: 'blob' });
}

const validId = value => typeof value === 'string' && /^[a-zA-Z0-9-]{1,80}$/.test(value);
export async function inspectBackup(file) {
  if (file.size > 500 * 1024 * 1024) throw Error('Backup is too large for this importer.');
  const zip = await JSZip.loadAsync(file);
  const manifest = zip.file('manifest.json');
  if (!manifest) throw Error('Missing manifest');
  const { format, version, data } = JSON.parse(await manifest.async('string'));
  if (format !== 'somewhere' || version !== 1 || !data) throw Error('Unsupported backup');
  for (const key of stores) {
    if (!Array.isArray(data[key]) || data[key].some(record => !record || !validId(record.id)) ||
        new Set(data[key].map(record => record.id)).size !== data[key].length) throw Error('Invalid records');
  }
  const photoIds = new Set(data.photos.map(photo => photo.id));
  const tripIds = new Set(data.trips.map(trip => trip.id));
  const string = value => typeof value === 'string';
  const list = (value, test) => Array.isArray(value) && value.every(test);
  const photoRef = value => !value || photoIds.has(value);
  if (data.settings.some(prefs => !photoRef(prefs.avatarPhotoId))) throw Error('Invalid avatar photo reference');
  const named = record => record && validId(record.id) && string(record.title);
  for (const trip of data.trips) {
    if (!named(trip) || !['half', 'day', 'multi'].includes(trip.type) ||
      !Number.isSafeInteger(trip.dayCount) || trip.dayCount < 1 || trip.dayCount > 366 ||
      !string(trip.startDate) || !string(trip.endDate) || !/^[A-Z]{3}$/.test(trip.currency) ||
      !list(trip.items, item => named(item) && Number.isInteger(item.day) && item.day >= 0 && item.day <= trip.dayCount) ||
      !list(trip.reservations, named) || !list(trip.expenses, named) ||
      !list(trip.album, entry => entry && validId(entry.id) && photoIds.has(entry.photoId)) || !photoRef(trip.coverPhoto)) {
      throw Error('Invalid trip or photo reference');
    }
  }
  if (!list(data.places, place => named(place) && photoRef(place.photoId)) ||
      !list(data.journals, journal => named(journal) && string(journal.content) && list(journal.photoIds, value => photoIds.has(value)) &&
          (!journal.tripId || tripIds.has(journal.tripId)))) throw Error('Invalid place or journal');
  for (const photo of data.photos) {
    const entry = zip.file('photos/' + photo.id);
    if (!entry || !['image/webp', 'image/jpeg', 'image/png'].includes(photo.mimeType)) throw Error('Invalid image');
    photo.blob = new Blob([await entry.async('uint8array')], { type: photo.mimeType });
    const decoded = await createImageBitmap(photo.blob);
    decoded.close();
  }
  return data;
}
export function restore(data) {
  return db.transaction('rw', stores, async () => {
    for (const store of stores) {
      await db[store].clear();
      await db[store].bulkPut(data[store]);
    }
  });
}

export async function seed() {
  if (!demo || await db.settings.get(defaults.id)) return;
  const next = tripRecord({ title: 'Great Ocean Road', type: 'day', startDate: offsetDate(today(), 5), city: 'Torquay', country: 'Australia', cover: 'ocean' });
  const memory = tripRecord({ title: 'A weekend in Kyoto', type: 'multi', startDate: offsetDate(today(), -42), endDate: offsetDate(today(), -41), dayCount: 2, city: 'Kyoto', country: 'Japan', status: 'completed', cover: 'sunset', favouriteMoment: 'Morning light in Higashiyama.' });
  next.items = [{ id: id(), title: 'Walk to the lighthouse', day: 1, startTime: '09:30', category: 'activity' }, { id: id(), title: 'Stop for coffee', day: 0, category: 'food' }];
  return change([
    ['trips', next], ['trips', memory],
    ['places', { id: id(), title: 'Carlton Gardens', city: 'Melbourne', country: 'Australia', status: 'want', category: 'Park', createdAt: Date.now() }],
    ['settings', defaults],
  ]);
}
