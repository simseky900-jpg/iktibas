// Kapak bordürleri: eski ciltlerden cetvel, köşebent, zencerek; Selçuklu yıldızı, baklava ve kıvrım dal. Hepsi SVG olarak çizilir.
import { YALDIZ } from './renk.js';
export const BORDUR = ['Yok', 'Cetvel', 'Köşebent', 'Zencerek', 'Baklava', 'Yıldız', 'Kıvrım dal'];
const T = 23; // örgülü şeridin eni
const f = v => +v.toFixed(2);
const yaprak = (x, y, a, u, g) => { // sivri uçlu damla: dip noktası, açı, uzunluk, genişlik
  const c = Math.cos(a), s = Math.sin(a), n = (p, q) => `${f(x + p * c - q * s)} ${f(y + p * s + q * c)}`;
  return `M${n(0, 0)}C${n(u * .15, g)} ${n(u * .62, g * .9)} ${n(u, 0)}C${n(u * .62, -g * .9)} ${n(u * .15, -g)} ${n(0, 0)}Z`;
};
const daire = (x, y, r) => `M${f(x - r)} ${f(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const yildiz = (x, y, R) => 'M' + Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? R * .7654 : R, a = i * Math.PI / 8; return `${f(x + r * Math.cos(a))} ${f(y + r * Math.sin(a))}`; }).join('L') + 'Z';

// Bir kenar boyunca örgü: [çizgi, dolgu]. x 0..u, y ekseni şeridin ortası
function serit(tip, u) {
  let c = '', d = '';
  if (tip === 5) { const n = Math.round(u / 19), p = u / n; for (let i = 0; i < n; i++) { const x = (i + .5) * p; c += yildiz(x, 0, p / 2 - .3); d += yildiz(x, 0, p * .2); } return [c, d, 1.2]; }
  if (tip === 6) {
    const n = Math.round(u / 34) * 2, p = u / n; c = 'M0 0';
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1, x = i * p; c += `C${f(x + p * .35)} ${s * 9} ${f(x + p * .65)} ${s * 9} ${f(x + p)} 0`;
      d += yaprak(x + p * .3, s * 5.6, -s * .75, 11.5, 3.6) + yaprak(x + p * .74, s * 5.4, -s * 2.2, 7, 2.4) + daire(x + p * .5, -s * 5.8, 1.5);
    }
    return [c, d, 1.4];
  }
  if (tip === 4) { const n = Math.round(u / 21), p = u / n, e = (x, a, b) => `M${f(x - a)} 0L${f(x)} ${-b}L${f(x + a)} 0L${f(x)} ${b}Z`; for (let i = 0; i < n; i++) { const x = (i + .5) * p; c += e(x, p / 2, 8.4); d += e(x, p * .27, 4.6); } return [c, d, 1.5]; }
  // zencerek: iki tel, kesişmede sırayla biri alttan geçer
  const n = Math.round(u / 17), p = u / n, a = 5.4, bos = 2.5;
  const y = x => a * Math.cos(Math.PI * x / p);
  for (const s of [1, -1]) {
    let ac = false;
    for (let i = 0; i <= n * 20; i++) {
      const x = i * p / 20, k = Math.floor(x / p), uz = Math.abs(x - (k + .5) * p), alt = (k % 2 ? 1 : -1) === s;
      if (alt && uz < bos) { ac = false; continue; }
      c += `${ac ? 'L' : 'M'}${f(x)} ${f(s * y(x))}`; ac = true;
    }
  }
  for (let i = 1; i < n; i++) d += daire(i * p, 0, 1.6);
  return [c, d, 2.3];
}
const KOSE = 'M0 0H92C88 9 79 11 70 11C72 23 64 32 54 32C56 44 44 56 32 54C32 64 23 72 11 70C11 79 9 88 0 92Z';
function kosebent() {
  const P = Math.PI / 4; let d = yaprak(13, 13, P, 33, 6.5) + daire(9, 9, 2.6);
  for (const s of [1, -1]) {
    const n = (a, b) => s > 0 ? [a, b] : [b, a], y = (a, b, aci, u, g) => yaprak(...n(a, b), s > 0 ? aci : Math.PI / 2 - aci, u, g);
    d += y(17, 11, .36, 27, 4.6) + y(20, 7, .02, 25, 3.4) + y(48, 6.5, .1, 20, 2.8) + y(40, 14, .75, 13, 2.8) + daire(...n(74, 5.5), 1.5) + daire(...n(49, 23), 1.6);
  }
  return d;
}

// zemin verilirse çerçevenin altı o renkle dolar: ebrunun kenarına deri geçirilmiş "çeharkuşe" cilt gibi
// en ve boy verilmezse 300×400'lük kapak çizilir (sol yanda sırt payı var); verilirse o boyda düz bir sayfa çerçevesi
export function bordurSvg(tip, renk, zemin, kabartma, en = 0, boy = 0) {
  if (!tip) return '';
  const G = en || 300, Y = boy || 400, [X0, Y0, X1, Y1] = en ? [2, 2, G - 2, Y - 2] : [33, 15, 285, 385];
  const YER = [[X0 + T, Y0 + T / 2, 0], [X1 - T, Y1 - T / 2, 180], [X0 + T / 2, Y1 - T, -90], [X1 - T / 2, Y0 + T, 90]];
  const y = YALDIZ[renk], boya = y ? 'url(#y)' : renk, dik = (i, kal) => `<rect x="${X0 + i}" y="${Y0 + i}" width="${X1 - X0 - 2 * i}" height="${Y1 - Y0 - 2 * i}" fill="none" stroke-width="${kal}"/>`;
  let g = '', dolgu = '';
  const halka = i => `<path fill="${zemin}" fill-rule="evenodd" d="M0 0H300V400H0ZM${X0 + i} ${Y0 + i}V${Y1 - i}H${X1 - i}V${Y0 + i}Z"/>`;
  if (tip === 1) {
    const a = X0 + 8, b = Y0 + 8, c = X1 - 8, e = Y1 - 8, k = 15;
    g = dik(0, 2.6) + `<path fill="none" stroke-width="1.2" d="M${a + k} ${b}H${c - k}V${b + k}H${c}V${e - k}H${c - k}V${e}H${a + k}V${e - k}H${a}V${b + k}H${a + k}Z"/>`
      + `<path stroke="none" d="${[[a, b], [c, b], [a, e], [c, e]].map(([x, z]) => { const m = x + (x === a ? 5 : -5), n = z + (z === b ? 5 : -5); return `M${m - 5} ${n}l5 -5 5 5 -5 5Z`; }).join('')}"/>`;
    dolgu = zemin && halka(8);
  } else if (tip === 2) {
    const kose = kosebent(), koy = ic => [[X0 + 3, Y0 + 3, 1, 1], [X1 - 3, Y0 + 3, -1, 1], [X0 + 3, Y1 - 3, 1, -1], [X1 - 3, Y1 - 3, -1, -1]].map(([x, z, a, b]) => `<g transform="translate(${x} ${z})scale(${a} ${b})">${ic}</g>`).join('');
    g = dik(0, 2.2) + koy(`<path fill="none" stroke-width="1.7" d="${KOSE}"/><path stroke="none" d="${kose}"/>`);
    dolgu = zemin && halka(3) + koy(`<path fill="${zemin}" d="${KOSE}"/>`);
  } else {
    const ust = serit(tip, X1 - X0 - 2 * T), yan = serit(tip, Y1 - Y0 - 2 * T);
    g = dik(0, 1.5) + dik(T, 1.5) + YER.map(([x, z, a], i) => { const s = i < 2 ? ust : yan; return `<g transform="translate(${x} ${z})rotate(${a})"><path fill="none" stroke-width="${s[2]}" d="${s[0]}"/><path stroke="none" d="${s[1]}"/></g>`; }).join('')
      + [[X0, Y0], [X1 - T, Y0], [X0, Y1 - T], [X1 - T, Y1 - T]].map(([x, z]) => `<rect x="${x}" y="${z}" width="${T}" height="${T}" fill="none" stroke-width="1.5"/><path stroke="none" d="${yildiz(x + T / 2, z + T / 2, 8.4)}"/>`).join('');
    dolgu = zemin && halka(T);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${G} ${Y}" width="${en ? G : 600}" height="${en ? Y : 800}" preserveAspectRatio="none">${y ? `<linearGradient id="y" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="46" y2="30" spreadMethod="reflect"><stop stop-color="${y[0]}"/><stop offset=".55" stop-color="${y[1]}"/><stop offset="1" stop-color="${y[2]}"/></linearGradient>` : ''}${dolgu || ''}${kabartma ? `<g transform="translate(.8 1.1)" fill="#000" stroke="#000" opacity=".42">${g}</g>` : ''}<g fill="${boya}" stroke="${boya}" stroke-linejoin="round">${g}</g></svg>`;
}
