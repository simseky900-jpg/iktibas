/* Ebru teknesi. Boyalar gerçek ebrudaki gibi sırayla damlatılır, her damla öncekileri iter;
   sonra biz ve tarakla çekilir. Her nokta, işlemler sondan başa geri alınarak boyanır; bu yüzden her çözünürlükte keskindir. */
const rast = t => () => { t = t + 0x6D2B79F5 | 0; let r = Math.imul(t ^ t >>> 15, 1 | t); r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r; return ((r ^ r >>> 14) >>> 0) / 4294967296; };
const renk = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

function tekne(tohum, boyalar, oran, istenen) {
  const r = rast(tohum * 7919 + 13), op = [], n = boyalar.length;
  const damla = (x, y, c, k) => op.push({ t: 0, x, y, k: k * k, c });
  const ilk = Math.floor(r() * 5), desen = istenen ?? ilk; // 0 şal, 1 gelgit, 2 taraklı, 3 dalgalı, 4 bülbül yuvası, 5 battal
  // Zemin: iri damlalar, üstüne orta, en son serpme
  for (let i = 0; i < 26; i++) damla(r() * 1.2 - .1, r() * (oran + .2) - .1, 1 + Math.floor(r() * (n - 1)), .1 + r() * .11);
  for (let i = 0; i < 30; i++) damla(r(), r() * oran, Math.floor(r() * n), .035 + r() * .075);
  for (let i = 0; i < 16; i++) damla(r(), r() * oran, r() < .6 ? n - 1 : 1 + Math.floor(r() * (n - 1)), .008 + r() * .02);
  const tara = (dik, s, a, l, yon) => op.push({ t: dik ? 1 : 2, s, a, l, o: r() * s, yon });
  const cevir = (x, y, R, a) => op.push({ t: 3, x, y, R: R * R, a });
  if (desen === 0) { for (let i = 0; i < 4; i++) cevir(.15 + r() * .7, r() * oran, .16 + r() * .16, (r() < .5 ? -1 : 1) * (1 + r() * 1.6)); }
  else if (desen < 5) {
    tara(false, .2 + r() * .08, .16 + r() * .08, .045, true);
    tara(true, .2 + r() * .1, .14 + r() * .08, .045, true);
    if (desen === 2) tara(true, .07 + r() * .025, .1, .013, false);
    if (desen === 3) { tara(true, .13, .14, .022, false); op.push({ t: 4, s: .3 + r() * .15, a: .055, f: r() * 6 }); op.push({ t: 5, s: .34, a: .04, f: r() * 6 }); }
    if (desen === 4) { const g = 1 / 3; for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) cevir((i + (j % 2 ? 0 : .5)) * g, (j + .5) * oran / 4.6, .1, 5.2); }
  }
  return op.reverse();
}

function boya(w, h, tohum, boyalar, desen) {
  const op = tekne(tohum, boyalar, h / w, desen), pal = boyalar.map(renk), d = new Uint8ClampedArray(w * h * 4), N = op.length;
  const nokta = (x, y) => {
    for (let i = 0; i < N; i++) {
      const o = op[i];
      if (o.t === 0) {
        const dx = x - o.x, dy = y - o.y, q = dx * dx + dy * dy;
        if (q < o.k) return o.c;
        const m = Math.sqrt(1 - o.k / q); x = o.x + dx * m; y = o.y + dy * m;
      } else if (o.t < 3) {
        const u = (o.t === 1 ? x : y) + o.o, k = Math.floor(u / o.s), f = Math.abs(u - (k + .5) * o.s);
        const z = o.a * Math.exp(-f / o.l) * (o.yon && k & 1 ? -1 : 1);
        if (o.t === 1) y -= z; else x -= z;
      } else if (o.t === 3) {
        const dx = x - o.x, dy = y - o.y, q = (dx * dx + dy * dy) / o.R;
        if (q < 6) { const a = -o.a * Math.exp(-q * 1.4), c = Math.cos(a), s = Math.sin(a); x = o.x + dx * c - dy * s; y = o.y + dx * s + dy * c; }
      } else if (o.t === 4) x -= o.a * Math.sin(y / o.s * 6.283 + o.f);
      else y -= o.a * Math.sin(x / o.s * 6.283 + o.f);
    }
    return 0;
  };
  const alt = [.25, .75];
  for (let j = 0, p = 0; j < h; j++) for (let i = 0; i < w; i++, p += 4) {
    let R = 0, G = 0, B = 0;
    for (const v of alt) for (const u of alt) { const c = pal[nokta((i + u) / w, (j + v) / w)]; R += c[0]; G += c[1]; B += c[2]; }
    // aharlı kâğıt dokusu
    const g = ((i * 73 ^ j * 151) * 2654435761 >>> 27) / 4 - 4;
    d[p] = R / 4 + g; d[p + 1] = G / 4 + g; d[p + 2] = B / 4 + g; d[p + 3] = 255;
  }
  return new ImageData(d, w, h);
}

// Deri: hücreli gözenek, ışık alan kabartı, ellenmiş gibi dalgalı ton ve koyulaşmış kenarlar
function deri(w, h, ana) {
  const [R, G, B] = renk(ana), H = new Float32Array(w * h), c = w / 58, d = new Uint8ClampedArray(w * h * 4);
  const rs = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const gur = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (rs(i, j) * (1 - u) + rs(i + 1, j) * u) * (1 - v) + (rs(i, j + 1) * (1 - u) + rs(i + 1, j + 1) * u) * v; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const px = x / c + gur(x / c / 3, y / c / 3) * 1.3, py = y / c * 1.12 + gur(x / c / 3 + 50, y / c / 3) * 1.3, i = Math.floor(px), j = Math.floor(py); let a = 9, b = 9;
    for (let n = -1; n < 2; n++) for (let m = -1; m < 2; m++) { const dx = i + m + rs(i + m, j + n) - px, dy = j + n + rs(i + m + 91, j + n + 37) - py, q = dx * dx + dy * dy; if (q < a) { b = a; a = q; } else if (q < b) b = q; }
    const v = Math.min(1, (Math.sqrt(b) - Math.sqrt(a)) * 2.6); H[y * w + x] = v * v * (3 - 2 * v);
  }
  for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p += 4) {
    const o = y * w + x, v = H[o], isik = (v - H[o - (x > 0)]) + (v - H[y > 0 ? o - w : o]);
    const kenar = Math.min(x, w - 1 - x, y, h - 1 - y) / w, s = (.83 + .17 * v) * (.9 + .2 * gur(x / w * 4, y / w * 4) + .07 * (gur(x / w * 13, y / w * 13) - .5)) * (1 - .3 * Math.exp(-kenar * 24)), e = isik * 20;
    d[p] = R * s + e; d[p + 1] = G * s + e; d[p + 2] = B * s + e; d[p + 3] = 255;
  }
  return new ImageData(d, w, h);
}

onmessage = async e => {
  const { no, w, h, tohum, boyalar, desen, ana } = e.data;
  try {
    const c = new OffscreenCanvas(w, h); c.getContext('2d').putImageData(ana ? deri(w, h, ana) : boya(w, h, tohum, boyalar, desen), 0, 0);
    postMessage({ no, blob: await c.convertToBlob({ type: 'image/webp', quality: .9 }) });
  } catch (x) { postMessage({ no, hata: String(x) }); }
};
