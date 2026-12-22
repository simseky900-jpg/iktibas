// Kapak tasarlama ekranı: tür, hazır öneriler, bordür, renkler ve kartela.
import { BOYA, BOYA_AD, DUZ, DERI, KARTELA, renkAdi, swatch, rastgeleEbru, rastgeleKapak, rastgeleBordur, kontrast, okunur, sec } from './renk.js';
import { BORDUR } from './bordur.js';
import { DESEN, duzelt, eb, kapakSinif, bordurAdres, onizle, basili, yaziRengi, yaziZemini, cerceveRengi } from './kapak.js';
const $ = (s, k = document) => k.querySelector(s);
const TUR = [['ebru', 'Ebru'], ['duz', 'Düz renk'], ['deri', 'Deri']], ALTIN = '#d4af4a';
const ayni = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const zeminRengi = k => k.t !== 'ebru' ? k.z : k.y === 'sayfa' ? yaziZemini(k) : k.kn;

export function tasarimGovde() {
  return `<div class="tas"><div class="tasUst"><div id="tKapak"></div><div class="tasTur"><div class="secim" role="group" aria-label="Kapak türü">${TUR.map(([v, a]) => `<button type="button" data-t="${v}">${a}</button>`).join('')}</div><button type="button" class="btn" id="tSurpriz"><svg aria-hidden="true"><use href="#i-zar"/></svg>Şansıma</button></div></div><div id="tAyar"></div></div>`;
}
// etiket: kapağın üstündeki başlık; dönen: güncel kapak ve değişti mi.
// k.y 'sayfa' ise kapak değil, alıntının ya da kelimenin sayfası tasarlanır: sırt, etiket ve kenar şeridi yoktur
export function tasarimKur(kok, ilk, etiket) {
  let k = duzelt(ilk), yuva = k.t === 'ebru' ? 1 : 'z'; const sayfa = k.y === 'sayfa';
  const bas = JSON.stringify(k), ust = $('#tKapak', kok), ayar = $('#tAyar', kok);
  const renk = (y = yuva) => y === 'yr' ? yaziRengi(k) : typeof y === 'string' ? k[y] : k.r[y];
  // Ebrunun boyaları ayrı, kapağın üstündekiler ayrı: biri değişince öbürü kıpırdamaz
  const gruplar = () => {
    const ust = [...(k.b ? [...(k.t === 'ebru' && !sayfa ? [['kn', 'Kenar']] : []), ['br', 'Bordür']] : []), ['yr', 'Yazı'], ...(basili(k) || sayfa ? [] : [['et', 'Etiket']])];
    return k.t === 'ebru' ? [['Ebrunun boyaları', [[0, 'Koyu'], [1, 'Ana'], [2, 'Açık'], [3, 'Vurgu'], [4, 'Zemin']]], [sayfa ? 'Bordür ve yazı' : 'Kenar ve yazı', ust]] : [['', [['z', sayfa ? 'Zemin' : 'Kapak'], ...ust]]];
  };
  const yuvalar = () => gruplar().flatMap(g => g[1]);
  const oneriler = () => k.t === 'ebru'
    ? BOYA.map((r, i) => `<button type="button" class="onr" data-boya="${i}" aria-pressed="${ayni(r, k.r)}" aria-label="${BOYA_AD[i]}"><i style="background:linear-gradient(115deg,${r.map((c, j) => `${c} ${j * 20}% ${j * 20 + 20}%`).join(',')})"></i><span>${BOYA_AD[i]}</span></button>`).join('')
    : (k.t === 'duz' ? DUZ : DERI).map(([z, b], i) => `<button type="button" class="onr" data-ikili="${i}" aria-pressed="${z === k.z && b === k.br}" aria-label="${renkAdi(z)} ve ${renkAdi(b)}"><i style="background:${z};--c:${swatch(b)}" class="iki"></i><span>${renkAdi(z)}</span></button>`).join('');

  function kapakCiz() {
    const el = ust.firstElementChild, h = `<div class="${kapakSinif(k)}" ${eb(k)}>${etiket}</div>`;
    const t = document.createElement('div'); t.innerHTML = h; const y = t.firstElementChild;
    if (sayfa) { y.classList.add('yaprak'); y.style.setProperty('--b', bordurAdres(k.b, cerceveRengi(k), '', k.t === 'deri', 270, 360)); }
    if (el) { // yeni resim gelene dek eskisi durur, kapak boş kalıp yanıp sönmez
      const e = el.style.getPropertyValue('--e'), u = el._url; el.className = y.className + (k.t === 'duz' || e ? ' serili' : ''); el.style.cssText = y.style.cssText; el.dataset.e = y.dataset.e;
      if (k.t !== 'duz' && e.startsWith('url')) el.style.setProperty('--e', e); el._url = u;
    } else ust.append(y);
    onizle(ust.firstElementChild, { ...k, r: [...k.r] });
  }
  function ciz() {
    if (!yuvalar().some(x => x[0] === yuva)) yuva = k.t === 'ebru' ? 1 : 'z';
    const kay = [...ayar.querySelectorAll('.serit')].map(x => x.scrollLeft), odak = document.activeElement?.closest?.('#tAyar button')?.dataset;
    kok.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === k.t));
    ayar.innerHTML = `${k.t === 'ebru' ? `<div class="tBas"><h3>Desen</h3><button type="button" class="duz" id="tYeni"><svg aria-hidden="true"><use href="#i-dondur"/></svg>Yeniden at</button></div><div class="serit">${DESEN.map(([d, a]) => `<button type="button" class="cip" data-desen="${d}" aria-pressed="${k.d === d}">${a}</button>`).join('')}</div>` : ''}
<div class="tBas"><h3>${k.t === 'ebru' ? 'Boya takımları' : k.t === 'duz' ? 'Canlı öneriler' : 'Deri önerileri'}</h3></div><div class="serit">${oneriler()}</div>
<div class="tBas"><h3>Bordür</h3></div><div class="serit">${BORDUR.map((a, i) => { const z = zeminRengi(k); return `<button type="button" class="onr" data-b="${i}" aria-pressed="${k.b === i}"><i style="background:${bordurAdres(i, okunur(k.br, z, 1.4), '', false)} center/100% 100%,${z}"></i><span>${a}</span></button>`; }).join('')}</div>
${k.t === 'ebru' || sayfa ? '' : `<div class="tBas"><h3>Başlık</h3></div><div class="secim iki" role="group" aria-label="Başlık">${[['baski', 'Kapağa basılı'], ['etiket', 'Kâğıt etiket']].map(([v, a]) => `<button type="button" data-y="${v}" aria-pressed="${k.y === v}">${a}</button>`).join('')}</div>`}
<div class="tBas"><h3>Renkler</h3><button type="button" class="duz" id="tRast"><svg aria-hidden="true"><use href="#i-zar"/></svg>Rastgele</button></div>
${gruplar().map(([ad, L]) => `${ad ? `<h4 class="yuvaAd">${ad}</h4>` : ''}<div class="yuvalar" role="group" aria-label="${ad || 'Hangi renk değişsin'}">${L.map(([y, a]) => `<button type="button" data-yuva="${y}" aria-pressed="${yuva === y}"><i style="background:${swatch(renk(y))}"></i><span>${a}</span></button>`).join('')}</div>`).join('')}
<div class="kartela">${KARTELA.map(([ad, l]) => `<h4>${ad}</h4><div>${l.map(([a, h]) => `<button type="button" data-renk="${h}" aria-label="${a}" title="${a}" aria-pressed="${renk() === h}" style="background:${swatch(h)};--t:${okunur(h, h, 4)}"></button>`).join('')}${ad === 'Yaldız ve kâğıt' ? `<label class="kendi" title="Kendi rengin"><input type="color" value="${renk()}" aria-label="Kendi rengin"></label>` : ''}</div>`).join('')}</div><p class="ipucu" aria-live="polite">${yuvalar().find(x => x[0] === yuva)[1]} rengi: <b>${renkAdi(renk())}</b>${yuva === 'yr' && kontrast(renk(), yaziZemini(k)) < 3 ? '. Bu renk zeminde zor okunuyor.' : ''}</p>${yuva === 'yr' && k.yr ? '<button type="button" class="duz" id="tOto">Yazı rengini kendi seçsin</button>' : ''}`;
    ayar.querySelectorAll('.serit').forEach((x, i) => { x.scrollLeft = kay[i] || 0; });
    if (odak) { const [a, v] = Object.entries(odak)[0] || []; if (a) ayar.querySelector(`[data-${a}="${v}"]`)?.focus({ preventScroll: true }); }
    kapakCiz();
  }
  const boyaVer = h => { if (typeof yuva === 'string') k[yuva] = h; else k.r[yuva] = h; };
  // Hazır takım ya da tür değişince: elle seçilen yazı yeni zeminde okunmuyorsa kendiliğinden seçime döner
  const yaziBak = () => { if (k.yr && kontrast(k.yr, yaziZemini(k)) < 3) k.yr = null; };
  const boyaTakimi = r => { if (k.kn === k.r[0]) k.kn = r[0]; k.r = [...r]; };
  const tohum = () => { k.s = Math.floor(Math.random() * 1e6); };
  const bordurUydur = () => { if (kontrast(k.br, zeminRengi(k)) < 2.2) k.br = okunur(k.br, zeminRengi(k), 3); };
  const renkAt = () => { if (k.t === 'ebru') { k.r = rastgeleEbru(); k.kn = k.r[0]; k.br = rastgeleBordur(k.kn); } else [k.z, k.br] = rastgeleKapak(k.t === 'deri'); };
  kok.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.t) {
      if (d.t === k.t) return; const once = k.t; k.t = d.t;
      // Türün kendine yakışan renkleriyle başla; geri dönünce ebru boyaları durur
      if (k.t !== 'ebru') { [k.z, k.br] = sec(k.t === 'duz' ? DUZ : DERI); if (once === 'ebru' && !k.b) k.b = k.t === 'deri' ? 2 : 1; } else k.br = kontrast(ALTIN, k.kn) > 3 ? ALTIN : k.r[4];
      yaziBak();
    } else if (d.desen) k.d = +d.desen;
    else if (d.boya) { boyaTakimi(BOYA[d.boya]); bordurUydur(); }
    else if (d.ikili) { [k.z, k.br] = (k.t === 'duz' ? DUZ : DERI)[d.ikili]; yaziBak(); }
    else if (d.b) { k.b = +d.b; if (k.b) { bordurUydur(); if (k.t === 'ebru') yuva = 'br'; } }
    else if (d.y) { k.y = d.y; yaziBak(); }
    else if (d.yuva) yuva = /^\d$/.test(d.yuva) ? +d.yuva : d.yuva;
    else if (d.renk) boyaVer(d.renk);
    else if (b.id === 'tYeni') tohum();
    else if (b.id === 'tRast') { renkAt(); yaziBak(); }
    else if (b.id === 'tOto') k.yr = null;
    else if (b.id === 'tSurpriz') {
      k.t = sec(TUR)[0]; k.d = sec(DESEN)[0]; k.b = Math.random() < .15 ? 0 : 1 + Math.floor(Math.random() * 6); tohum();
      if (Math.random() < .5) renkAt(); else if (k.t === 'ebru') { k.r = [...sec(BOYA)]; k.kn = k.r[0]; k.br = kontrast(ALTIN, k.kn) > 3 ? ALTIN : k.r[4]; } else [k.z, k.br] = sec(k.t === 'duz' ? DUZ : DERI);
      yaziBak();
    } else return;
    ciz();
  });
  ayar.addEventListener('input', e => { if (e.target.type === 'color') { boyaVer(e.target.value.toLowerCase()); $(`[data-yuva="${yuva}"] i`, ayar).style.background = e.target.value; kapakCiz(); } });
  ayar.addEventListener('change', e => { if (e.target.type === 'color') ciz(); });
  ciz();
  return { al: () => k, degisti: () => JSON.stringify(k) !== bas };
}
