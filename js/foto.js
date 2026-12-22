// Alıntıların arkasına konan kişisel fotoğraflar. Alıntılardan ayrı bir depoda, yalnızca bu cihazda durur.
let db;
const soz = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const ac = () => db ??= (() => { const r = indexedDB.open('iktibas-foto', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); return soz(r).catch(e => { db = null; throw e; }); })();
async function yaz(is) {
  const t = (await ac()).transaction('f', 'readwrite'); is(t.objectStore('f'));
  return new Promise((ok, no) => { t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); });
}
const al = async id => soz((await ac()).transaction('f').objectStore('f').get(id));
const adres = new Map();

export const fotoKimlik = x => typeof x === 'string' && /^f[a-z0-9]{6,30}$/.test(x);
export async function fotoKoy(tuval) {
  const b = await new Promise((ok, no) => tuval.toBlob(x => x ? ok(x) : no(new Error('resim')), 'image/jpeg', .8));
  const id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  await yaz(s => s.put(b, id)); return id;
}
export async function fotoAdres(id) {
  if (!adres.has(id)) { const b = await al(id); if (!b) return null; adres.set(id, URL.createObjectURL(b)); }
  return adres.get(id);
}
// Artık hiçbir alıntıda kullanılmayan fotoğraflar yer tutmasın
export async function fotoTemizle(kullanilan) {
  if (!(await indexedDB.databases?.())?.some(d => d.name === 'iktibas-foto')) return;
  const s = new Set(kullanilan), L = (await soz((await ac()).transaction('f').objectStore('f').getAllKeys())).filter(x => !s.has(x));
  if (L.length) await yaz(d => L.forEach(x => d.delete(x)));
}
// Yedek: fotoğraflar metin olarak dosyaya girer
export async function fotoYedek(idler) {
  const o = {};
  for (const id of new Set(idler)) { const b = await al(id).catch(() => null); if (b) o[id] = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(b); }); }
  return o;
}
export async function fotoYukle(d) {
  if (!d || typeof d !== 'object') return; const L = [];
  for (const [id, u] of Object.entries(d)) {
    const m = fotoKimlik(id) && typeof u === 'string' && /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(u);
    if (m) L.push([id, new Blob([Uint8Array.from(atob(m[2]), c => c.charCodeAt(0))], { type: m[1] })]);
  }
  if (L.length) await yaz(s => L.forEach(([id, b]) => s.put(b, id)));
}
