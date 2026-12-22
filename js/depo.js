// Kayıtlar yalnızca bu cihazda, IndexedDB'de durur.
import { duzelt } from './kapak.js';
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const kucuk = s => String(s || '').toLocaleLowerCase('tr');
export const norm = s => kucuk(s).replace(/[^\p{L}\p{N}]+/gu, '');
export const kiyas = (a, b) => String(a).localeCompare(String(b), 'tr');

export const veri = { alinti: [], kelime: [] };
let db;
const soz = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

export async function ac() {
  const r = indexedDB.open('iktibas', 1);
  r.onupgradeneeded = () => { for (const k of ['alinti', 'kelime']) r.result.createObjectStore(k, { keyPath: 'id' }); };
  db = await soz(r);
  for (const k of ['alinti', 'kelime']) veri[k] = await soz(db.transaction(k).objectStore(k).getAll());
}

// Yazma diske geçmeden bitmiş sayılmaz; hata olursa çağırana iletilir.
function yaz(k, is) {
  return new Promise((ok, no) => {
    const t = db.transaction(k, 'readwrite');
    is(t.objectStore(k));
    t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error);
  });
}
export async function koy(k, ...liste) {
  await yaz(k, s => liste.forEach(o => s.put(o)));
  for (const o of liste) {
    const i = veri[k].findIndex(x => x.id === o.id);
    if (i < 0) veri[k].push(o); else veri[k][i] = o;
  }
  navigator.storage?.persist?.().catch(() => {});
}
export async function sil(k, id) {
  await yaz(k, s => s.delete(id));
  veri[k] = veri[k].filter(x => x.id !== id);
}

export const yedek = ek => JSON.stringify({ v: 2, quotes: veri.alinti, words: veri.kelime, ...ek });

// Eski (claude.ai) İktibas'ın yedeğiyle aynı biçim; aynı yedek iki kez yüklenirse kopya oluşmaz.
export async function yedekYukle(metin) {
  const d = JSON.parse(metin);
  const qs = Array.isArray(d) ? d : d?.quotes, ws = Array.isArray(d) ? [] : d?.words;
  if (!Array.isArray(qs) && !Array.isArray(ws)) throw new Error('biçim');
  const S = v => String(v ?? ''), A = v => Array.isArray(v) ? v.map(String) : [];
  const F = r => ({ ...(typeof r.foto === 'string' && r.foto ? { foto: r.foto, perde: Math.min(90, Math.max(50, +r.perde || 65)) } : {}), ...(r.kp && typeof r.kp === 'object' ? { kp: duzelt({ ...r.kp, y: 'sayfa' }) } : {}) });
  const imza = q => norm(q.text) + '|' + norm(q.book);
  const varQ = new Set(veri.alinti.map(imza)), varW = new Set(veri.kelime.map(w => norm(w.word)));
  const idler = new Set([...veri.alinti, ...veri.kelime].map(x => x.id));
  const id = r => { const i = typeof r.id === 'string' && r.id && !idler.has(r.id) ? r.id : uid(); idler.add(i); return i; };
  const q2 = [], w2 = [];
  for (const r of qs || []) {
    if (!r || typeof r.text !== 'string' || !r.text.trim() || varQ.has(imza(r))) continue;
    varQ.add(imza(r));
    q2.push({ id: id(r), text: r.text, book: S(r.book), author: S(r.author), page: S(r.page), tags: A(r.tags), note: S(r.note), fav: !!r.fav, ...F(r), created: +r.created || Date.now(), updated: Date.now() });
  }
  for (const r of ws || []) {
    if (!r || typeof r.word !== 'string' || !norm(r.word) || varW.has(norm(r.word))) continue;
    varW.add(norm(r.word));
    w2.push({ id: id(r), word: r.word, asked: S(r.asked || r.word), ottoman: S(r.ottoman), origin: S(r.origin), kubbealti: A(r.kubbealti), tdk: A(r.tdk), general: A(r.general), context: S(r.context), note: S(r.note), quoteId: S(r.quoteId), book: S(r.book), page: S(r.page), ctx: S(r.ctx), status: r.status === 'manual' ? 'manual' : 'ok', ...F(r), created: +r.created || Date.now() });
  }
  if (q2.length) await koy('alinti', ...q2);
  if (w2.length) await koy('kelime', ...w2);
  return [q2.length, w2.length];
}
