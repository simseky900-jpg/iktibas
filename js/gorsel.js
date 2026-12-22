// Alıntıyı ya da kelimeyi, ekranda göründüğü gibi bir resme çizer (paylaşmak için). Her şey cihazda olur.
import { bordurSvg } from './bordur.js';
import { doku, stil, ustYazi, duzMu, cerceveRengi, sayfaBorduru } from './kapak.js';
const W = 360, K = 3, EN_AZ = 450, EN_COK = 640; // çizim birimi; resim 3 katı (1080 px), boyu 4:5 ile 9:16 arasında, gerekirse uzar
const SERIF = 'Literata,Georgia,serif', UI = '"Instrument Sans",system-ui,sans-serif', AR = 'Amiri,serif';
const resim = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('resim')); i.src = u; });
const saydam = (h, a) => `rgba(${[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join()},${a})`;

function satirlar(x, metin, en) {
  const L = [];
  for (const p of String(metin).split('\n')) {
    let s = '';
    for (let k of p.trim().split(/\s+/)) {
      if (s && x.measureText(s + ' ' + k).width <= en) { s += ' ' + k; continue; }
      if (s) L.push(s);
      while (x.measureText(k).width > en && k.length > 1) { let n = k.length - 1; while (n > 1 && x.measureText(k.slice(0, n)).width > en) n--; L.push(k.slice(0, n)); k = k.slice(n); }
      s = k;
    }
    L.push(s);
  }
  return L;
}
// Son satırda tek kelime kalmasın: satır sayısını artırmayan en dar ene göre böler
function dengele(x, metin, en) {
  return String(metin).split('\n').flatMap(p => { let L = satirlar(x, p, en); if (L.length > 1 && L.length < 9) for (let w = en * .97; w > en * .55; w *= .97) { const Y = satirlar(x, p, w); if (Y.length > L.length) break; L = Y; } return L; });
}
// Parça: { t metin, f yazı tipi, w kalınlık, p punto, a satır aralığı, u üst boşluk, orta, sag, altin, renk, no sıra numarası, sigdir }
function olc(x, P, en, kat) {
  let y = 0;
  for (const p of P) {
    const kur = () => { x.font = `${p.w || 400} ${p.pt}px ${p.f}`; if ('letterSpacing' in x) x.letterSpacing = p.f === SERIF ? `${-.02 * p.pt}px` : '0px'; };
    p.pt = p.p * kat; kur();
    if (p.sigdir) while (x.measureText(p.t).width > en && p.pt > 20) { p.pt -= 1; kur(); }
    p.ic = p.no ? 24 * kat + 2 : 0; p.L = p.f === SERIF ? dengele(x, p.t, en) : satirlar(x, p.t, en - p.ic); p.sat = p.pt * p.a; p.y = y += p.u ? p.u * kat : 0; y += p.L.length * p.sat;
  }
  return y;
}
function yaz(x, P, sol, ust, en, renk, foto) {
  x.textBaseline = 'alphabetic';
  if (foto) { x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 14 * K; x.shadowOffsetY = K; }
  for (const p of P) {
    x.font = `${p.w || 400} ${p.pt}px ${p.f}`; if ('letterSpacing' in x) x.letterSpacing = p.f === SERIF ? `${-.02 * p.pt}px` : '0px';
    x.direction = p.f === AR ? 'rtl' : 'ltr'; x.textAlign = p.orta ? 'center' : 'left';
    p.L.forEach((s, i) => {
      const y = ust + p.y + i * p.sat, taban = y + p.sat / 2 + p.pt * (p.f === AR ? .24 : .33);
      if (p.altin) { const g = x.createLinearGradient(sol + en * .45, y + p.sat * .1, sol + en * .55, y + p.sat * .9); [[0, '#fdf0c0'], [.42, '#e6c363'], [.6, '#dfb550'], [1, '#f5dd92']].forEach(a => g.addColorStop(...a)); x.fillStyle = g; } else x.fillStyle = p.renk || renk;
      if (p.no && !i) x.fillText(p.no, sol, taban);
      x.fillText(s, p.orta ? sol + en / 2 : sol + p.ic, taban);
    });
  }
  x.shadowColor = 'transparent';
}
function ser(x, r, H) { // resmi taşırarak sığdırır
  const o = Math.max(W / r.naturalWidth, H / r.naturalHeight), w = r.naturalWidth * o, h = r.naturalHeight * o; x.drawImage(r, (W - w) / 2, (H - h) / 2, w, h);
}
function isima(x, H, ort, yc, a, b) { // CSS'teki eliptik geçiş
  x.save(); x.translate(W / 2, H * .3); x.scale(W * ort, H * yc); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(-9, -9, 18, 18); x.restore();
}
// b: { tur, kp, foto (adres), perde (0-1), alinti {metin, yazar, kaynak} | kelime {osm, kelime, koken, baslik, anlam[], cumle, kaynak} }
export async function gorselYap(b) {
  const { kp, tur } = b, kelime = tur === 'kelime', on = b.foto ? '#ffffff' : ustYazi(kp), acik = !b.foto && duzMu(kp), yazili = !b.foto && kp.y === 'sayfa' && kp.yr;
  const P = [], ekle = (t, o) => t && P.push({ t: String(t), f: UI, a: 1.4, ...o });
  if (kelime) {
    const k = b.kelime, ara = acik || yazili ? on : '#f3dc98';
    ekle(k.osm, { f: AR, p: 96, a: 1.4, orta: 1, sigdir: 1, altin: !acik && !yazili });
    ekle(k.kelime, { f: SERIF, w: 500, p: 44, a: 1.12, orta: 1, sigdir: 1 });
    ekle(k.koken, { p: 16, orta: 1, u: 8 });
    ekle(k.baslik, { w: 600, p: 14.5, u: 22, renk: ara });
    k.anlam.forEach((t, i) => ekle(t, { p: 17, a: 1.48, u: i ? 7 : 6, no: k.anlam.length > 1 ? i + 1 + '.' : '' }));
    ekle(k.cumle, { f: SERIF, p: 17, a: 1.42, u: 24 }); ekle(k.kaynak, { w: k.cumle ? 400 : 500, p: 14, u: k.cumle ? 6 : 24 });
  } else {
    const q = b.alinti, n = q.metin.length;
    ekle(q.metin, { f: SERIF, p: n < 90 ? 32 : n < 180 ? 28 : n < 420 ? 23 : 19, a: 1.38 });
    ekle(q.yazar, { w: 600, p: 15.5, u: 22 }); ekle(q.kaynak, { p: 14.5, u: q.yazar ? 1 : 22 });
  }
  const metin = P.map(p => p.t).join(' ') + ' 0123456789.“”';
  const tip = b.foto ? 0 : sayfaBorduru(kp);
  const [, zemin] = await Promise.all([
    Promise.all([`400 20px ${SERIF}`, `500 20px ${SERIF}`, `400 20px ${UI}`, `500 20px ${UI}`, `600 20px ${UI}`, `400 20px ${AR}`].map(f => document.fonts.load(f, metin).catch(() => {}))),
    b.foto ? resim(b.foto) : kp.t === 'duz' ? null : doku(kp).then(resim)
  ]);
  const c = document.createElement('canvas'); let x = c.getContext('2d');
  const yan = tip ? 48 : 34, dik = tip === 2 ? 86 : tip ? 58 : 44, en = W - 2 * yan;
  let kat = 1, boy = olc(x, P, en, 1); while (boy + 2 * dik > EN_COK && kat > .82) boy = olc(x, P, en, kat -= .04);
  const oran = b.foto ? W * zemin.naturalHeight / zemin.naturalWidth : 0, H = Math.ceil(Math.max(EN_AZ, Math.min(EN_COK, oran), boy + 2 * dik));
  c.width = W * K; c.height = H * K; x = c.getContext('2d'); x.scale(K, K); x.imageSmoothingQuality = 'high';
  const k = /--k:(#\w+)/.exec(stil(kp))[1], tam = r => { x.fillStyle = r; x.fillRect(0, 0, W, H); };
  tam(kp.t === 'ebru' || b.foto ? k : kp.z); if (zemin) ser(x, zemin, H);
  // Perdeler css/style.css'teki .sZemin kurallarıyla aynı
  if (b.foto) tam(`rgba(0,0,0,${b.perde})`);
  else if (kp.t === 'ebru') tam(saydam(k, kelime ? .76 : .66));
  else if (kp.t === 'deri' && !acik) isima(x, H, 1.2, .8, saydam(k, .22), saydam(k, .72));
  else { if (kp.t === 'deri' && kelime) tam(saydam(kp.z, .62)); isima(x, H, 1.1, .7, 'rgba(255,255,255,.1)', 'rgba(0,0,0,.06)'); }
  if (tip) {
    const w = W - 24, h = H - 24, u = URL.createObjectURL(new Blob([bordurSvg(tip, cerceveRengi(kp), '', kp.t === 'deri', w, h).replace(/width="[\d.]+" height="[\d.]+" preserve/, `width="${w * K}" height="${h * K}" preserve`)], { type: 'image/svg+xml' }));
    try { const s = await resim(u); x.globalAlpha = .9; x.drawImage(s, 12, 12, w, h); x.globalAlpha = 1; } finally { URL.revokeObjectURL(u); }
  }
  olc(x, P, en, kat); yaz(x, P, yan, (H - boy) / 2, en, on, !!b.foto);
  return new Promise((ok, no) => c.toBlob(r => r ? ok(r) : no(new Error('resim')), 'image/jpeg', .92));
}
