// TDK Güncel Türkçe Sözlük ve Kubbealtı Lugatı araması. Çekimli kelimede ekleri soyup madde başını bulur.
import { kucuk } from './depo.js';

export const tdkAdres = w => 'https://sozluk.gov.tr/?ara=' + encodeURIComponent(w);
export const kubbeAdres = w => 'https://lugatim.com/s/' + encodeURIComponent(w);
export const temizKelime = s => kucuk(String(s).split(/['’]/)[0].replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ''));

const I = '[ıiuü]', E = '[ae]', UNLU = 'aeıioöuüâîû';
// "n?da" gibi kaynaştırmalı eklerin iki hâli de denenir: cihanda → cihan, kapısında → kapısı
const R = l => l.flatMap(e => [...new Set([e, e.replace(/^(\[[^\]]+\]|.)\?/, '')])]).map(e => new RegExp(e + '$'));
// Ad çekimi sondan başa: bildirme → hâl → iyelik → çoğul
const AD = [
  R([`[dt]${I}r`, 'ki', `y?s${E}`, `y?[dt]${I}`]),
  R([`n?${I}n`, `[yn]?${I}`, `[yn]?${E}`, `n?[dt]${E}`, `n?[dt]${E}n`, `y?l${E}`, `nc${E}`]),
  R([`${I}m${I}z`, `${I}n${I}z`, `m${I}z`, `n${I}z`, `${I}m`, `${I}n`, `s?${I}`, 'm', 'n']),
  R([`l${E}r`])
];
const FIIL = R([
  `l${E}r`, `s${I}n${I}z`, `s${I}n`, `${I}m`, `${I}z`, 'm', 'n', 'k', `y?[dt]${I}`, `y?s${E}`, `y?m${I}ş`,
  `[dt]${I}[kğ]`, `${I}?yor`, `y?${E}c${E}[kğ]`, `y?${E}n`, `y?${I}p`, `y?${E}r${E}k`, `${E}r`, `${I}r`, 'r',
  `m${E}z?`, `m${E}l${I}`, `y?ken`, `y?${E}`, `y?${I}nc${E}`
]);
const YUMUSAK = { b: 'p', c: 'ç', d: 't', ğ: 'k', g: 'k' };
const kalin = s => /[aıouâû][^aıoueiöüâîû]*$/.test(s);
const gecerli = k => k.length >= 2 && new RegExp(`[${UNLU}]`).test(k);
const sapkasiz = s => s.replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u');

function soy(baslar, ekler) {
  const out = new Set();
  for (const s of baslar) for (const e of ekler) { const k = s.replace(e, ''); if (k !== s && gecerli(k)) out.add(k); }
  return out;
}
export function adaylar(kelime) {
  const w = temizKelime(kelime), uzun = (a, b) => b.length - a.length;
  let adlar = new Set([w]);
  for (const kat of AD) adlar = new Set([...adlar, ...soy(adlar, kat)]);
  const out = [], ekle = x => { if (x && !out.includes(x)) out.push(x); };
  ekle(w); ekle(sapkasiz(w));
  for (const k of [...adlar].slice(1).sort(uzun)) {
    const son = k.at(-1), sert = YUMUSAK[son] && k.slice(0, -1) + YUMUSAK[son];
    // iki ünsüzle biten kök: ömr(ü) → ömür, şehr(i) → şehir
    if (new RegExp(`[^${UNLU}]{2}$`).test(k)) {
      const u = (k.match(new RegExp(`[${UNLU}](?=[^${UNLU}]*$)`)) || [''])[0];
      const a = { a: 'ı', ı: 'ı', o: 'u', u: 'u', e: 'i', i: 'i', ö: 'ü', ü: 'ü', â: 'ı', î: 'i', û: 'u' }[u];
      ekle(k.slice(0, -1) + a + son);
    }
    if (sert) ekle(sert);
    ekle(k);
  }
  const adSayi = Math.min(out.length, 30);
  let sira = adlar, fiil = new Set();
  for (let d = 0; d < 3; d++) { sira = soy(sira, FIIL); sira.forEach(k => fiil.add(k)); }
  const f = [];
  for (const k of [...fiil].sort(uzun)) {
    const ek = kalin(k) ? 'mak' : 'mek';
    if (k.endsWith('d')) f.push(k.slice(0, -1) + 't' + ek);
    f.push(k + ek);
  }
  return [...out.slice(0, adSayi), ...[...new Set(f)].slice(0, 20)];
}
const bellek = new Map();
async function getir(url) {
  if (!bellek.has(url)) {
    const r = await fetch(url, { signal: AbortSignal.timeout(12000), referrerPolicy: 'no-referrer', credentials: 'omit' });
    if (!r.ok) throw new Error('sözlük ' + r.status);
    bellek.set(url, await r.json());
  }
  return bellek.get(url);
}

// ---- TDK ----
async function tdk(w) {
  let j = await getir('https://sozluk.gov.tr/gts?ara=' + encodeURIComponent(w));
  if (!Array.isArray(j) || !j.length) return null;
  const tam = j.filter(m => kucuk(m.madde) === w); // "kâr" ararken "kar" gelmesin
  if (tam.length) j = tam; else j = j.filter(m => m.madde === j[0].madde);
  const anlam = j.flatMap(m => (m.anlamlarListe || []).map(a => String(a.anlam || '').trim())).filter(Boolean).slice(0, 20);
  return anlam.length ? { word: String(j[0].madde || w), origin: String(j.find(m => m.lisan)?.lisan || '').trim(), anlam } : null;
}
// "► sağlık" gibi yalnızca başka maddeye gönderen anlamların yanına o maddenin ilk anlamını yazar
async function yonlendirmeCoz(liste) {
  let n = 0;
  return Promise.all(liste.map(async a => {
    if (!a.startsWith('►')) return a.replace(/►\s*/g, 'bk. ');
    const hedef = a.replace(/^►\s*/, '').trim();
    if (n++ >= 4) return 'bk. ' + hedef;
    const m = await tdk(hedef.replace(/\s*\(.*$/, '')).catch(() => null), ilk = m?.anlam.find(x => !x.startsWith('►'));
    return ilk ? hedef + ': ' + ilk : 'bk. ' + hedef;
  }));
}

// ---- Kubbealtı ----
const cozumle = t => t.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (m, d, h, a) => d ? String.fromCodePoint(+d) : h ? String.fromCodePoint(parseInt(h, 16)) : { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'", nbsp: ' ' }[a] ?? m);
const sade = t => t.replace(/\s+/g, ' ').trim();
// Maddenin HTML'inden Osmanlıca yazılışı, kökeni ve anlamları çıkarır. Örnek cümleler ve deyimler alınmaz.
export function maddeAyikla(html) {
  const par = []; let sinif = '';
  for (const m of String(html).matchAll(/<(\/?)(\w+)([^>]*)>|([^<]+)/g)) {
    if (m[4]) par.push({ s: sinif, t: cozumle(m[4]) });
    else if (/^br$/i.test(m[2])) par.push({ s: 'br', t: '' });
    else if (/^span$/i.test(m[2]) && !m[1]) sinif = (m[3].match(/class\s*=\s*["']([^"']*)/) || [])[1] || '';
  }
  // Başlık (yazılış, tür, köken) ilk numarada ya da harf içeren ilk düz yazıda biter
  let bas = par.findIndex(p => (/^ChampturkB\d/.test(p.s) && /\d/.test(p.t)) || (!/^(Arabic|br|ChampturkB?I|Champturk14)/.test(p.s) && /\p{L}/u.test(p.t)));
  if (bas < 0) bas = par.length;
  const osm = par.slice(0, bas).filter(p => /^Arabic/.test(p.s)).map(p => sade(p.t.normalize('NFKC'))).filter(Boolean);
  const koken = sade(par.slice(0, bas).filter(p => /^ChampturkI?14$/.test(p.s)).map(p => p.t).join('')).replace(/^[^(]*\(/, '').replace(/\)?\s*\[.*$/, '').replace(/\)$/, '').trim();
  if (/^\s*bk\.?\s*$/i.test(par[bas]?.t || '')) return { bak: kucuk(sade(par.slice(bas + 1).find(p => p.t.trim())?.t || '')), anlam: [] };
  const anlam = []; let su = null, ornek = false;
  const kapat = () => { if (su !== null) { const a = sade(su.replace(/[♦◊]/g, '')).replace(/[\s:;,]+$/, ''); if (/\p{L}{2}/u.test(a)) anlam.push(a); } su = null; };
  for (const p of par.slice(bas)) {
    if (/[ѻѺ●]/.test(p.t)) break; // deyimler ve birleşikler
    if (/^ChampturkB\d/.test(p.s) && /^\s*\d+\.\s*$/.test(p.t)) { kapat(); su = ''; ornek = false; continue; }
    if (p.s === 'br') continue;
    if (/^ChampturkI1[45]/.test(p.s) && p.t.trim()) { if (su?.trim()) ornek = true; else su = (su || '') + p.t; continue; }
    if (!ornek) su = (su || '') + p.t;
  }
  kapat();
  return { ottoman: [...new Set(osm)].slice(0, 2).join(' – '), origin: koken, anlam: anlam.slice(0, 20) };
}
async function kubbealti(w, son) {
  const j = await getir('https://eski.lugatim.com/rest/s/' + encodeURIComponent(w));
  const L = (j?.content || []).map(c => ({ ad: kucuk(c.kelime).split(/\s+[–-]\s+/).map(x => x.trim()), c }));
  let uyan = L.filter(x => x.ad.includes(w));
  if (!uyan.length) uyan = L.filter(x => x.ad.some(a => sapkasiz(a) === sapkasiz(w)));
  if (!uyan.length) return null;
  const m = uyan.map(x => maddeAyikla(x.c.anlam));
  if (!son && m[0].bak && m.every(x => !x.anlam.length)) return kubbealti(m[0].bak, true); // "Bk. RİNT"
  // Eş yazılışlı maddelerde asıl kelime genellikle en çok anlamı olandır: zaman (vakit), zaman (kefillik) önüne geçer
  m.sort((a, b) => b.anlam.length - a.anlam.length);
  const anlam = m.flatMap(x => x.anlam).slice(0, 20);
  return anlam.length ? { word: uyan[0].ad.find(a => sapkasiz(a) === sapkasiz(w)) || uyan[0].ad[0], ottoman: [...new Set(m.map(x => x.ottoman).filter(Boolean))].slice(0, 2).join(' – '), origin: m.find(x => x.origin)?.origin || '', anlam } : null;
}

// Aday sırasına göre ilk bulunan maddeyi döndürür
async function ilkBulunan(a, ara) {
  let yedek = null;
  for (let i = 0; i < a.length; i += 6) {
    const parca = a.slice(i, i + 6), grup = await Promise.all(parca.map(ara));
    for (const [j, b] of grup.entries()) {
      if (!b) continue;
      // "kalbi" için "kalbî" gibi, yalnızca şapkayla tutan madde son çaredir
      if (kucuk(b.word) !== parca[j] && sapkasiz(kucuk(b.word)) === parca[j]) yedek ??= b;
      else return b;
    }
  }
  return yedek;
}

// İki sözlükte birden arar. Dönen: {word, origin, ottoman, tdk, kubbealti, ulasilamayan}.
// İkisinde de yoksa null; hiçbirine ulaşılamazsa hata fırlatır.
export async function anlamBul(kelime) {
  const a = adaylar(kelime), ulasilamayan = [];
  if (!a[0]) return null;
  const dene = (ad, is) => is.catch(e => { if (!ulasilamayan.includes(ad)) ulasilamayan.push(ad); return null; });
  let [t, k] = await Promise.all([dene('TDK', tdk(a[0])), dene('Kubbealtı', kubbealti(a[0]))]);
  if (!t && !k) {
    if (!ulasilamayan.includes('TDK')) t = await dene('TDK', ilkBulunan(a.slice(1), tdk));
    if (t && !ulasilamayan.includes('Kubbealtı')) k = await dene('Kubbealtı', kubbealti(kucuk(t.word)));
    else if (!t && !ulasilamayan.includes('Kubbealtı')) k = await dene('Kubbealtı', ilkBulunan(a.slice(1, 31), kubbealti));
  }
  if (!t && k && kucuk(k.word) !== a[0] && !ulasilamayan.includes('TDK')) t = await dene('TDK', tdk(kucuk(k.word)));
  if (!t && !k) { if (ulasilamayan.length) throw new Error('ulaşılamadı: ' + ulasilamayan); return null; }
  return { word: t?.word || k.word, origin: k?.origin || t?.origin || '', ottoman: k?.ottoman || '', tdk: t ? await yonlendirmeCoz(t.anlam) : [], kubbealti: k?.anlam || [], ulasilamayan };
}
