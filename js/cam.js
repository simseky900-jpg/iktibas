// Kenarında ışığı kıran cam. Yalnızca Chromium, backdrop-filter içinde SVG süzgecini destekler;
// diğer tarayıcılar style.css'teki sade buzlu camı kullanır.
const destek = !!navigator.userAgentData?.brands?.some(b => b.brand === 'Chromium') && !matchMedia('(prefers-reduced-transparency: reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';
let kok, sayac = 0;

function harita(w, h, r, kenar) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data;
  for (let j = 0, p = 0; j < h; j++) for (let i = 0; i < w; i++, p += 4) {
    // yuvarlak köşeli dikdörtgenin kenarına uzaklık ve dışa bakan yön
    const px = i + .5 - w / 2, py = j + .5 - h / 2, qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r);
    let nx = 0, ny = 0, ic;
    if (qx > 0 && qy > 0) { const u = Math.hypot(qx, qy) || 1; nx = qx / u; ny = qy / u; ic = r - u; }
    else if (qx > qy) { nx = 1; ic = r - qx; } else { ny = 1; ic = r - qy; }
    const t = Math.max(0, 1 - Math.max(0, ic) / kenar), g = t * t * (3 - 2 * t) * 127;
    d[p] = 128 - Math.sign(px) * nx * g; d[p + 1] = 128 - Math.sign(py) * ny * g; d[p + 2] = 128; d[p + 3] = 255;
  }
  x.putImageData(im, 0, 0); return c.toDataURL();
}
function uygula(el) {
  const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
  if (!w || !h || el._cam === w + 'x' + h) return; el._cam = w + 'x' + h;
  if (!kok) { kok = document.createElementNS(NS, 'svg'); kok.setAttribute('width', 0); kok.setAttribute('height', 0); kok.style.position = 'absolute'; kok.setAttribute('aria-hidden', 'true'); document.body.append(kok); }
  const id = el._camId ??= 'cam' + ++sayac; document.getElementById(id)?.remove();
  const r = Math.min(w, h, 2 * parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0) / 2;
  kok.insertAdjacentHTML('beforeend', `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceGraphic" stdDeviation="${el.dataset.bulanik || 4}" result="b"/><feImage href="${harita(w, h, r, Math.min(22, h / 2.4))}" x="0" y="0" width="${w}" height="${h}" result="m" preserveAspectRatio="none"/>
<feDisplacementMap in="b" in2="m" scale="54" xChannelSelector="R" yChannelSelector="G" result="k"/><feColorMatrix in="k" type="saturate" values="1.6"/></filter>`);
  el.style.backdropFilter = `url(#${id})`;
}
const goz = destek && new ResizeObserver(l => l.forEach(x => uygula(x.target)));
export function camla(el) { if (goz && el) goz.observe(el); }
