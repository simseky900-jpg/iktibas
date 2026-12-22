// Fotoğraftan metin okuma. Tümüyle cihazda çalışır (Tesseract, Türkçe model); fotoğraf hiçbir yere gönderilmez.
const KOK = new URL('../vendor/ocr/', import.meta.url).href;
let isci = null, bildir = () => {};

function betik(src) {
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('yüklenemedi')); }; document.head.append(s); });
}
function hazirla() {
  return isci ??= (async () => {
    if (!window.Tesseract) await betik(KOK + 'tesseract.min.js');
    const w = await Tesseract.createWorker('tur', 1, {
      workerPath: KOK + 'worker.min.js', corePath: KOK.slice(0, -1), langPath: KOK.slice(0, -1),
      workerBlobURL: false, cacheMethod: 'none', gzip: true,
      logger: m => { if (m.status === 'recognizing text') bildir(m.progress); }
    });
    await w.setParameters({ preserve_interword_spaces: '0', user_defined_dpi: '300' });
    return w;
  })().catch(e => { isci = null; throw e; });
}

export async function resimAc(dosya) {
  try { return await createImageBitmap(dosya, { imageOrientation: 'from-image' }); } catch {}
  const i = new Image(), u = URL.createObjectURL(dosya);
  try { i.src = u; await i.decode(); return i; } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); }
}
export function tuval(img, aci = 0, enCok = 2400) {
  const o = Math.min(1, enCok / Math.max(img.width, img.height)), w = Math.round(img.width * o), h = Math.round(img.height * o);
  const c = document.createElement('canvas'), yan = aci % 180 !== 0;
  c.width = yan ? h : w; c.height = yan ? w : h;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.translate(c.width / 2, c.height / 2); x.rotate(aci * Math.PI / 180); x.drawImage(img, -w / 2, -h / 2, w, h);
  return c;
}

// Gölgeyi ve sarı ışığı giderir: her nokta, çevresindeki kâğıt parlaklığına bölünür.
function duzlestir(c) {
  const w = c.width, h = c.height, B = 24, gw = Math.ceil(w / B), gh = Math.ceil(h / B);
  const src = c.getContext('2d').getImageData(0, 0, w, h).data;
  const g = new Uint8ClampedArray(w * h), hist = Array.from({ length: gw * gh }, () => new Uint16Array(32));
  for (let y = 0, i = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4, p++) {
    // fosforlu kalem altında yazı kaybolmasın diye en parlak kanal ağırlıklı
    const v = Math.max(src[i], src[i + 1]) * .7 + src[i + 1] * .3; g[p] = v;
    hist[(y / B | 0) * gw + (x / B | 0)][g[p] >> 3]++;
  }
  let kagit = hist.map(k => { let n = 0, t = 0; for (const v of k) n += v; for (let b = 31; b >= 0; b--) { t += k[b]; if (t >= n * .2) return b * 8 + 6; } return 255; });
  // komşu bloklarla yumuşat; koyu blok (resim, başparmak) komşusundan beslenir
  kagit = kagit.map((_, i) => { const X = i % gw, Y = i / gw | 0; let s = 0, n = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const v = kagit[(Y + b) * gw + X + a]; if (X + a >= 0 && X + a < gw && v !== undefined) { s += v; n++; } } return Math.max(60, s / n); });
  const cik = document.createElement('canvas'); cik.width = w; cik.height = h;
  const cx = cik.getContext('2d'), im = cx.createImageData(w, h), d = im.data;
  for (let y = 0, p = 0; y < h; y++) {
    const fy = Math.min(gh - 1, Math.max(0, y / B - .5)), y0 = fy | 0, y1 = Math.min(gh - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < w; x++, p++) {
      const fx = Math.min(gw - 1, Math.max(0, x / B - .5)), x0 = fx | 0, x1 = Math.min(gw - 1, x0 + 1), tx = fx - x0;
      const k = (kagit[y0 * gw + x0] * (1 - tx) + kagit[y0 * gw + x1] * tx) * (1 - ty) + (kagit[y1 * gw + x0] * (1 - tx) + kagit[y1 * gw + x1] * tx) * ty;
      const v = Math.min(255, g[p] / k * 250); d[p * 4] = d[p * 4 + 1] = d[p * 4 + 2] = v; d[p * 4 + 3] = 255;
    }
  }
  cx.putImageData(im, 0, 0);
  return cik;
}

// Fosforlu kalem: kelimenin çevresindeki kâğıt, sayfanın geneline göre belirgin biçimde renkli mi?
function renklilik(c) {
  const w = c.width, d = c.getContext('2d').getImageData(0, 0, w, c.height).data;
  return b => {
    const s = [];
    const ax = Math.max(1, (b.x1 - b.x0) / 24 | 0), ay = Math.max(1, (b.y1 - b.y0) / 10 | 0);
    for (let y = b.y0; y < b.y1; y += ay) for (let x = b.x0; x < b.x1; x += ax) {
      const i = (y * w + x) * 4, M = Math.max(d[i], d[i + 1], d[i + 2]);
      if (M > 90) s.push((M - Math.min(d[i], d[i + 1], d[i + 2])) / M);
    }
    s.sort((a, b) => a - b);
    return s.length ? s[s.length >> 1] : 0;
  };
}

const KISALTMA = /^(dr|prof|doç|hz|sn|av|bkz|vb|vs|yy|s|c|st|mr|mrs|no|çev|ör|örn|\p{L})\.$/iu;
const BITIS = /[.!?…]["”»’')\]]*$/;

// Dönen: { cumleler: [{ kelimeler:[{t, emin}], isaretli }], sayfa }
export async function sayfayiOku(c, ilerleme) {
  bildir = ilerleme;
  const w = await hazirla();
  const { data } = await w.recognize(duzlestir(c), {}, { blocks: true, text: false });
  const renk = renklilik(c), satirlar = [];
  for (const b of data.blocks || []) for (const p of b.paragraphs) p.lines.forEach((l, i) => {
    const k = l.words.filter(x => x.text.trim() && x.confidence > 15 && /[\p{L}\p{N}.,;:!?"“”'’«»…\-–—]/u.test(x.text));
    if (k.length && k.reduce((t, x) => t + x.confidence, 0) / k.length > 38) satirlar.push({ k, bas: i === 0 });
  });
  // Sayfanın en üstünde ya da altında tek başına duran sayı, sayfa numarasıdır
  let sayfa = '';
  for (const i of [satirlar.length - 1, 0]) {
    const t = satirlar[i]?.k.map(x => x.text).join('').replace(/^[-–—•.]+|[-–—•.]+$/g, '');
    if (!sayfa && /^\d{1,4}$/.test(t || '')) { sayfa = t; satirlar.splice(i, 1); }
  }
  const hepsi = [];
  for (const s of satirlar) s.k.forEach((x, i) => {
    let t = x.text.trim();
    const onceki = hepsi.at(-1), r = renk(x.bbox);
    if (i === 0 && onceki && /\p{L}[-¬‐]$/u.test(onceki.t) && /^\p{Ll}/u.test(t)) {
      onceki.t = onceki.t.replace(/[-¬‐]$/, '') + t; onceki.emin &&= x.confidence > 70; return;
    }
    hepsi.push({ t, emin: x.confidence > 70, r, bas: i === 0 && s.bas });
  });
  const taban = hepsi.map(x => x.r).sort((a, b) => a - b)[hepsi.length * .3 | 0] || 0;
  const cumleler = [];
  let su = [];
  const kapat = () => { if (su.length) cumleler.push({ kelimeler: su, isaretli: su.filter(x => x.r > taban + .2).length / su.length > .5 }); su = []; };
  hepsi.forEach((x, i) => {
    const sonraki = hepsi[i + 1];
    su.push(x);
    if (!sonraki) return;
    if (BITIS.test(x.t) && !KISALTMA.test(x.t) && !/^\p{Ll}/u.test(sonraki.t)) kapat();
  });
  kapat();
  return { cumleler, sayfa };
}
