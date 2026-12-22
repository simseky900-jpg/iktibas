// Her kitabın kendi ebru kapağı: hangi boya takımı (p) ve hangi tekne (s) olduğu cihazda saklanır, resim ilk gerektiğinde üretilir.
// Boya takımları geleneksel ebru boyalarından. CSS'teki .p0–.p6 sınıflarıyla aynı sırada.
const BOYA = [
  ['#142a86', '#2f4bff', '#8fb2ff', '#e9a23b', '#f6efdf'], // çivit
  ['#7a1230', '#c9264f', '#f39aa9', '#26346f', '#fbeee4'], // lök
  ['#0f4a3e', '#1f8367', '#9dd3b4', '#e2643b', '#f5efdc'], // neft
  ['#8a4a00', '#e59b13', '#ffd76b', '#1d6076', '#fff6e0'], // zırnık
  ['#48206c', '#8f45bd', '#dfa3e4', '#f0b43f', '#fbeef3'], // erguvan
  ['#07586c', '#14a3b3', '#9ee6e1', '#d9452f', '#f7f2e2'], // turkuaz
  ['#2b2f38', '#66707f', '#c5cbd4', '#d4506f', '#f6f2ec']  // is
];
const DEPO = 'iktibas-kapak', ONBELLEK = 'iktibas-ebru-v1', W = 480, H = 640;
let kapaklar; try { kapaklar = JSON.parse(localStorage.getItem(DEPO)) || {}; } catch { kapaklar = {}; }
const yaz = () => { try { localStorage.setItem(DEPO, JSON.stringify(kapaklar)); } catch {} };
const ozet = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };

// Yeni kitaba en az kullanılmış boya takımı verilir; rafta yan yana aynı renkler birikmez
export function kapak(ad) {
  if (!ad) return { p: 6, s: 4 };
  if (!kapaklar[ad]) {
    const say = BOYA.map(() => 0); for (const k of Object.values(kapaklar)) say[k.p]++;
    const az = Math.min(...say), aday = say.flatMap((n, i) => n === az ? [i] : []), h = ozet(ad);
    kapaklar[ad] = { p: aday[h % aday.length], s: h % 9973 }; yaz();
  }
  return kapaklar[ad];
}
export function yeniKapak(ad) { const k = kapak(ad); kapaklar[ad] = { p: (k.p + 1) % BOYA.length, s: (k.s * 31 + 17) % 9973 }; yaz(); }
export function kapakTasi(eski, yeni) { if (eski !== yeni && kapaklar[eski]) { kapaklar[yeni] ??= kapaklar[eski]; delete kapaklar[eski]; yaz(); } }

const adres = new Map(), taslak = new Map(), sozler = new Map(), bekleyen = new Map();
let isci, no = 0;
function uret(p, s, w = W) {
  isci ??= Object.assign(new Worker(new URL('./ebru-isci.js', import.meta.url)), { onmessage: e => { const b = bekleyen.get(e.data.no); bekleyen.delete(e.data.no); e.data.blob ? b[0](e.data.blob) : b[1](new Error(e.data.hata)); } });
  return new Promise((ok, hata) => { bekleyen.set(++no, [ok, hata]); isci.postMessage({ no, w, h: w * H / W, tohum: s, boyalar: BOYA[p] }); });
}
function getir(p, s) {
  const a = p + '-' + s;
  if (!sozler.has(a)) sozler.set(a, (async () => {
    const depo = await self.caches?.open(ONBELLEK).catch(() => null), url = new URL(`../ebru/${a}.webp`, import.meta.url).href;
    let b = await (await depo?.match(url))?.blob();
    if (!b) {
      // Önce küçük bir taslak (hemen gelir), sonra keskin hâli
      const t = URL.createObjectURL(await uret(p, s, 120)); taslak.set(a, t);
      document.querySelectorAll(`[data-e="${a}"]`).forEach(el => { el.style.setProperty('--e', `url("${t}")`); el.classList.add('serili'); });
      b = await uret(p, s); depo?.put(url, new Response(b)).catch(() => {}); }
    adres.set(a, URL.createObjectURL(b)); return adres.get(a);
  })());
  return sozler.get(a);
}
export const eb = k => `data-e="${k.p}-${k.s}"`;
// Sayfadaki data-e taşıyan her ögeye ebrusunu serer; hazır değilse gelince yumuşakça belirir
export function ebruSer(kok) {
  for (const el of kok.querySelectorAll('[data-e]')) {
    const a = el.dataset.e, ser = u => { el.style.setProperty('--e', `url("${u}")`); el.classList.add('serili'); };
    if (adres.has(a)) ser(adres.get(a)); else if (taslak.has(a)) ser(taslak.get(a)); if (!adres.has(a)) getir(...a.split('-').map(Number)).then(ser, e => console.warn('ebru', e));
  }
}
