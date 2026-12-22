// Renk hesabı (OKLCH), kartela ve hazır öneriler.
const cevir = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const dog = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const egri = v => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055;
export function lch(h) {
  const [r, g, b] = cevir(h).map(dog);
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s;
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, Math.hypot(A, B), Math.atan2(B, A)];
}
// Ekranda gösterilemeyen renk, tonu bozulmadan solgunlaştırılır
export function hex(L, C, H) {
  for (; ; C *= .94) {
    const A = C * Math.cos(H), B = C * Math.sin(H), l = (L + .3963377774 * A + .2158037573 * B) ** 3, m = (L - .1055613458 * A - .0638541728 * B) ** 3, s = (L - .0894841775 * A - 1.291485548 * B) ** 3;
    const r = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
    if (C < .002 || r.every(v => v > -.002 && v < 1.002)) return '#' + r.map(v => Math.round(egri(Math.min(1, Math.max(0, v))) * 255).toString(16).padStart(2, '0')).join('');
  }
}
const isik = h => { const [r, g, b] = cevir(h).map(dog); return .2126 * r + .7152 * g + .0722 * b; };
export const kontrast = (a, b) => { const x = isik(a), y = isik(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
// Seçilen renk zeminde okunmuyorsa tonunu koruyup açar ya da koyulaştırır
export function okunur(renk, zemin, en = 4.5) {
  if (kontrast(renk, zemin) >= en) return renk;
  const [L, C, H] = lch(renk), yon = L >= lch(zemin)[0] ? 1 : -1;
  for (const s of [yon, -yon]) for (let x = L; x > 0 && x < 1; x += s * .02) { const y = hex(x, C, H); if (kontrast(y, zemin) >= en) return y; }
  return kontrast('#ffffff', zemin) > kontrast('#000000', zemin) ? '#ffffff' : '#000000';
}
// Kapağın ana renginden kart zemini, mürekkep ve koyu perde (açık ve koyu tema)
const bellek = new Map();
export function tonlar(ana) {
  if (!bellek.has(ana)) {
    const [, C, H] = lch(ana), t = (L, c) => hex(L, Math.min(C, c), L < .5 && H > 1.15 && H < 2 ? 1.05 : H); // koyu sarı çamura dönmesin, kehribara kaysın
    bellek.set(ana, `--zl:${t(.94, .045)};--zd:${t(.27, .075)};--ml:${t(.36, .12)};--md:${t(.91, .055)};--k:${t(.25, .085)}`);
  }
  return bellek.get(ana);
}

export const YALDIZ = { '#d4af4a': ['#f6e3a1', '#c79a2e', '#8f6a17'], '#c9ced6': ['#ffffff', '#b9bfc9', '#858c98'], '#c87f54': ['#f3bd9a', '#c0744a', '#87452a'] };
export const KARTELA = [
  ['Canlı', [['Nar çiçeği', '#e3261c'], ['Turuncu', '#ff7a00'], ['Kanarya', '#ffd000'], ['Fıstık', '#9bd300'], ['Çimen', '#19b34a'], ['Turkuaz', '#00b8b0'], ['Gök', '#1fa2ff'], ['Kobalt', '#2f4bff'], ['Mor', '#7a3cff'], ['Erguvan', '#b93bd6'], ['Fuşya', '#ff2e93'], ['Mercan', '#ff6a5c']]],
  ['Eski cilt', [['Vişne çürüğü', '#5e1224'], ['Bordo', '#8a1c2c'], ['Kiremit', '#a8432a'], ['Taba', '#8a5224'], ['Kestane', '#5f3420'], ['Hardal', '#b98614'], ['Zeytin', '#5f6324'], ['Çam', '#17452f'], ['Petrol', '#0d4a57'], ['Lacivert', '#172554'], ['Patlıcan', '#3a1d4d'], ['Siyah', '#1a1a1d']]],
  ['Yumuşak', [['Gül kurusu', '#d9a0a0'], ['Şeftali', '#ffc9a8'], ['Limon', '#fff0a3'], ['Çağla', '#c9dc8f'], ['Nane', '#bfe8cf'], ['Su yeşili', '#b5e3e0'], ['Buz mavisi', '#c4dcf7'], ['Lavanta', '#d3c8f5'], ['Leylak', '#ecc8ec'], ['Pudra', '#f9d5de'], ['Kum', '#d9c7a3'], ['Duman', '#9aa1ac']]],
  ['Yaldız ve kâğıt', [['Altın', '#d4af4a'], ['Gümüş', '#c9ced6'], ['Bakır', '#c87f54'], ['Fildişi', '#f6efdf'], ['Krem', '#efe0bf'], ['Beyaz', '#ffffff']]]
];
const ADLAR = new Map(KARTELA.flatMap(x => x[1].map(([a, h]) => [h, a])));
export const renkAdi = h => ADLAR.get(h) || 'Kendi rengin';
export const swatch = h => YALDIZ[h] ? `linear-gradient(135deg,${YALDIZ[h].join(',')})` : h;

// Ebru takımları: koyu, ana, açık, vurgu, kâğıt. İlk yedisi geleneksel boyalar; sıraları kayıtlı kapaklar için değişmemeli.
export const BOYA = [
  ['#142a86', '#2f4bff', '#8fb2ff', '#e9a23b', '#f6efdf'], ['#7a1230', '#c9264f', '#f39aa9', '#26346f', '#fbeee4'], ['#0f4a3e', '#1f8367', '#9dd3b4', '#e2643b', '#f5efdc'],
  ['#8a4a00', '#e59b13', '#ffd76b', '#1d6076', '#fff6e0'], ['#48206c', '#8f45bd', '#dfa3e4', '#f0b43f', '#fbeef3'], ['#07586c', '#14a3b3', '#9ee6e1', '#d9452f', '#f7f2e2'], ['#2b2f38', '#66707f', '#c5cbd4', '#d4506f', '#f6f2ec'],
  ['#3b0a5e', '#ff2e93', '#ffb3d9', '#ffd000', '#fff6e6'], ['#00313d', '#00b8b0', '#a8f0e4', '#ff6a5c', '#fff4e3'], ['#1a1a1d', '#e3261c', '#ffb199', '#1fa2ff', '#f6efdf'], ['#10331f', '#7fb800', '#dcf29a', '#ff2e93', '#fbf8e8'], ['#172554', '#ff7a00', '#ffd0a0', '#1fa2ff', '#fdf5e8']
];
export const BOYA_AD = ['Çivit', 'Lök', 'Neft', 'Zırnık', 'Erguvan', 'Turkuaz', 'İs', 'Şerbet', 'Mercan adası', 'Bayram yeri', 'Bostan', 'Gün batımı'];
// Kapak rengi, bordür rengi
export const DUZ = [['#2f4bff', '#ffd000'], ['#e3261c', '#fff0a3'], ['#00b8b0', '#172554'], ['#ffd000', '#1a1a1d'], ['#ff2e93', '#3a1d4d'], ['#7a3cff', '#ffc9a8'], ['#ff7a00', '#172554'], ['#19b34a', '#f6efdf'], ['#172554', '#ff6a5c'], ['#f6efdf', '#e3261c'], ['#1fa2ff', '#ffffff'], ['#bfe8cf', '#17452f'], ['#f9d5de', '#8a1c2c']];
export const DERI = [['#8a5224', '#d4af4a'], ['#8a1c2c', '#d4af4a'], ['#17452f', '#d4af4a'], ['#172554', '#c9ced6'], ['#1a1a1d', '#d4af4a'], ['#5f3420', '#efe0bf'], ['#0d4a57', '#c87f54'], ['#3a1d4d', '#d4af4a'], ['#5e1224', '#f9d5de'], ['#5f6324', '#efe0bf']];

const zar = (a, b) => a + Math.random() * (b - a), sec = l => l[Math.floor(Math.random() * l.length)];
export { sec };
export function rastgeleEbru() {
  const h = zar(0, 6.283), kar = h + sec([Math.PI, 2.1, -2.1, 1.2]), yan = h + zar(-.45, .45);
  return [hex(zar(.27, .36), .13, h), hex(zar(.55, .68), .22, h), hex(zar(.82, .9), .09, yan), hex(zar(.65, .8), .19, kar), hex(.96, .02, kar)];
}
export function rastgeleKapak(deri) {
  const h = zar(0, 6.283), z = deri ? hex(zar(.27, .48), zar(.05, .11), h) : hex(zar(.45, .84), .24, h);
  const b = Math.random() < (deri ? .7 : .25) ? sec(Object.keys(YALDIZ)) : hex(lch(z)[0] > .62 ? zar(.24, .36) : zar(.84, .95), .13, h + sec([Math.PI, 2.1, -2.1, .5]));
  return [z, kontrast(b, z) >= 3 ? b : okunur(b, z, 3)];
}
export const rastgeleBordur = zemin => { const b = Math.random() < .35 ? sec(Object.keys(YALDIZ)) : sec(KARTELA.flatMap(x => x[1]))[1]; return kontrast(b, zemin) >= 3 ? b : okunur(b, zemin, 3); };
