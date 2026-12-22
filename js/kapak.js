// Kitap kapakları. Her kitabın kapağı cihazda saklanır; ebru ve deri resimleri ilk gerektiğinde üretilir.
// Kapak: t tür (ebru, duz, deri), s ebru tohumu, d desen, r ebru boyaları (5), z kapak rengi, b bordür, br bordür rengi, kn ebrulu kapakta kenar rengi, et etiket kâğıdı, yr yazı rengi (boşsa kendiliğinden), y başlık (etiket, baski; 'sayfa' ise bu bir kapak değil, tek bir alıntının ya da kelimenin kendi tasarımıdır)
import { BOYA, DUZ, DERI, tonlar, okunur, kontrast, lch, hex } from './renk.js';
import { bordurSvg } from './bordur.js';
export const DESEN = [[5, 'Battal'], [1, 'Gelgit'], [2, 'Taraklı'], [0, 'Şal'], [3, 'Dalgalı'], [4, 'Bülbül yuvası']];
const DEPO = 'iktibas-kapak', ONBELLEK = 'iktibas-ebru-v2', W = 480, H = 640, ALTIN = '#d4af4a', KAGIT = '#fcf9f1';
const ozet = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
// Eski kayıtlarda desen yazmıyordu, tohumdan çıkıyordu (ebru-isci.js'teki ilk zar)
const desenBul = s => { const t = s * 7919 + 13 + 0x6D2B79F5 | 0; let r = Math.imul(t ^ t >>> 15, 1 | t); r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r; return Math.floor(((r ^ r >>> 14) >>> 0) / 4294967296 * 5); };
const onalti = x => typeof x === 'string' && /^#[0-9a-f]{6}$/.test(x), tam = (x, n) => Number.isInteger(x) && x >= 0 && x < n;
// Eksik ya da bozuk alanları doldurur; yedekten gelen kapak da buradan geçer
export function duzelt(k) {
  k = k && typeof k === 'object' ? k : {};
  const r = Array.isArray(k.r) && k.r.length === 5 && k.r.every(onalti) ? [...k.r] : [...BOYA[tam(k.p, BOYA.length) ? k.p : 6]], s = tam(k.s, 1e6) ? k.s : 4;
  return { t: ['ebru', 'duz', 'deri'].includes(k.t) ? k.t : 'ebru', s, d: tam(k.d, 6) ? k.d : desenBul(s), r, z: onalti(k.z) ? k.z : r[1], b: tam(k.b, 7) ? k.b : 0, br: onalti(k.br) ? k.br : ALTIN, kn: onalti(k.kn) ? k.kn : r[0], et: onalti(k.et) ? k.et : KAGIT, yr: onalti(k.yr) ? k.yr : null, y: ['etiket', 'sayfa'].includes(k.y) ? k.y : 'baski' };
}
const kapaklar = Object.create(null);
try { for (const [a, k] of Object.entries(JSON.parse(localStorage.getItem(DEPO)) || {})) kapaklar[a] = duzelt(k); } catch {}
const yaz = () => { try { localStorage.setItem(DEPO, JSON.stringify(kapaklar)); } catch {} };
const enAz = (liste, say, h) => { const n = liste.map(say), az = Math.min(...n), a = liste.filter((_, i) => n[i] === az); return a[h % a.length]; };

const KITAPSIZ = duzelt({ p: 6, s: 4 });
// Yeni kitap rafta en az bulunan türden ve renkten bir kapakla gelir
export function kapak(ad) {
  if (!ad) return KITAPSIZ;
  if (!kapaklar[ad]) {
    const h = ozet(ad), L = Object.values(kapaklar), t = enAz(['ebru', 'duz', 'deri'], x => L.filter(k => k.t === x).length, h), k = { t, s: h % 9973 };
    if (t === 'ebru') { k.r = enAz(BOYA, x => L.filter(y => y.t === t && y.r[1] === x[1]).length, h >>> 4); k.b = h >>> 9 & 1 ? 1 + (h >>> 10) % 6 : 0; k.br = kontrast(ALTIN, k.r[0]) > 3 ? ALTIN : k.r[4]; k.d = (h >>> 6) % 6; }
    else { [k.z, k.br] = enAz(t === 'duz' ? DUZ : DERI, x => L.filter(y => y.t === t && y.z === x[0]).length, h >>> 4); k.b = 1 + (h >>> 9) % 6; }
    kapaklar[ad] = duzelt(k); yaz();
  }
  return kapaklar[ad];
}
export function kapakYaz(ad, k) {
  const eski = kapaklar[ad]; kapaklar[ad] = duzelt(k); yaz();
  const a = eski && anahtar(eski); // artık hiçbir kitapta olmayan resim yer tutmasın
  if (a && a !== 'duz' && !Object.values(kapaklar).some(x => anahtar(x) === a)) self.caches?.open(ONBELLEK).then(c => c.delete(yol(a))).catch(() => {});
}
export function kapakTasi(eski, yeni) { if (eski !== yeni && kapaklar[eski]) { kapaklar[yeni] ??= kapaklar[eski]; delete kapaklar[eski]; yaz(); } }
export const kapakYedek = adlar => Object.fromEntries(adlar.filter(a => kapaklar[a]).map(a => [a, kapaklar[a]]));
export function kapakYukle(d) { if (!d || typeof d !== 'object') return; for (const [a, k] of Object.entries(d)) if (a && !kapaklar[a]) kapaklar[a] = duzelt(k); yaz(); }

// ---- Resimler ----
const adres = new Map(), taslak = new Map(), sozler = new Map(), bekleyen = new Map(), svgler = new Map();
const anahtar = k => k.t === 'ebru' ? `E${k.d}-${k.s}${k.r.join('').replaceAll('#', '-')}` : k.t === 'deri' ? 'D-' + k.z.slice(1) : 'duz';
const yol = a => new URL(`../ebru/${a}.webp`, import.meta.url).href;
let isci, no = 0;
function uret(k, w = W) {
  isci ??= Object.assign(new Worker(new URL('./ebru-isci.js', import.meta.url)), { onmessage: e => { const b = bekleyen.get(e.data.no); bekleyen.delete(e.data.no); e.data.blob ? b[0](e.data.blob) : b[1](new Error(e.data.hata)); } });
  return new Promise((ok, hata) => { bekleyen.set(++no, [ok, hata]); isci.postMessage({ no, w, h: w * H / W, ...(k.t === 'deri' ? { ana: k.z } : { tohum: k.s, boyalar: k.r, desen: k.d }) }); });
}
const coz = a => a[0] === 'D' ? { t: 'deri', z: '#' + a.slice(2) } : (([d, s, ...r]) => ({ t: 'ebru', d: +d, s: +s, r: r.map(x => '#' + x) }))(a.slice(1).split('-'));
const ser = (el, u) => { el.style.setProperty('--e', `url("${u}")`); el.classList.add('serili'); };
function getir(a) {
  if (!sozler.has(a)) sozler.set(a, (async () => {
    const depo = await self.caches?.open(ONBELLEK).catch(() => null), k = coz(a); let b = await (await depo?.match(yol(a)))?.blob();
    if (!b) {
      // Ebrunun önce küçük bir taslağı (hemen gelir), sonra keskin hâli
      if (k.t === 'ebru') { const t = URL.createObjectURL(await uret(k, 120)); taslak.set(a, t); document.querySelectorAll(`[data-e="${a}"]`).forEach(el => ser(el, t)); }
      b = await uret(k); depo?.put(yol(a), new Response(b)).catch(() => {});
    }
    adres.set(a, URL.createObjectURL(b)); return adres.get(a);
  })().catch(e => { sozler.delete(a); throw e; }));
  return sozler.get(a);
}
export function bordurAdres(tip, renk, zemin, kabartma, en, boy) {
  if (!tip) return 'none';
  const a = [tip, renk, zemin, kabartma, en, boy].join();
  if (!svgler.has(a)) svgler.set(a, `url('${URL.createObjectURL(new Blob([bordurSvg(tip, renk, zemin, kabartma, en, boy)], { type: 'image/svg+xml' }))}')`);
  return svgler.get(a);
}
// Başlık kapağa mı basılı, etikette mi; altındaki renk ve yazının rengi. Elle seçilen renk olduğu gibi kullanılır.
export const basili = k => k.t !== 'ebru' && k.y !== 'etiket';
const koyu = k => /--k:(#\w+)/.exec(stil(k))[1];
export const yaziZemini = k => k.y === 'sayfa' && k.t === 'ebru' ? koyu(k) : basili(k) ? k.z : k.et;
export const yaziRengi = k => k.y === 'sayfa' ? ustYazi(k) : k.yr || (basili(k) ? okunur(k.br, k.z, 4.5) : kontrast('#17181c', k.et) >= 4.5 ? '#17181c' : '#ffffff');
// Kapağın kendi rengi üstüne yazılan yazı
const oto = k => k.t === 'ebru' || kontrast('#ffffff', k.z) >= 4.5 ? '#ffffff' : okunur('#17181c', k.z, 4.5);
export const ustYazi = k => k.y === 'sayfa' && k.yr || oto(k);
// Kapağın kendi rengi üstüne yazılıyorsa (düz kapak, açık renkli deri) yazı ve düğmeler ona göre açık ya da koyu olur
export const duzMu = k => k.t === 'duz' || (k.t === 'deri' && oto(k) !== '#ffffff');
export const yuzeySinif = k => (duzMu(k) ? ' duzluk' : '') + (k.y === 'sayfa' && k.yr ? ' yazili' : '');
const ustu = k => `--on:${ustYazi(k)};--kz:${k.z};` + (oto(k) === '#ffffff' ? '--dz:rgb(0 0 0/.24);--dz2:rgb(0 0 0/.3);--dc:rgb(16 17 24/.42);--di:#fff' : `--dz:rgb(0 0 0/.08);--dz2:rgb(0 0 0/.12);--dc:rgb(255 255 255/.46);--di:${oto(k)}`);
export const yuzey = k => stil(k) + ';' + ustu(k);
// Kitap sayfasının zemini: kapağın bir ton derini. Sarı koyulunca çamura değil kehribara kayar.
function sahneRengi(z) { const [L, C, H] = lch(z); return L < .34 ? hex(L + .1, C, H) : hex(L - .085, C, H > 1.15 && H < 2 ? H - .17 : H); }
export function sahne(k) { if (k.t === 'ebru') return ['', eb(k)]; const z = sahneRengi(k.z); return [' sade', `style="${stil(k)};${ustu({ t: 'duz', z })};--sz:${z}"`]; }
// Sayfa çerçevesi: bordürsüz kapakta ince bir köşebent; kendi tasarımında "Yok" seçilmişse çerçeve de yok
export const sayfaBorduru = k => k.b || (k.y === 'sayfa' ? 0 : 2);
// Seçilen renk aynen kalır; yalnızca ebrulu kapakta, kenar şeridi sayfada olmadığı için, koyu perdede görünür hâle getirilir
export const cerceveRengi = k => k.t === 'ebru' && k.y !== 'sayfa' ? okunur(k.br, k.r[0], 2.5) : k.br;
// Kapağın renk ve bordür değişkenleri
export const stil = k => tonlar(k.t === 'ebru' ? k.r[1] : k.z);
export const eb = k => `data-e="${anahtar(k)}" style="${stil(k)};--b:${bordurAdres(k.b, k.br, k.t === 'ebru' ? k.kn : '', k.t === 'deri')};--yz:${yaziRengi(k)};--ek:${k.et}${k.t === 'ebru' && k.y !== 'sayfa' ? '' : ';' + ustu(k)}${k.t === 'duz' ? `;--e:linear-gradient(${k.z},${k.z})` : k.t === 'deri' ? `;background:${k.z}` : ''}"`;
export const kapakSinif = k => `kapak renk c-${k.t}${basili(k) ? ' baskili' : ''}`;
// Paylaşılacak resmin dokusu: sayfada görünenin aynısı, bekletmez
export const doku = k => getir(anahtar(k));
// Artık hiçbir yerde kullanılmayan dokular yer tutmasın
export async function dokuTemizle(kullanilan) {
  const c = await self.caches?.open(ONBELLEK), s = new Set([...Object.values(kapaklar), ...kullanilan].map(k => yol(anahtar(k)))); if (!c) return;
  for (const r of await c.keys()) if (!s.has(r.url)) await c.delete(r);
}
// Sayfadaki data-e taşıyan her ögeye resmini serer; hazır değilse gelince yumuşakça belirir
export function ebruSer(kok) {
  for (const el of kok.querySelectorAll('[data-e]')) {
    const a = el.dataset.e;
    if (a === 'duz') el.classList.add('serili');
    else if (adres.has(a)) ser(el, adres.get(a));
    else { if (taslak.has(a)) ser(el, taslak.get(a)); getir(a).then(u => { if (el.dataset.e === a) ser(el, u); }, e => console.warn('kapak', e)); }
  }
}
// Tasarlarken: yalnızca son istenen çizilir, cihaza kaydedilmez
let istek = null, ciziyor = false;
export async function onizle(el, k) {
  const a = anahtar(k); istek = null;
  if (a === 'duz') return el.classList.add('serili');
  if (adres.has(a)) return ser(el, adres.get(a));
  istek = [el, k]; if (ciziyor) return; ciziyor = true;
  try {
    while (istek) {
      const [e, x] = istek; istek = null;
      const goster = b => { if (e.dataset.e !== anahtar(x)) return; const u = URL.createObjectURL(b), o = e._url; ser(e, u); e._url = u; if (o) setTimeout(() => URL.revokeObjectURL(o), 1000); };
      if (x.t === 'ebru') { goster(await uret(x, 120)); if (istek) continue; }
      goster(await uret(x, 300));
    }
  } catch (e) { console.warn('kapak', e); } finally { ciziyor = false; }
}
