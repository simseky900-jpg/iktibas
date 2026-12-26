import { ac, veri, koy, sil, yedek, yedekYukle, uid, kucuk, norm, kiyas } from './depo.js';
import { anlamBul, temizKelime, tdkAdres, kubbeAdres } from './sozluk.js';
import { resimAc, tuval, sayfayiOku } from './oku.js';
import { kapak, kapakYaz, kapakTasi, kapakYedek, kapakYukle, kapakSinif, ebruSer, eb, stil, bordurAdres, duzelt, duzMu, yuzey, yuzeySinif, sahne, sayfaBorduru, cerceveRengi, dokuTemizle } from './kapak.js';
import { fotoKoy, fotoAdres, fotoTemizle, fotoYedek, fotoYukle, fotoKimlik } from './foto.js';
import { tasarimGovde, tasarimKur } from './tasarim.js';
import { BOYA, DERI } from './renk.js';
import { gorselYap } from './gorsel.js';
import { camla } from './cam.js';

const SURUM = '12';
const $ = (s, k = document) => k.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const ikon = i => `<svg aria-hidden="true"><use href="#i-${i}"/></svg>`;
const ls = { al(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }, koy(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const ekran = $('#ekran'), dlg = $('#sayfa'), ic = $('#sIc');
const etiketler = s => [...new Set(String(s).split(/[,#;]/).map(x => kucuk(x.trim())).filter(Boolean))];
const ara = (q, ...alan) => !q || kucuk(alan.flat().join(' ')).includes(kucuk(q).trim());

let sekme = 'alintilar', kitap = null;
const sz = { q: '', cip: '', sira: 'yeni', wq: '', ac: false };

// ---------- Bildirim ----------
const bld = $('#bildirim'); let bldT, geriAl;
if (!bld.showPopover) { // eski tarayıcı: açık alt sayfanın içinde de görünsün diye oraya taşınır
  bld.hidden = true;
  bld.showPopover = () => { (dlg.open ? dlg : document.body).append(bld); bld.classList.add('acik'); bld.hidden = false; };
  bld.hidePopover = () => { document.body.append(bld); bld.classList.remove('acik'); bld.hidden = true; };
}
function bildirim(m, geri) {
  geriAl = geri; $('span', bld).textContent = m; $('button', bld).hidden = !geri;
  try { bld.hidePopover(); } catch {}
  bld.showPopover(); clearTimeout(bldT); bldT = setTimeout(() => { try { bld.hidePopover(); } catch {} }, geri ? 6000 : 2600);
}
$('button', bld).onclick = () => { bld.hidePopover(); dene(geriAl); };
async function dene(is) {
  try { await is(); ciz(); return true; }
  catch (e) { console.error(e); bildirim('Kaydedilemedi. Cihazda boş yer olduğundan emin ol.'); return false; }
}

// ---------- Ekranlar ----------
const kim = q => q.book || q.author ? `<b>${esc(q.author || q.book)}</b>${esc([q.author && q.book, q.page && 's. ' + q.page].filter(Boolean).join(', '))}` : 'Kitap belirtilmedi';
const yildiz = (q, sinif) => `<button type="button" class="${sinif}" data-fav="${esc(q.id)}" aria-pressed="${!!q.fav}" aria-label="Favori"><svg class="dolar" aria-hidden="true"><use href="#i-yildiz"/></svg></button>`;
// Alıntının görünüşü: kendine özel tasarımı varsa o, yoksa kitabının kapağı
const alintiKapagi = q => q.kp || kapak(q.book);
const kart = q => { const k = kapak(q.book); return `<article style="${stil(alintiKapagi(q))}" class="kart renk${q.text.length < 90 ? ' kisa' : ''}"><button class="ac" data-alinti="${esc(q.id)}"><q>${esc(q.text)}</q><span class="alt"><span class="minik ${kapakSinif(k)}" aria-hidden="true" ${eb(k)}>${q.book ? etiket({ ad: q.book }, 'span') : ''}</span><span>${kim(q)}</span></span></button>${yildiz(q, 'yildiz')}</article>`; };
const bos = (b, p, dugme = '') => `<div class="bos"><h2>${b}</h2><p>${p}</p>${dugme}</div>`;
const yuv = (is, i, ad, ek = '') => `<button type="button" class="yuv cam ${ek}" data-is="${is}" aria-label="${ad}">${ikon(i)}</button>`;
// Günün alıntısı: gün boyunca aynı kalır; yeterince favori varsa onlardan seçilir
function gunun() {
  const f = veri.alinti.filter(q => q.fav), h = (f.length > 2 ? f : veri.alinti).slice().sort((a, b) => a.created - b.created), n = new Date();
  return h[Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5) % h.length];
}
const sirala = { yeni: (a, b) => b.created - a.created, eski: (a, b) => a.created - b.created, sayfa: (a, b) => kiyas(a.book || '~', b.book || '~') || (parseFloat(a.page) || 1e9) - (parseFloat(b.page) || 1e9) || a.created - b.created };

function alintiListesi() {
  const L = veri.alinti.filter(q => (!sz.cip || (sz.cip === '*' ? q.fav : q.tags?.includes(sz.cip.slice(1)))) && ara(sz.q, q.text, q.book, q.author, q.note, q.tags || [])).sort(sirala[sz.sira]);
  return L.length ? L.map(kart).join('') : bos('Eşleşen alıntı yok', 'Başka bir kelimeyle ara ya da filtreyi kaldır.');
}
function kelimeListesi() {
  const L = veri.kelime.filter(w => ara(sz.wq, w.word, w.asked, w.tdk || [], w.kubbealti || [], w.general || [], w.note, w.book)).sort((a, b) => kiyas(a.word, b.word));
  if (!L.length) return '';
  let son = '';
  return `<div class="kelimeler">${L.map(w => { const h = harf(w), ilk = h !== son; son = h; return kelimeKarti(w, ilk ? h : ''); }).join('')}</div>`;
}
// Yazılan kelime sözlükte yoksa en üstte ekleme satırı çıkar; tek alan hem arar hem ekler
function sozlukSonuc() {
  const w = temizKelime(sz.wq), ekle = w.length > 1 && !kelimeKaydi(w) ? `<button class="yeniK" data-yeni="${esc(w)}">${ikon('arti')}<span>“${esc(w)}” kelimesini ekle<small>Anlamı TDK ve Kubbealtı'ndan gelir</small></span></button>` : '';
  return ekle + (veri.kelime.length ? kelimeListesi() || (ekle ? '' : bos('Eşleşen kelime yok', 'Başka bir kelime yaz.')) : '');
}
const ilkAnlam = w => [...(w.kubbealti || []), ...(w.tdk || []), ...(w.general || [])][0] || (w.status === 'new' ? 'Anlamı internete bağlanınca aranacak' : 'Anlam eklenmedi');
const harf = w => (w.word[0] || '#').toLocaleUpperCase('tr');
const osm = w => (w.ottoman || '').split(' – ')[0], osmSinif = w => `ar${osm(w).length > 9 ? ' uzunAr' : ''}`;
// Kelime rengini ve arkasını geçtiği kitabın kapağından alır; kitapsız kelimenin de hep aynı, kendi kapağı vardır
const kelimeKapagi = w => { if (w.kp) return w.kp; if (w.book) return kapak(w.book); const n = [...w.word].reduce((a, c) => a + c.codePointAt(0), 0), [z, br] = DERI[n % DERI.length]; return duzelt({ t: 'deri', z, br, b: 1 + n % 6, s: 1, d: 1 }); };
const kelimeKarti = (w, h = '') => `<button class="kel renk" style="${stil(kelimeKapagi(w))}" data-kelime="${esc(w.id)}"${h ? ` data-h="${esc(h)}"` : ''}>${w.ottoman ? `<span class="${osmSinif(w)}" dir="rtl" lang="ar">${esc(osm(w))}</span>` : ''}<b style="--n:${Math.max(4, Math.max(...w.word.split(/[\s-]+/).map(x => x.length)))}">${esc(w.word)}</b><span class="an">${esc(ilkAnlam(w))}</span>${w.book ? `<small>${esc(w.book)}</small>` : ''}</button>`;
// Lügatin kendi cildi: bordo deri, altın köşebent
const LUGAT = duzelt({ t: 'deri', z: '#8a1c2c', b: 2, br: '#d4af4a', s: 1, d: 1 });
let lugatKapak = LUGAT;
// Günün kelimesi ve alıntısı: kendi fotoğrafı konmuşsa kapak yerine o görünür
const PERDE = { alinti: 58, kelime: 68 };
const fotoIz = (x, tur) => x.foto ? `data-foto="${esc(x.foto)}" data-perde="${(+x.perde || PERDE[tur]) / 100}"` : '';
async function gunFotosu() {
  const el = $('[data-foto]', ekran); if (!el) return;
  const u = await fotoAdres(el.dataset.foto).catch(() => null); if (!u) return; // fotoğraf bulunamazsa kapak kalır
  el.style.setProperty('--foto', `url("${u}")`); el.style.setProperty('--p', el.dataset.perde);
  el.classList.remove('duzluk', 'yazili'); el.classList.add('gunFoto');
}
function lugatBasi() {
  const A = veri.kelime.filter(w => w.kubbealti?.length || w.tdk?.length || w.general?.length).sort((a, b) => a.created - b.created), n = new Date(), w = A[Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5) % A.length], k = lugatKapak = w ? kelimeKapagi(w) : LUGAT;
  return `<section class="lugat renk c-${k.t}${yuzeySinif(k)}" ${w ? fotoIz(w, 'kelime') : ''} ${eb(k)}><i class="cerceve"></i><div class="vUst"><h1>${w ? 'Günün kelimesi' : 'Sözlük'}</h1>${yuv('ayarlar', 'ayar', 'Ayarlar', 'koyucam')}</div>${w ? `<button class="gun" data-kelime="${esc(w.id)}">${w.ottoman ? `<span class="altin ${osmSinif(w)}" dir="rtl" lang="ar">${esc(osm(w))}</span>` : ''}<b>${esc(w.word)}</b><span class="an">${esc(ilkAnlam(w))}</span></button>` : `<div class="gun"><b>${veri.kelime.length ? 'Lügatin' : 'Kendi lügatini kur'}</b><span class="an">${veri.kelime.length ? 'Anlamlar internete bağlanınca gelir.' : 'Merak ettiğin kelimeyi aşağıya yaz. Anlamı TDK ve Kubbealtı\'ndan gelir.'}</span></div>`}</section>`;
}
// Rafa elle eklenen kitaplar; alıntısı ya da kelimesi olmasa da rafta durur
const RAF = 'iktibas-raf';
let raf = []; try { const r = JSON.parse(localStorage.getItem(RAF)); if (Array.isArray(r)) raf = r.filter(k => k && typeof k.ad === 'string' && k.ad); } catch {}
const rafYaz = L => { localStorage.setItem(RAF, JSON.stringify(L)); raf = L; }; // yer yoksa hata verir, dene() bildirir
function kitaplar() {
  const m = new Map();
  const al = b => m.get(b) || m.set(b, { ad: b, yazar: '', n: 0, k: 0, son: 0 }).get(b);
  for (const q of veri.alinti) { const x = al(q.book || ''); x.n++; if (q.author && q.created >= x.son) x.yazar = q.author; x.son = Math.max(x.son, q.created); }
  for (const w of veri.kelime) if (w.book) { const x = al(w.book); x.k++; x.son = Math.max(x.son, w.created); }
  for (const r of raf) { const x = al(r.ad); x.yazar ||= r.yazar || ''; x.son = Math.max(x.son, +r.created || 0); }
  return [...m.values()].sort((a, b) => !a.ad - !b.ad || b.son - a.son);
}
const say = x => [x.n && x.n + ' alıntı', x.k && x.k + ' kelime'].filter(Boolean).join(', ') || 'Henüz boş';

const etiket = (x, h) => `<${h} class="etiket"><b>${esc(x.ad || 'Kitapsız alıntılar').replace(/-/g, '\u2011')}</b>${x.yazar ? `<span>${esc(x.yazar)}</span>` : ''}</${h}>`;
const EKRAN = {
  alintilar() {
    if (!veri.alinti.length) return `<section class="vitrin karsilama renk" ${eb(duzelt({ t: 'ebru', s: 1453, d: 3, r: BOYA[0], b: 0 }))}><div class="vUst"><h1>İktibas</h1>${yuv('ayarlar', 'ayar', 'Ayarlar', 'koyucam')}</div><div class="soz"><h2>Sevdiğin cümleleri topla</h2><p>Kitabın sayfasını çek, istediğin cümleye dokun. Anlamını bilmediğin kelimelere de sonra buradan bakarsın.</p><div class="ikili"><button class="btn ana" data-is="cek">${ikon('kamera')}Sayfayı çek</button><button class="btn" data-is="yaz">Elle yaz</button></div></div></section>`;
    const t = new Map(); veri.alinti.forEach(q => (q.tags || []).forEach(x => t.set(x, (t.get(x) || 0) + 1)));
    const cip = (v, ad) => `<button class="cip" data-cip="${esc(v)}" aria-pressed="${sz.cip === v}">${esc(ad)}</button>`;
    const fav = veri.alinti.some(q => q.fav);
    if (sz.cip && (sz.cip === '*' ? !fav : !t.has(sz.cip.slice(1)))) sz.cip = '';
    const g = gunun(), k = alintiKapagi(g);
    const bas = sz.ac ? `<div class="ust"><input class="ara" id="ara" type="search" enterkeyhint="search" placeholder="Alıntılarda ara" aria-label="Alıntılarda ara" value="${esc(sz.q)}"><button type="button" class="duz" data-is="araKapat">Vazgeç</button></div>`
      : `<section class="vitrin renk c-${k.t}" ${fotoIz(g, 'alinti')} ${eb(k)}><div class="vUst"><h1>Bugünün alıntısı</h1>${yuv('araAc', 'ara', 'Alıntılarda ara', 'koyucam')}${yuv('ayarlar', 'ayar', 'Ayarlar', 'koyucam')}</div><button class="vAc${g.text.length > 150 ? ' uzunca' : ''}" data-alinti="${esc(g.id)}"><q>${esc(g.text)}</q><span class="kim">${kim(g)}</span></button></section>`;
    return bas + `<div class="cipler" role="group" aria-label="Filtre">${cip('', 'Tümü')}${fav ? cip('*', 'Favoriler') : ''}${[...t].sort((a, b) => b[1] - a[1] || kiyas(a[0], b[0])).map(([x]) => cip('#' + x, x)).join('')}<select class="cip" id="sira" aria-label="Sıralama">${[['yeni', 'En yeni'], ['eski', 'En eski'], ['sayfa', 'Kitap sırası']].map(([v, a]) => `<option value="${v}"${sz.sira === v ? ' selected' : ''}>${a}</option>`).join('')}</select></div><div class="dizi" id="sonuc">${alintiListesi()}</div>`;
  },
  kitaplar() {
    if (kitap !== null) {
      const x = kitaplar().find(k => k.ad === kitap);
      if (x) {
        const q = veri.alinti.filter(a => (a.book || '') === kitap).sort(sirala.sayfa), w = veri.kelime.filter(k => kitap && k.book === kitap).sort((a, b) => kiyas(a.word, b.word)), k = kapak(kitap), [sinif, bicim] = sahne(k);
        return `<section class="kbas renk${sinif}" ${bicim}><div class="dugmeler">${yuv('geri', 'geri', 'Kitaplara dön', 'koyucam')}${kitap ? yuv('kapakTasarla', 'palet', 'Kapağı tasarla', 'koyucam') + yuv('kitapDuzen', 'kalem', 'Kitabı düzenle', 'koyucam') : ''}</div><div class="${kapakSinif(k)}" ${eb(k)}>${etiket(x, 'h1')}</div><p>${say(x)}</p>${kitap ? `<div class="ikili kEkle"><button type="button" class="btn cam koyucam" data-is="kitabaAlinti">${ikon('alinti')}Alıntı ekle</button><button type="button" class="btn cam koyucam" data-is="kelimeEkle">${ikon('sozluk')}Kelime ekle</button></div>` : ''}</section><div class="dizi">${q.map(kart).join('')}</div>${w.length ? `<h2 class="bolum">Bu kitaptan kelimeler</h2><div class="kelimeler">${w.map(x => kelimeKarti(x)).join('')}</div>` : ''}`;
      }
      kitap = null;
    }
    const L = kitaplar();
    return `<div class="ust"><h1>Kitaplar</h1>${yuv('ayarlar', 'ayar', 'Ayarlar')}</div>` + (L.length ? `<div class="raf">${L.map(x => { const k = kapak(x.ad); return `<button class="cilt" data-kitap="${esc(x.ad)}"><span class="${kapakSinif(k)}" ${eb(k)}>${etiket(x, 'span')}</span><small>${say(x)}</small></button>`; }).join('')}</div>` : bos('Rafın boş', 'Okuduğun kitabı ekle, kendi kapağıyla burada yerini alsın.', '<button type="button" class="btn ana" data-is="kitapEkle">Kitap ekle</button>'));
  },
  sozluk() {
    const H = [...new Set([...veri.kelime].sort((a, b) => kiyas(a.word, b.word)).map(harf))];
    return `<div class="sozluk${sz.wq ? ' ariyor' : ''}">${lugatBasi()}<form id="kform"><input class="ara" id="kara" type="search" enterkeyhint="done" autocapitalize="off" autocomplete="off" placeholder="Kelime yaz: ekle ya da ara" aria-label="Kelime ekle ya da sözlüğümde ara" value="${esc(sz.wq)}"></form>${H.length > 3 ? `<div class="harfS" role="group" aria-label="Harfe git">${H.map(h => `<button type="button" data-harf="${esc(h)}">${esc(h)}</button>`).join('')}</div>` : ''}<div id="sonuc">${sozlukSonuc()}</div></div>`;
  }
};
function ayarlar() {
  sayfaAc({ baslik: 'Ayarlar', govde: `${CSS.supports('color', 'light-dark(#000,#fff)') ? `<h3 class="gb ilk">Görünüm</h3><div class="secim uc" role="group" aria-label="Görünüm">${[['sistem', 'Sistem'], ['acik', 'Açık'], ['koyu', 'Koyu']].map(([t, a]) => `<button type="button" data-tema="${t}" aria-pressed="${tema.al() === t}">${a}</button>`).join('')}</div><h3 class="gb">Kayıtların</h3>` : ''}<div class="ikili"><button class="btn" data-is="yedekIndir">Yedeği kaydet</button><button class="btn" data-is="yedekSec">Yedek yükle</button><button class="btn" data-is="yedekYapistir">Yedek yapıştır</button><button class="btn" data-is="metin">Metni kopyala</button></div><p class="dip">${veri.alinti.length} alıntı ve ${veri.kelime.length} kelime yalnızca bu cihazda duruyor. Telefon değiştirmeden önce yedeğini kaydet. Eski İktibas'taki “Yedeği kopyala” ile aldığın yedek de burada açılır.</p><p class="dip">Kelime anlamları <a href="https://sozluk.gov.tr" target="_blank" rel="noopener">TDK Güncel Türkçe Sözlük</a>'ten ve <a href="https://lugatim.com" target="_blank" rel="noopener">Kubbealtı Lugatı</a>'ndan alınır. İktibas bu kurumların resmî uygulaması değildir. Fotoğraflar cihazında, açık kaynaklı Tesseract ile okunur.</p><p class="dip"><a href="gizlilik.html">Gizlilik</a>, sürüm ${SURUM}</p>` });
}
const SIRA = ['alintilar', 'kitaplar', 'sozluk'];
function ciz() {
  ekran.innerHTML = EKRAN[sekme](); ebruSer(ekran); cerceveBoya($('.lugat .cerceve'), lugatKapak); gunFotosu();
  document.querySelectorAll('.tab').forEach(t => t.dataset.tab === sekme ? t.setAttribute('aria-current', 'page') : t.removeAttribute('aria-current'));
  $('.tabbar').style.setProperty('--i', SIRA.indexOf(sekme));
  const ad = sekme === 'sozluk' ? 'Kelime ekle' : kitap ? 'Bu kitaba ekle' : sekme === 'kitaplar' ? 'Kitap ekle' : 'Alıntı ekle';
  $('#ekle').setAttribute('aria-label', ad); $('#ekle span').textContent = ad;
}
const listele = h => { $('#sonuc').innerHTML = h; ebruSer(ekran); };
// Kitap açılıp kapanırken kapak raftan büyür, rafa geri döner
const kapakBul = ad => [...ekran.querySelectorAll('[data-kitap]')].find(x => x.dataset.kitap === ad)?.querySelector('.kapak');
function gec(is, ad) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return is();
  const el = kapakBul(ad); if (el) el.style.viewTransitionName = 'kapak';
  document.startViewTransition(() => { is(); const y = kapakBul(ad); if (y) y.style.viewTransitionName = 'kapak'; }).finished.finally(() => { const y = kapakBul(ad); if (y) y.style.viewTransitionName = ''; });
}

// ---------- Alt sayfa (tek seferde bir tane; Android geri tuşu kapatır) ----------
let kirli = null, kapaninca = null;
function sayfaAc({ baslik, sol = 'Kapat', sag = '', govde, alt = '', tam = false, sinif = '', zemin = '', renk = '' }) {
  kirli = kapaninca = null;
  ic.innerHTML = `${zemin}<header class="sUst"><button class="duz" type="button" data-kapat>${sol}</button><h2 id="sBaslik">${esc(baslik)}</h2><span>${sag}</span></header><div class="sGov">${govde}</div>${alt ? `<footer class="sAlt">${alt}</footer>` : ''}`;
  dlg.className = (tam ? 'tam ' : '') + sinif; dlg.style.cssText = renk; delete dlg.dataset.kayit; ebruSer(dlg);
  if (!dlg.open) { history.pushState({ sayfa: 1 }, ''); dlg.showModal(); }
}
function kapat(zorla) {
  if (!dlg.open) return;
  seciciKapat();
  if (!zorla && kirli?.() && !confirm('Değişiklikler kaydedilmedi. Yine de kapatılsın mı?')) return;
  kirli = null; history.back();
}
function kapandi() { yarimKelime = null; kapaninca?.(); kapaninca = null; dlg.style.removeProperty('--cek'); dlg.close(); if (bld.classList.contains('acik')) document.body.append(bld); ic.innerHTML = ''; ciz(); }
addEventListener('popstate', () => {
  if (dlg.open) {
    if (seciciKapat()) { history.pushState({ sayfa: 1 }, ''); return; } // geri tuşu önce kitap listesini kapatır
    if (kirli?.() && !confirm('Değişiklikler kaydedilmedi. Yine de kapatılsın mı?')) { history.pushState({ sayfa: 1 }, ''); return; }
    kapandi();
  } else if (kitap !== null) { const ad = kitap; kitap = null; gec(ciz, ad); }
});
dlg.addEventListener('cancel', e => { e.preventDefault(); if (!seciciKapat()) kapat(); });
dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-kapat]')) kapat(); });
{ // üstten aşağı çekerek kapatma
  let y0 = null, dy = 0;
  ic.addEventListener('pointerdown', e => { if (e.target.closest('.sUst') && !e.target.closest('button')) { y0 = e.clientY; dy = 0; ic.setPointerCapture(e.pointerId); } });
  ic.addEventListener('pointermove', e => { if (y0 !== null) { dy = Math.max(0, e.clientY - y0); dlg.style.setProperty('--cek', dy + 'px'); } });
  const birak = () => { if (y0 === null) return; y0 = null; dlg.style.removeProperty('--cek'); if (dy > 110) kapat(); };
  ic.addEventListener('pointerup', birak); ic.addEventListener('pointercancel', () => { dy = 0; birak(); });
}

// ---------- Alıntı ayrıntısı ----------
const kelimeKaydi = t => { const n = norm(temizKelime(t)); return n && veri.kelime.find(w => norm(w.asked) === n || norm(w.word) === n); };
function alintiAc(id) {
  const q = veri.alinti.find(x => x.id === id); if (!q) return;
  const metin = esc(q.text).replace(/(&(?:#\d+|\w+);)|([\p{L}\p{M}'’]+)([.,;:!?…”»)]*)/gu, (h, kac, m, son) => kac || temizKelime(m).length < 2 ? h : `<span class="kk"><button type="button" class="k${kelimeKaydi(m) ? ' var' : ''}">${m}</button>${son}</span>`);
  const kp = alintiKapagi(q), dg = (a, i, ad) => `<button type="button" class="yuv cam" data-a="${a}" aria-label="${ad}">${ikon(i)}</button>`;
  sayfaAc({
    baslik: '', sinif: 'derin renk', renk: yuzey(kp), zemin: `<div class="sZemin c-${kp.t}" ${eb(kp)}><i class="cerceve"></i></div>`,
    sol: 'Kapat', sag: `<button type="button" class="yuv cam" data-a="fav" aria-pressed="${!!q.fav}" aria-label="Favori"><svg class="dolar" aria-hidden="true"><use href="#i-yildiz"/></svg></button>${dg('arka', 'palet', 'Görünüm')}${dg('duzenle', 'kalem', 'Düzenle')}`,
    govde: `<div class="orta"><blockquote class="buyuk${q.text.length > 180 ? ' uzunca' : ''}">${metin}</blockquote><p class="kim">${kim(q)}</p>${q.note ? `<p class="notum">${esc(q.note)}</p>` : ''}${q.tags?.length ? `<p class="etk">${q.tags.map(t => '#' + esc(t)).join('  ')}</p>` : ''}</div>`,
    alt: `<div id="kutu" aria-live="polite"></div><div class="eylem"><p>Anlamı için bir kelimeye dokun</p>${dg('paylas', 'paylas', 'Görsel olarak paylaş')}${dg('kopya', 'kopya', 'Metni kopyala')}${dg('sil', 'sil', 'Alıntıyı sil')}</div>`
  });
  arkaSer(q, kp); dlg.dataset.kayit = q.id;
  $('.sGov', ic).onclick = e => {
    const k = e.target.closest('.k');
    if (!k) { aramaNo++; $('#kutu').innerHTML = ''; ic.querySelectorAll('.k.sec').forEach(x => x.classList.remove('sec')); }
    else {
      ic.querySelectorAll('.k.sec').forEach(x => x.classList.remove('sec')); k.classList.add('sec');
      kelimeKutusu($('#kutu'), k.textContent, { quoteId: q.id, book: q.book, page: q.page, ctx: q.text }, () => k.classList.add('var'));
      setTimeout(() => k.isConnected && k.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 400);
    }
  };
  const yazi = `“${q.text}”\n— ${[q.author, q.book].filter(Boolean).join(', ') || 'Kaynak belirtilmedi'}${q.page ? ', s. ' + q.page : ''}`;
  ic.querySelectorAll('[data-a]').forEach(b => b.onclick = async () => {
    const a = b.dataset.a;
    if (a === 'duzenle') alintiFormu(veri.alinti.find(x => x.id === q.id) || q);
    else if (a === 'arka') { aramaNo++; ic.querySelectorAll('.k.sec').forEach(x => x.classList.remove('sec')); $('#kutu .arka') ? $('#kutu').innerHTML = '' : arkaKutusu(q.id, kp); }
    else if (a === 'fav') { const y = { ...veri.alinti.find(x => x.id === q.id) }; y.fav = !y.fav; if (await dene(() => koy('alinti', y))) { q.fav = y.fav; b.setAttribute('aria-pressed', y.fav); } }
    else if (a === 'kopya') kopyala(yazi, 'Alıntı kopyalandı');
    else if (a === 'paylas') gorselPaylas(b, 'alinti', q.id, kp, q.book || q.author || 'alinti', { alinti: { metin: q.text, yazar: q.author || q.book, kaynak: [q.author && q.book, q.page && 's. ' + q.page].filter(Boolean).join(', ') } });
    else { const son = veri.alinti.find(x => x.id === q.id) || q; if (await dene(() => sil('alinti', q.id))) { kapat(true); bildirim('Alıntı silindi', () => koy('alinti', son)); } }
  });
}
// Alıntının ve kelimenin arkası: kitabın soluk kapağı (bordürü sayfa çerçevesi olur) ya da kişinin kendi fotoğrafı
function cerceveBoya(c, kp) {
  if (!c?.clientWidth) return;
  c.style.backgroundImage = bordurAdres(sayfaBorduru(kp), cerceveRengi(kp), '', kp.t === 'deri', c.clientWidth, c.clientHeight);
}
// Uzun yazıda süs geri çekilir, yazı öne çıkar
const doluBak = acik => { const g = $('.sGov', ic); dlg.classList.toggle('dolu', acik && g.scrollHeight > g.clientHeight + 4); };
let cerceveKapak = null;
addEventListener('resize', () => { if (dlg.open && cerceveKapak) cerceveBoya($('.cerceve', ic), cerceveKapak); cerceveBoya($('.lugat .cerceve'), lugatKapak); });
async function arkaSer(q, kp, tur = 'alinti') {
  const z = $('.sZemin', ic), u = q.foto ? await fotoAdres(q.foto).catch(() => null) : null; if (!z?.isConnected) return;
  z.classList.toggle('fotolu', !!u); dlg.classList.toggle('cerceveli', !u && !!sayfaBorduru(kp)); dlg.classList.toggle('duzluk', !u && duzMu(kp)); dlg.classList.toggle('yazili', !u && !!(kp.y === 'sayfa' && kp.yr)); dlg.classList.toggle('fotoS', !!u);
  doluBak(!u);
  if (u) { z.style.setProperty('--foto', `url("${u}")`); z.style.setProperty('--p', (q.perde || PERDE[tur]) / 100); }
  cerceveKapak = u ? null : kp; if (!u) cerceveBoya($('.cerceve', ic), kp);
}
// Alıntının ya da kelimenin görünüşü: kitabın kapağı, kendi tasarımı (kp) ya da kendi fotoğrafı (foto). Fotoğraf varsa o görünür.
let arkaBag = null;
const elde = new Map(), ayniMi = (a, b) => JSON.stringify(a || null) === JSON.stringify(b || null); // kapağa dönülünce önceki tasarım ve fotoğraf hatırlansın
const yenile = (tur, id, kutu) => { tur === 'alinti' ? alintiAc(id) : kelimeAc(id); if (kutu) $('[data-a=arka]', ic)?.click(); };
const sakla = q => elde.set(q.id, { ...elde.get(q.id), ...(q.foto ? { foto: q.foto, perde: q.perde } : {}), ...(q.kp ? { kp: q.kp } : {}) });
function arkaKutusu(id, kp, tur = 'alinti') {
  const P = PERDE[tur], al = () => veri[tur].find(x => x.id === id), q = al(), el = $('#kutu'); if (!q || !el) return;
  const mod = q.foto ? 'foto' : q.kp ? 'tasarim' : 'kapak', cogul = tur === 'kelime' ? 'kelimelerine' : 'alıntılarına';
  const kardes = mod !== 'kapak' && q.book ? veri[tur].filter(x => x.book === q.book && x.id !== id && (mod === 'foto' ? x.foto !== q.foto || (x.perde || P) !== (q.perde || P) : x.foto || !ayniMi(x.kp, q.kp))) : [];
  const hepsi = kardes.length ? `<button type="button" class="btn" data-ar="hepsi">Bu kitabın bütün ${cogul} koy</button>` : '';
  el.innerHTML = `<div class="madde arka"><h3>Görünüm</h3><div class="secim uc" role="group" aria-label="Görünüm">${[['kapak', q.book ? 'Kapak' : 'Hazır'], ['tasarim', 'Tasarım'], ['foto', 'Fotoğraf']].map(([m, a]) => `<button type="button" data-ar="${m}" aria-pressed="${mod === m}">${a}</button>`).join('')}</div>${mod === 'foto' ? `<label class="surgu"><span>Solukluk</span><input type="range" min="${P - 8}" max="90" value="${q.perde || P}"></label><div class="islem"><button type="button" class="btn" data-ar="yeni">Fotoğrafı değiştir</button>${hepsi}</div>` : mod === 'tasarim' ? `<div class="islem"><button type="button" class="btn" data-ar="duzenle">Tasarımı değiştir</button>${hepsi}</div>` : `<p class="ipucu">${q.book ? 'Kitabının kapağıyla görünüyor.' : 'Hazır görünüşünde.'} Rengini, desenini ve bordürünü kendin de seçebilir ya da arkasına fotoğraf koyabilirsin.</p>`}</div>`;
  const kaydet = async (degisim, L = [al()]) => {
    const once = al().kp, y = L.map(x => { const n = { ...x, ...degisim }; if (!n.foto) { delete n.foto; delete n.perde; } if (!n.kp) delete n.kp; return n; });
    if (!await dene(() => koy(tur, ...y))) return;
    if (el.isConnected) { if (ayniMi(once, al().kp)) { arkaSer(al(), kp, tur); arkaKutusu(id, kp, tur); } else yenile(tur, id, true); }
    return true;
  };
  const sec = () => { arkaBag = async t => { try { const f = await fotoKoy(t); await kaydet({ foto: f, perde: al().perde || P }); } catch (e) { console.error(e); bildirim('Fotoğraf kaydedilemedi. Cihazda boş yer olduğundan emin ol.'); } }; $('#arkaFoto').click(); };
  el.querySelectorAll('[data-ar]').forEach(b => b.onclick = async () => {
    const a = b.dataset.ar, e = elde.get(id) || {}; if (a === mod) return;
    if (a === 'kapak') { sakla(q); await kaydet({ foto: '', kp: null }); }
    else if (a === 'tasarim') { sakla(q); const k = q.kp || e.kp; k ? await kaydet({ foto: '', kp: k }) : sayfaTasarla(tur, id); }
    else if (a === 'duzenle') sayfaTasarla(tur, id);
    else if (a === 'foto') e.foto ? await kaydet({ foto: e.foto, perde: e.perde || P }) : sec();
    else if (a === 'yeni') sec();
    else if (a === 'hepsi' && await kaydet(mod === 'foto' ? { foto: q.foto, perde: al().perde } : { foto: '', kp: q.kp }, kardes)) bildirim(`Bu kitabın bütün ${cogul} kondu`, () => koy(tur, ...kardes));
  });
  const s = $('input[type=range]', el);
  if (s) { s.oninput = () => $('.sZemin', ic).style.setProperty('--p', s.value / 100); s.onchange = () => dene(() => koy(tur, { ...al(), perde: +s.value })); }
}
// Tek bir alıntının ya da kelimenin tasarımı: kapak tasarlayıcının aynısı, kitaba dokunmaz
function sayfaTasarla(tur, id) {
  const eski = veri[tur].find(x => x.id === id); if (!eski) return;
  const kp = tur === 'alinti' ? alintiKapagi(eski) : kelimeKapagi(eski), kendi = kp.y === 'sayfa';
  sayfaAc({ baslik: 'Tasarım', sol: 'Vazgeç', sag: '<button class="duz kalin" type="button" id="tKaydet">Kaydet</button>', tam: true, sinif: 'tasarim', govde: tasarimGovde() });
  const t = tasarimKur($('.tas', ic), { ...kp, y: 'sayfa', yr: kendi ? kp.yr : null, b: kendi ? kp.b : kp.b || 2 }, `<div class="etiket ${tur}">${tur === 'alinti' ? `<b>${esc(eski.text)}</b>` : `${eski.ottoman ? `<span class="${osmSinif(eski)}" dir="rtl" lang="ar">${esc(osm(eski))}</span>` : ''}<b>${esc(eski.word)}</b>`}</div>`);
  kirli = t.degisti;
  const v = $('[data-kapat]', ic); v.removeAttribute('data-kapat');
  v.onclick = () => { if (!t.degisti() || confirm('Değişiklikler kaydedilmedi. Yine de kapatılsın mı?')) yenile(tur, id, true); };
  $('#tKaydet').onclick = async () => {
    const y = { ...(veri[tur].find(x => x.id === id) || eski), kp: { ...t.al(), r: [...t.al().r] } }; delete y.foto; delete y.perde;
    if (await dene(() => koy(tur, y))) { yenile(tur, id); bildirim('Tasarım kaydedildi', async () => { await koy(tur, eski); if (dlg.open && dlg.dataset.kayit === id) yenile(tur, id); }); }
  };
}
// ---------- Görsel olarak paylaşma ----------
let gorselUrl = '';
async function gorselPaylas(b, tur, id, kp, ad, icerik) {
  if (b.getAttribute('aria-busy')) return; b.setAttribute('aria-busy', 'true');
  let f;
  try {
    const q = veri[tur].find(x => x.id === id), foto = q?.foto ? await fotoAdres(q.foto).catch(() => null) : null;
    f = new File([await gorselYap({ tur, kp, foto, perde: (q?.perde || PERDE[tur]) / 100, ...icerik })], `iktibas-${kucuk(ad).replace(/ı/g, 'i').normalize('NFD').replace(/[^a-z0-9]+/g, x => /\s/.test(x) ? '-' : '').replace(/^-+|-+$/g, '').slice(0, 40) || tur}.jpg`, { type: 'image/jpeg' });
  } catch (e) { console.error(e); return bildirim('Görsel hazırlanamadı. Yeniden dene.'); } finally { b.removeAttribute('aria-busy'); }
  if (!b.isConnected) return;
  const olur = navigator.canShare?.({ files: [f] });
  if (olur) try { return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; }
  // Cihaz doğrudan paylaşamıyorsa görsel burada gösterilir
  const el = $('#kutu'); if (!el) return; aramaNo++; if (gorselUrl) URL.revokeObjectURL(gorselUrl); gorselUrl = URL.createObjectURL(f);
  el.innerHTML = `<div class="madde gorselK"><img src="${gorselUrl}" alt="Hazırlanan görsel"><div class="islem">${olur ? '<button type="button" class="btn ana">Paylaş</button>' : ''}<a class="btn${olur ? '' : ' ana'}" href="${gorselUrl}" download="${f.name}">Görseli kaydet</a></div></div>`;
  if (olur) $('button', el).onclick = () => navigator.share({ files: [f] }).catch(() => {});
}
$('#arkaFoto').onchange = async e => {
  const d = e.target.files[0], bag = arkaBag; e.target.value = ''; arkaBag = null; if (!d || !bag) return;
  let t; try { t = tuval(await resimAc(d), 0, 1500); } catch { return bildirim('Bu fotoğraf açılamadı. Başka bir fotoğraf dene.'); }
  bag(t);
};
async function kopyala(t, m) { try { await navigator.clipboard.writeText(t); bildirim(m); } catch { bildirim('Kopyalanamadı. Metni seçip kopyalamayı dene.'); } }

// ---------- Kelime ----------
const anlamlar = w => [['Kubbealtı Lugatı', w.kubbealti], ['TDK Güncel Türkçe Sözlük', w.tdk], ['Genel anlam', w.general]].filter(x => x[1]?.length).map(([b, l]) => `<h4>${b}</h4><ol>${l.map(a => `<li>${esc(String(a).replace(/^\s*\d+[.)]\s*/, ''))}</li>`).join('')}</ol>`).join('');
const maddeBasi = w => `<div class="bas"><h3>${esc(w.word)}</h3>${w.ottoman ? `<span class="ar" dir="rtl" lang="ar">${esc(w.ottoman)}</span>` : ''}${w.origin ? `<small>${esc(w.origin)}</small>` : ''}</div>`;
const kubbeDugme = w => `<a class="btn" href="${kubbeAdres(w)}" target="_blank" rel="noopener">Kubbealtı'nda aç</a>`;
const yeniKelime = (w, asked, ctx, status) => ({ id: uid(), word: w.word, asked, ottoman: w.ottoman || '', origin: w.origin || '', kubbealti: w.kubbealti || [], tdk: w.tdk || [], general: [], context: '', note: '', quoteId: '', book: '', page: '', ctx: '', ...ctx, status, created: Date.now() });

let aramaNo = 0;
const eksikNotu = s => s.ulasilamayan?.length ? `<p class="ipucu">${s.ulasilamayan.join(' ve ')} sözlüğüne şu an ulaşılamadı.</p>` : '';
async function kelimeKutusu(el, ham, ctx, eklendi = () => {}, oto = false) {
  const no = ++aramaNo, w = temizKelime(ham);
  if (w.length < 2) { el.innerHTML = ''; return; }
  const ciz = h => { el.innerHTML = `<div class="madde">${h}</div>`; };
  // Zaten kayıtlı kelimenin kitabı boşsa, şimdi seçilen kitap ona yazılır
  const kitabiYaz = async o => { if (ctx.book && !o.book) await dene(() => koy('kelime', { ...o, book: ctx.book, page: ctx.page })); };
  const ekle = async (k, durum) => {
    const eski = veri.kelime.find(x => norm(x.word) === norm(k.word));
    if (!eski && !await dene(() => koy('kelime', yeniKelime(k, w, ctx, durum)))) return null;
    if (eski && oto) await kitabiYaz(eski);
    const o = eski || veri.kelime.at(-1);
    eklendi(); bildirim(eski ? `“${k.word}” zaten sözlüğünde` : `“${k.word}” sözlüğüne eklendi`, eski ? null : async () => { await sil('kelime', o.id); el.innerHTML = ''; if (dlg.open && $(`[data-kid="${o.id}"]`, ic)) kapat(true); });
    return o;
  };
  const kayit = kelimeKaydi(w);
  if (oto && kayit) { await kitabiYaz(kayit); if (no !== aramaNo || !el.isConnected) return; kelimeAc(kayit.id); return bildirim(`“${kayit.word}” zaten sözlüğünde`); }
  if (kayit && (kayit.tdk?.length || kayit.kubbealti?.length || kayit.general?.length)) return ciz(maddeBasi(kayit) + anlamlar(kayit) + `<div class="islem">${kubbeDugme(kayit.word)}</div><p class="ipucu">Sözlüğünde kayıtlı.</p>`);
  ciz(`<p class="don">“${esc(w)}” TDK ve Kubbealtı'nda aranıyor</p>`);
  let s, hata = false;
  try { s = await anlamBul(w); } catch { hata = true; }
  if (no !== aramaNo || !el.isConnected) return;
  if (s) {
    const varMi = veri.kelime.some(x => norm(x.word) === norm(s.word));
    if (oto) { const o = await ekle(s, 'ok'); if (o && el.isConnected) { kelimeAc(o.id); if (s.ulasilamayan?.length) bildirim(`Eklendi. ${s.ulasilamayan.join(' ve ')} sözlüğüne şu an ulaşılamadı.`); } return; }
    ciz(maddeBasi(s) + anlamlar(s) + eksikNotu(s) + `<div class="islem"><button class="btn${varMi ? '' : ' ana'}" data-ekle${varMi ? ' disabled' : ''}>${varMi ? 'Sözlüğünde' : 'Sözlüğüme ekle'}</button>${kubbeDugme(s.word)}</div>`);
    $('[data-ekle]', el).onclick = async e => { if (await ekle(s, 'ok') && el.isConnected) { e.target.disabled = true; e.target.textContent = 'Eklendi'; } };
  } else {
    ciz(`<div class="bas"><h3>${esc(w)}</h3></div><p>${hata ? 'Sözlüklere ulaşılamadı. Eklersen anlamı internete bağlanınca aranır.' : 'TDK\'de de Kubbealtı\'nda da bulunamadı. Yazımını kontrol et ya da kelimeyi yalın haliyle yaz.'}</p>
<div class="islem"><button class="btn ana" data-ekle>${hata ? 'Sözlüğüme ekle' : 'Anlamını kendim yazayım'}</button>${''}</div>`);
    $('[data-ekle]', el).onclick = async () => { const k = await ekle({ word: w }, hata ? 'new' : 'manual'); if (k && !hata) kelimeFormu(k); };
  }
}
// ---------- Kitap alanı: elle yazılır ya da son üç kitaptan seçilir ----------
let seciciKapat = () => false, yarimKelime = null;
const kitapAlani = (id, deger, ek = '') => `<div class="kitapS"><label class="kutu"><span>Kitap</span><input class="alan" id="${id}" value="${esc(deger)}" autocomplete="off" ${ek}></label><button type="button" class="kitapAc" aria-label="Son kitaplardan seç" aria-expanded="false" aria-controls="${id}L">${ikon('asagi')}</button><div class="kitapL cam" id="${id}L" role="group" aria-label="Son kitaplar" hidden></div></div>`;
// Ekleme sayfası kitap seçilmemişken yarı saydam camdır, arkadaki kartlar görünür; kitap seçilince onun kapağını giyer
function zeminGiy(ad) {
  const k = ad && kitaplar().some(x => x.ad === ad) ? kapak(ad) : null; // yazılmakta olan ada kapak üretilmez
  const im = k ? stil(k) + k.t : 'saydam', ilk = !$('.bugu', ic), eski = [...ic.querySelectorAll('.kZemin')];
  if (!ilk && dlg.dataset.im === im) return;
  if (ilk) ic.insertAdjacentHTML('afterbegin', '<div class="bugu" aria-hidden="true"></div>');
  dlg.dataset.im = im; dlg.classList.add('ekleS'); dlg.classList.toggle('renk', !!k); dlg.classList.toggle('saydam', !k); dlg.style.cssText = k ? stil(k) : '';
  if (k) { (eski.at(-1) || $('.bugu', ic)).insertAdjacentHTML('afterend', `<div class="kZemin${ilk ? '' : ' belirir'}" aria-hidden="true" ${eb(k)}></div>`); ebruSer(ic); }
  else eski.forEach(x => x.classList.add('gider'));
  setTimeout(() => eski.forEach(x => x.remove()), 560);
}
function kitapSecici(id, secildi = () => {}) {
  { const i = $('#' + id); zeminGiy(i.value.trim()); i.addEventListener('input', () => zeminGiy(i.value.trim())); }
  const inp = $('#' + id), kok = inp.closest('.kitapS'), ac = $('.kitapAc', kok), L = $('.kitapL', kok), son3 = kitaplar().filter(k => k.ad).slice(0, 3);
  if (!son3.length) { ac.hidden = true; return null; }
  const kapa = () => { if (L.hidden || !L.isConnected) return false; L.hidden = true; ac.setAttribute('aria-expanded', 'false'); return true; };
  const goster = suz => {
    const n = kucuk(inp.value.trim()), S = suz && n ? son3.filter(k => kucuk(k.ad).includes(n)) : son3; if (!S.length) return kapa();
    L.innerHTML = `<div class="rafS">${S.map(k => { const kp = kapak(k.ad); return `<button type="button" data-n="${son3.indexOf(k)}" aria-pressed="${k.ad === inp.value.trim()}"><span class="minik ${kapakSinif(kp)}" aria-hidden="true" ${eb(kp)}></span><span><b>${esc(k.ad)}</b>${k.yazar ? `<small>${esc(k.yazar)}</small>` : ''}</span></button>`; }).join('')}</div>` + (suz && n ? '' : `<button type="button" class="kitapsiz" data-n="-1" aria-pressed="${!n}">Kitapsız</button>`);
    ebruSer(L); L.hidden = false; ac.setAttribute('aria-expanded', 'true');
    setTimeout(() => !L.hidden && L.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), suz ? 0 : 280); // klavye açılırken liste ekranda kalsın
  };
  seciciKapat = kapa;
  ac.onclick = () => { if (!kapa()) goster(); };
  inp.onclick = () => { if (L.hidden) goster(); };
  inp.addEventListener('input', () => goster(true));
  kok.onkeydown = e => {
    if (e.key === 'Escape' && kapa()) { e.preventDefault(); e.stopPropagation(); ac.focus(); }
    else if (['ArrowDown', 'ArrowUp'].includes(e.key) || (e.target !== inp && ['ArrowRight', 'ArrowLeft'].includes(e.key))) {
      e.preventDefault(); if (L.hidden) goster();
      const B = [...L.querySelectorAll('button')], i = B.indexOf(document.activeElement); B[['ArrowDown', 'ArrowRight'].includes(e.key) ? Math.min(i + 1, B.length - 1) : Math.max(i - 1, 0)]?.focus();
    }
  };
  L.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const k = son3[b.dataset.n], once = inp.value.trim(); inp.value = k?.ad || ''; inp.blur(); kapa(); zeminGiy(inp.value);
    if (inp.value !== once) secildi(k); $('#form', ic)?.oninput?.();
  };
  $('.sGov', ic).addEventListener('pointerdown', e => { if (!kok.contains(e.target)) kapa(); });
  kok.addEventListener('focusout', e => { if (e.relatedTarget && !kok.contains(e.relatedTarget)) kapa(); });
  return goster;
}
// Kitabın içinden eklerken üstte alıntı ile kelime arasında geçilir
const turSecimi = tur => kitap ? `<div class="secim iki turS" role="group" aria-label="Ne ekleyeceksin">${[['alinti', 'Alıntı'], ['kelime', 'Kelime']].map(([t, a]) => `<button type="button" data-tur="${t}" aria-pressed="${t === tur}">${a}</button>`).join('')}</div>` : '';
const turKur = tur => ic.querySelectorAll('[data-tur]').forEach(b => b.onclick = () => {
  if (b.dataset.tur === tur) return;
  if (tur === 'kelime') { yarimKelime = { w: $('#kw').value, book: $('#kb').value, page: $('#ks').value }; kitabaAlinti(); } else kelimeEkle();
});
const kitabaAlinti = () => alintiFormu(null, { ...ls.al('iktibas-taslak'), book: kitap, author: kitaplar().find(k => k.ad === kitap)?.yazar || '' });
function kelimeEkle(ilk) {
  const t = yarimKelime || { w: '', book: kitap || '', page: '' }; yarimKelime = null;
  if (typeof ilk === 'string') { t.w = ilk; sz.wq = ''; }
  sayfaAc({
    baslik: 'Kelime ekle', tam: true, govde: `${turSecimi('kelime')}<form id="kf"><input class="ara" id="kw" autocapitalize="off" autocomplete="off" enterkeyhint="next" placeholder="Kelime" aria-label="Kelime" value="${esc(t.w)}"><div class="alanlar">${kitapAlani('kb', t.book, 'placeholder="İsteğe bağlı" enterkeyhint="next"')}${alan('ks', 'Sayfa', t.page, 'inputmode="numeric" placeholder="İsteğe bağlı" enterkeyhint="done"')}</div><button class="btn ana">Kelime ekle</button></form><div id="kutu" aria-live="polite"></div>`
  });
  turKur('kelime'); const goster = kitapSecici('kb');
  // Klavyede ileri: kelimeden kitaba, kitaptan sayfaya, sayfadan eklemeye
  $('#kw').onkeydown = e => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); if ($('#kb').value) $('#ks').focus(); else if (goster) { $('#kw').blur(); goster(); } else $('#kb').focus(); };
  $('#kb').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('#ks').focus(); } };
  // Kitap ve sayfa, kelime kaydedildiği andaki hâliyle alınır
  const kb = $('#kb'), ks = $('#ks'), ctx = { get book() { return kb.value.trim(); }, get page() { return ks.value.trim(); } };
  $('#kf').onsubmit = e => { e.preventDefault(); seciciKapat(); if (temizKelime($('#kw').value).length < 2) return $('#kw').focus(); document.activeElement?.blur(); kelimeKutusu($('#kutu'), $('#kw').value, ctx, () => {}, true); };
  if (!t.w) $('#kw').focus();
}
function kelimeAc(id) {
  const w = veri.kelime.find(x => x.id === id); if (!w) return;
  const kaynak = [w.book, w.page && 's. ' + w.page].filter(Boolean).join(', '), bagli = veri.alinti.some(q => q.id === w.quoteId), kp = kelimeKapagi(w), taze = () => veri.kelime.find(x => x.id === w.id) || w, dg = (a, i, ad) => `<button type="button" class="yuv cam" data-a="${a}" aria-label="${ad}">${ikon(i)}</button>`;
  const S = [['Kubbealtı Lugatı', 'Kubbealtı', w.kubbealti], ['TDK Güncel Türkçe Sözlük', 'TDK', w.tdk], ['Anlamı', 'Anlamı', w.general]].filter(x => x[2]?.length);
  sayfaAc({
    baslik: '', sinif: 'derin renk cerceveli kelimeS' + (w.ctx || kaynak ? ' altli' : ''), renk: yuzey(kp), zemin: `<div class="sZemin c-${kp.t}" ${eb(kp)}><i class="cerceve"></i></div>`,
    sag: dg('paylas', 'paylas', 'Görsel olarak paylaş') + dg('arka', 'palet', 'Görünüm') + dg('duzenle', 'kalem', 'Düzenle'),
    govde: `<div class="orta" data-kid="${esc(w.id)}"><div class="kBas">${w.ottoman ? `<span class="altin ${osmSinif(w)}" dir="rtl" lang="ar">${esc(w.ottoman)}</span>` : ''}<h3>${esc(w.word)}</h3>${w.origin ? `<p>${esc(w.origin)}</p>` : ''}</div>
${S.length > 1 ? `<div class="secim" style="grid-template-columns:repeat(${S.length},1fr)" role="group" aria-label="Sözlük">${S.map((s, i) => `<button type="button" data-s="${i}" aria-pressed="${!i}" aria-label="${s[0]}">${s[1]}</button>`).join('')}</div>` : ''}
${S.map((s, i) => `<div class="anl" data-l="${i}"${i ? ' hidden' : ''}>${S.length > 1 ? '' : `<h4>${s[0]}</h4>`}<ol${s[2].length < 2 ? ' class="tek"' : ''}>${s[2].map(a => `<li>${esc(String(a).replace(/^\s*\d+[.)]\s*/, ''))}</li>`).join('')}</ol></div>`).join('') || `<p class="yok">${esc(ilkAnlam(w))}.</p>`}
${w.context ? `<h4>Bu cümlede</h4><p>${esc(w.context)}</p>` : ''}${w.note ? `<h4>Notum</h4><p class="not">${esc(w.note)}</p>` : ''}
<div class="islem">${w.tdk?.length && w.kubbealti?.length ? '' : '<button class="btn" data-a="tamamla">Eksik sözlükte ara</button>'}<a class="btn" href="${kubbeAdres(w.word)}" target="_blank" rel="noopener">Kubbealtı'nda aç</a><a class="btn" href="${tdkAdres(w.word)}" target="_blank" rel="noopener">TDK'de aç</a><button type="button" class="btn" data-a="kopya">Metni kopyala</button><button type="button" class="btn" data-a="sil">Kelimeyi sil</button></div></div>`,
    alt: '<div id="kutu" aria-live="polite"></div>' + (w.ctx || kaynak ? `<${bagli ? 'button type="button" data-a="alinti"' : 'div'} class="gectigi">${w.book ? `<span class="minik ${kapakSinif(kapak(w.book))}" aria-hidden="true" ${eb(kapak(w.book))}>${etiket({ ad: w.book }, 'span')}</span>` : ''}<span>${w.ctx ? `<q>${esc(w.ctx)}</q>` : ''}${kaynak ? `<small>${esc(kaynak)}</small>` : ''}</span></${bagli ? 'button' : 'div'}>` : '')
  });
  arkaSer(w, kp, 'kelime'); dlg.dataset.kayit = w.id;
  $('.sGov', ic).addEventListener('click', e => { if (!e.target.closest('button,a')) $('#kutu').innerHTML = ''; });
  ic.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { ic.querySelectorAll('[data-s]').forEach(x => x.setAttribute('aria-pressed', x === b)); ic.querySelectorAll('[data-l]').forEach(x => { x.hidden = x.dataset.l !== b.dataset.s; }); doluBak(dlg.classList.contains('cerceveli')); });
  ic.querySelectorAll('[data-a]').forEach(b => b.onclick = async () => {
    const a = b.dataset.a;
    if (a === 'duzenle') kelimeFormu(taze());
    else if (a === 'arka') $('#kutu .arka') ? $('#kutu').innerHTML = '' : arkaKutusu(w.id, kp, 'kelime');
    else if (a === 'paylas' || a === 'kopya') {
      const s = S[+($('[data-s][aria-pressed=true]', ic)?.dataset.s || 0)], n = s?.[2] || []; // ekranda hangi sözlük açıksa onun anlamı gider
      const temiz = n.map(x => String(x).replace(/^\s*\d+[.)]\s*/, ''));
      if (a === 'paylas') return gorselPaylas(b, 'kelime', w.id, kp, w.word, { kelime: { osm: osm(w), kelime: w.word, koken: w.origin, baslik: s ? s[0] : '', anlam: temiz, cumle: w.ctx && `“${w.ctx}”`, kaynak } });
      const yazi = [w.word + (w.ottoman ? ` (${w.ottoman})` : ''), w.origin, '', ...temiz.map((x, i) => (n.length > 1 ? i + 1 + '. ' : '') + x), ...(s && s[0] !== 'Anlamı' ? [s[0]] : []), ...(w.ctx ? ['', `“${w.ctx}”`, ...(kaynak ? ['— ' + kaynak] : [])] : [])].filter((x, i) => x || i > 1).join('\n');
      kopyala(yazi, 'Kelime kopyalandı');
    }
    else if (a === 'alinti') alintiAc(w.quoteId);
    else if (a === 'tamamla') {
      b.disabled = true; b.textContent = 'Aranıyor';
      const s = await anlamBul(w.word).catch(() => null), y = s && doldur(taze(), s);
      if (y && await dene(() => koy('kelime', y)) && b.isConnected) { kelimeAc(w.id); bildirim('Anlam eklendi'); }
      else if (b.isConnected) { b.disabled = false; b.textContent = 'Eksik sözlükte ara'; bildirim(s ? 'Diğer sözlükte bulunamadı' : 'Sözlüklere ulaşılamadı'); }
    }
    else { const son = taze(); if (await dene(() => sil('kelime', w.id))) { kapat(true); bildirim('Kelime silindi', () => koy('kelime', son)); } }
  });
}
const alan = (id, ad, deger, ek = '', g = '') => `<label class="kutu ${g}"><span>${ad}</span><input class="alan" id="${id}" value="${esc(deger)}" autocomplete="off" ${ek}></label>`;
const metinAlani = (id, ad, deger, ek = '') => `<label class="kutu"><span>${ad}</span><textarea class="alan" id="${id}" ${ek}>${esc(deger)}</textarea></label>`;
const KAYDET = '<button class="duz kalin" type="submit" form="form">Kaydet</button>';
const degisti = () => { const f = $('#form'), h = f && [...f.elements].map(x => x.value).join('\0'); return () => !!$('#form') && [...$('#form').elements].map(x => x.value).join('\0') !== h; };
function kelimeFormu(w) {
  sayfaAc({
    baslik: 'Kelimeyi düzenle', sol: 'Vazgeç', sag: KAYDET, tam: true, govde: `<form id="form" class="alanlar">${alan('w1', 'Kelime', w.word, 'required', 'o')}${alan('w2', 'Osmanlıca', w.ottoman, 'dir="rtl"', 'o')}${alan('w3', 'Köken', w.origin)}${metinAlani('w7', 'Kubbealtı anlamı, her satıra bir tane', (w.kubbealti || []).join('\n'))}${metinAlani('w6', 'TDK anlamı, her satıra bir tane', (w.tdk?.length ? w.tdk : w.general || []).join('\n'))}${metinAlani('w8', 'Not', w.note)}${alan('w4', 'Kitap', w.book, '', 'y')}${alan('w5', 'Sayfa', w.page, 'inputmode="numeric"', 'u')}</form>`
  });
  kirli = degisti();
  const v = i => $('#w' + i).value.trim(), satir = i => v(i).split('\n').map(x => x.trim()).filter(Boolean);
  $('#form').onsubmit = async e => {
    e.preventDefault(); if (!v(1)) return;
    // Elle yazılan anlam TDK başlığı altında görünmesin: metin değiştiyse genel anlama geçer
    const m = satir(6), ayni = m.join('\n') === (w.tdk || []).join('\n');
    if (await dene(() => koy('kelime', { ...w, word: v(1), ottoman: v(2), origin: v(3), book: v(4), page: v(5), tdk: ayni ? w.tdk : [], general: ayni ? w.general : m, kubbealti: satir(7), note: v(8), status: 'ok', updated: Date.now() }))) { kapat(true); bildirim('Kelime kaydedildi'); }
  };
}
// Yalnızca boş alanları doldurur; elle yazılanlara dokunmaz. Yeni bir şey yoksa null.
function doldur(w, s) {
  const y = { ...w }; let n = 0;
  for (const a of ['tdk', 'kubbealti']) if (!w[a]?.length && s[a].length) { y[a] = s[a]; n++; }
  if (!n) return null;
  y.ottoman ||= s.ottoman; y.origin ||= s.origin; y.status = 'ok'; return y;
}
// Çevrimdışı eklenen kelimelerin anlamını bağlantı gelince tamamlar
let tamamlaniyor = false;
async function eksikleriTamamla() {
  if (tamamlaniyor || !navigator.onLine) return; tamamlaniyor = true;
  try {
    for (const w of veri.kelime.filter(x => x.status === 'new')) {
      const s = await anlamBul(w.asked || w.word), g = veri.kelime.find(x => x.id === w.id);
      if (g?.status === 'new') await koy('kelime', s ? { ...doldur(g, s) || g, word: s.word, status: 'ok' } : { ...g, status: 'none' });
    }
    if (!dlg.open && sekme === 'sozluk' && document.activeElement?.id !== 'kara') ciz();
  } catch {} finally { tamamlaniyor = false; }
}
addEventListener('online', eksikleriTamamla);

// ---------- Alıntı ekleme / düzenleme ----------
function alintiFormu(q, on) {
  const yeni = !q, son = ls.al('iktibas-son'), t = on || q || { ...son, ...ls.al('iktibas-taslak') };
  const kt = kitaplar(), son6 = [...new Set([...veri.alinti].sort(sirala.yeni).flatMap(x => x.tags || []))].slice(0, 12);
  sayfaAc({
    baslik: yeni ? 'Yeni alıntı' : 'Alıntıyı düzenle', sol: 'Vazgeç', sag: KAYDET, tam: true,
    govde: `${yeni ? turSecimi('alinti') : ''}<form id="form"><textarea class="alan metin" id="f1" aria-label="Alıntı" placeholder="Cümleyi buraya yaz">${esc(t.text)}</textarea>
<div class="ikili"><button class="btn ana" type="button" data-foto="kamera">${ikon('kamera')}Sayfayı çek</button><button class="btn" type="button" data-foto="galeri">${ikon('galeri')}Galeri</button></div>
<div class="alanlar">${kitapAlani('f2', t.book)}${alan('f3', 'Yazar', t.author, '', 'y')}${alan('f4', 'Sayfa', t.page, 'inputmode="numeric"', 'u')}${alan('f5', 'Etiketler', Array.isArray(t.tags) ? t.tags.join(', ') : t.tags, 'autocapitalize="off" placeholder="aşk, zaman"')}${metinAlani('f6', 'Not', t.note, 'rows="1" style="min-height:28px"')}</div>
<div class="cipler" id="oner" style="margin-inline:0;padding:0">${son6.map(x => `<button type="button" class="cip" data-et="${esc(x)}">${esc(x)}</button>`).join('')}</div></form>`
  });
  const v = i => $('#f' + i).value.trim();
  const oku = () => ({ text: v(1), book: v(2), author: v(3), page: v(4), tags: v(5), note: v(6) });
  if (yeni) $('#form').oninput = () => { const o = oku(); ls.koy('iktibas-taslak', o.text ? o : {}); }; // yarım kalan yeni alıntı kaybolmaz
  else kirli = on ? () => true : degisti();
  if (yeni) turKur('alinti');
  kitapSecici('f2', k => { $('#f3').value = k?.yazar || ''; });
  $('#f2').onchange = () => { const k = kt.find(x => x.ad === v(2)); if (k?.yazar) $('#f3').value = k.yazar; };
  $('#oner').onclick = e => { const b = e.target.closest('[data-et]'); if (b) { $('#f5').value = [...new Set([...etiketler(v(5)), b.dataset.et])].join(', '); $('#form').oninput?.(); } };
  ic.querySelectorAll('[data-foto]').forEach(b => b.onclick = () => fotoSec(b.dataset.foto, { q, form: oku() }));
  $('#form').onsubmit = async e => {
    e.preventDefault();
    const o = oku(); if (!o.text) { bildirim('Önce bir cümle ekle'); return $('#f1').focus(); }
    const k = { ...(q || {}), id: q?.id || uid(), ...o, tags: etiketler(o.tags), fav: !!q?.fav, created: q?.created || Date.now(), updated: Date.now() };
    if (await dene(() => koy('alinti', k))) {
      if (yeni) { ls.koy('iktibas-son', { book: k.book, author: k.author }); ls.koy('iktibas-taslak', {}); sz.q = sz.cip = ''; ciz(); }
      kapat(true); bildirim(yeni ? 'Alıntı kaydedildi' : 'Değişiklikler kaydedildi');
    }
  };
}

// ---------- Fotoğraftan okuma ----------
let fotoBag = null;
function fotoSec(nereden, bag) { fotoBag = bag; $('#' + nereden).click(); }
for (const id of ['kamera', 'galeri']) $('#' + id).onchange = async e => {
  const d = e.target.files[0]; e.target.value = ''; if (!d) return;
  try { fotoOku(await resimAc(d), 0, fotoBag || {}); } catch { bildirim('Bu fotoğraf açılamadı. Başka bir fotoğraf dene.'); }
};
async function fotoOku(img, aci, bag) {
  let iptal = false;
  const forma = (ek, sayfa) => {
    iptal = true; const f = bag.form || { ...ls.al('iktibas-son'), ...ls.al('iktibas-taslak') };
    const o = { ...f, text: [f.text, ek].filter(Boolean).join(' '), page: f.page || sayfa || '' };
    if (!bag.q) ls.koy('iktibas-taslak', o.text ? o : {});
    alintiFormu(bag.q, o);
  };
  const c = tuval(img, aci), kucukResim = tuval(c, 0, 900).toDataURL('image/jpeg', .8);
  sayfaAc({ baslik: 'Sayfa okunuyor', sol: 'Kapat', tam: true, govde: `<div class="okuma"><img class="foto" alt="Çektiğin sayfa" src="${kucukResim}"><progress max="1" aria-label="Okuma ilerlemesi"></progress><p id="durum" aria-live="polite">Okuyucu hazırlanıyor</p><p class="dip">Fotoğraf cihazında okunuyor, hiçbir yere gönderilmiyor. İlk seferde okuyucu iner (yaklaşık 6 MB).</p></div>` });
  kapaninca = () => { iptal = true; };
  if (bag.q) kirli = () => true;
  const pr = $('progress', ic), durum = $('#durum');
  let r;
  try { r = await sayfayiOku(c, p => { if (!iptal && pr.isConnected) { pr.value = p; if (durum.textContent !== 'Yazılar okunuyor') durum.textContent = 'Yazılar okunuyor'; } }); }
  catch (e) { console.error(e); r = { hata: 1, cumleler: [] }; }
  if (iptal || !pr.isConnected) return;
  const L = r.cumleler, sec = new Set(L.flatMap((x, i) => x.isaretli ? [i] : [])), isaretli = sec.size > 0;
  const dondur = `<button class="duz" type="button" id="don" aria-label="Fotoğrafı döndür ve yeniden oku">${ikon('dondur')}</button>`;
  if (!L.length) {
    sayfaAc({ baslik: 'Sayfa okunamadı', sag: dondur, tam: true, govde: `<div class="okuma"><img class="foto" alt="Çektiğin sayfa" src="${kucukResim}"><p>${r.hata ? 'Okuyucu açılamadı. İlk kullanımda internet bağlantısı gerekir.' : 'Yazı bulunamadı. Sayfa yan duruyorsa döndür ya da ışıklı bir yerde, daha yakından çek.'}</p><button class="btn ana" type="button" id="yine">${r.hata ? 'Yeniden dene' : 'Yeniden çek'}</button><button class="btn" type="button" id="elle">Elle yaz</button></div>` });
    $('#yine').onclick = () => r.hata ? fotoOku(img, aci, bag) : fotoSec('kamera', bag);
    $('#elle').onclick = () => forma('', '');
  } else {
    const supheli = L.some(x => x.kelimeler.some(k => !k.emin));
    sayfaAc({
      baslik: 'Cümleleri seç', sag: dondur, tam: true,
      govde: `<p class="ipucu">${isaretli ? 'Fosforlu kalemle çizdiğin yerler seçili geldi. ' : ''}Almak istediğin cümlelere dokun.${supheli ? ' Altı noktalı kelimeler yanlış okunmuş olabilir; sonraki adımda düzeltebilirsin.' : ''}</p>
<div class="cumleler">${L.map((x, i) => `<button type="button" class="cumle" data-i="${i}" aria-pressed="${sec.has(i)}">${x.kelimeler.map(k => k.emin ? esc(k.t) : `<i>${esc(k.t)}</i>`).join(' ')}</button>`).join(' ')}</div>`,
      alt: `<button class="btn ana" type="button" id="al"></button>`
    });
    const yaz = () => { $('#al').disabled = !sec.size; $('#al').textContent = sec.size ? `${sec.size} cümleyi al` : 'Cümle seç'; };
    yaz();
    $('.cumleler', ic).onclick = e => { const b = e.target.closest('.cumle'); if (!b) return; const i = +b.dataset.i; sec.has(i) ? sec.delete(i) : sec.add(i); b.setAttribute('aria-pressed', sec.has(i)); yaz(); };
    $('#al').onclick = () => forma([...sec].sort((a, b) => a - b).map(i => L[i].kelimeler.map(k => k.t).join(' ')).join(' '), r.sayfa);
  }
  if (bag.q) kirli = () => true;
  $('#don').onclick = () => fotoOku(img, (aci + 90) % 360, bag);
}

// ---------- Kapak tasarımı ----------
function kapakTasarla() {
  const ad = kitap, x = kitaplar().find(k => k.ad === ad); if (!ad || !x) return;
  sayfaAc({ baslik: 'Kapak', sol: 'Vazgeç', sag: '<button class="duz kalin" type="button" id="tKaydet">Kaydet</button>', tam: true, sinif: 'tasarim', govde: tasarimGovde() });
  const t = tasarimKur($('.tas', ic), kapak(ad), etiket(x, 'div'));
  kirli = t.degisti;
  $('#tKaydet').onclick = () => { const eski = kapak(ad), degisti = t.degisti(); if (degisti) kapakYaz(ad, t.al()); kapat(true); if (degisti) bildirim('Kapak kaydedildi', async () => kapakYaz(ad, eski)); };
}

// ---------- Kitap ekleme ----------
function kitapEkle() {
  sayfaAc({ baslik: 'Kitap ekle', sol: 'Vazgeç', sag: KAYDET, tam: true, govde: `<form id="form"><div class="alanlar">${alan('b1', 'Kitap', '', 'required enterkeyhint="next"')}${alan('b2', 'Yazar', '', 'placeholder="İsteğe bağlı" enterkeyhint="done"')}</div><p class="dip">Kapağı kendiliğinden gelir. Sonra kitabı açıp kapağına dokunarak değiştirebilirsin.</p></form>` });
  zeminGiy(''); kirli = degisti(); $('#b1').focus();
  $('#b1').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('#b2').focus(); } };
  $('#form').onsubmit = async e => {
    e.preventDefault(); const ad = $('#b1').value.trim(), yazar = $('#b2').value.trim(); if (!ad) return $('#b1').focus();
    const var_ = kitaplar().find(k => kucuk(k.ad) === kucuk(ad)); if (var_) return bildirim(`“${var_.ad}” zaten rafında`);
    if (await dene(() => rafYaz([...raf, { ad, yazar, created: Date.now() }]))) { kapat(true); bildirim('Kitap rafına eklendi', () => rafYaz(raf.filter(k => k.ad !== ad))); }
  };
}

// ---------- Kitap düzenleme ----------
function kitapFormu() {
  const eski = kitap, x = kitaplar().find(k => k.ad === eski);
  sayfaAc({ baslik: 'Kitabı düzenle', sol: 'Vazgeç', sag: KAYDET, govde: `<form id="form"><div class="alanlar">${alan('b1', 'Kitap', eski, 'required')}${alan('b2', 'Yazar', x.yazar)}</div><p class="dip">Bu kitaptaki bütün alıntı ve kelimelerde değişir.</p>${x.n || x.k ? '' : '<button type="button" class="duz sil" id="bSil">Kitabı raftan kaldır</button>'}</form>` });
  kirli = degisti();
  if ($('#bSil')) $('#bSil').onclick = async () => { const once = raf; if (await dene(() => rafYaz(raf.filter(k => k.ad !== eski)))) { kapat(true); bildirim('Kitap raftan kaldırıldı', () => rafYaz(once)); } };
  $('#form').onsubmit = async e => {
    e.preventDefault(); const ad = $('#b1').value.trim(), yz = $('#b2').value.trim(); if (!ad) return;
    const q = veri.alinti.filter(a => a.book === eski).map(a => ({ ...a, book: ad, author: yz })), w = veri.kelime.filter(a => a.book === eski).map(a => ({ ...a, book: ad }));
    if (await dene(async () => { if (q.length) await koy('alinti', ...q); if (w.length) await koy('kelime', ...w);
      const r = raf.find(k => k.ad === eski); if (r || !q.length) rafYaz([...raf.filter(k => k.ad !== eski && k.ad !== ad), { ad, yazar: yz, created: r?.created || x.son }]); // alıntısı olmayan kitabın yazarı burada durur
      kapakTasi(eski, ad); })) {
      const s = ls.al('iktibas-son'); if (s.book === eski) ls.koy('iktibas-son', { book: ad, author: yz });
      kitap = ad; kapat(true); bildirim('Kitap güncellendi');
    }
  };
}

// ---------- Yedek ----------
async function yukle(metin) {
  let s; try { s = await yedekYukle(metin); } catch { bildirim('Bu yedek okunamadı. Metnin tamamını aldığından emin ol.'); return false; }
  let yk = 0;
  try { const d = JSON.parse(metin), adlar = new Set(kitaplar().map(k => k.ad)), Y = (Array.isArray(d.books) ? d.books : []).filter(k => k && typeof k.ad === 'string' && k.ad && !raf.some(r => r.ad === k.ad)).map(k => ({ ad: k.ad, yazar: String(k.yazar || ''), created: +k.created || Date.now() })); yk = Y.filter(k => !adlar.has(k.ad)).length; if (Y.length) rafYaz([...raf, ...Y]); kapakYukle(d.covers); await fotoYukle(d.photos); } catch (e) { console.warn(e); }
  ciz(); bildirim(s[0] + s[1] ? `${s[0]} alıntı ve ${s[1]} kelime yüklendi` : yk ? `${yk} kitap yüklendi` : 'Bu yedekteki her şey zaten kayıtlı'); return true;
}
$('#yedekDosya').onchange = async e => { const d = e.target.files[0]; e.target.value = ''; if (d) yukle(await d.text()); };
async function yedekIndir() {
  const photos = await fotoYedek([...veri.alinti, ...veri.kelime].map(q => q.foto).filter(fotoKimlik)).catch(() => ({}));
  const ad = `iktibas-yedek-${new Date().toLocaleDateString('sv')}.json`, a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([yedek({ covers: kapakYedek(kitaplar().map(k => k.ad)), books: raf, photos })], { type: 'application/json' })); a.download = ad; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000); bildirim('Yedek indirildi');
}
function yedekYapistir() {
  sayfaAc({ baslik: 'Yedeği yapıştır', sol: 'Vazgeç', sag: '<button class="duz kalin" type="submit" form="form">Yükle</button>', govde: `<form id="form"><div class="kutu"><textarea class="alan" id="y1" style="min-height:160px;max-height:40dvh" aria-label="Yedek metni" placeholder="Kopyaladığın yedeği buraya yapıştır"></textarea></div></form>` });
  $('#form').onsubmit = async e => { e.preventDefault(); if (await yukle($('#y1').value)) kapat(true); };
}
function hepsiMetin() {
  let t = '';
  for (const k of kitaplar().filter(x => x.n)) t += `## ${k.ad || 'Kitap belirtilmedi'}${k.yazar ? ' — ' + k.yazar : ''}\n\n` + veri.alinti.filter(q => (q.book || '') === k.ad).sort(sirala.sayfa).map(q => `“${q.text}”${q.page ? ` (s. ${q.page})` : ''}${q.tags?.length ? '\n' + q.tags.map(x => '#' + x).join(' ') : ''}${q.note ? '\nNot: ' + q.note : ''}`).join('\n\n') + '\n\n\n';
  if (veri.kelime.length) t += '## Sözlük\n\n' + [...veri.kelime].sort((a, b) => kiyas(a.word, b.word)).map(w => `${w.word}${w.origin ? ` [${w.origin}]` : ''}\n` + [...(w.kubbealti || []), ...(w.tdk || []), ...(w.general || [])].map((m, i) => `  ${i + 1}. ${m}`).join('\n')).join('\n\n');
  t ? kopyala(t.trim(), 'Hepsi kopyalandı') : bildirim('Henüz kayıt yok');
}

// ---------- Olaylar ----------
const IS = { cek: () => fotoSec('kamera', {}), yaz: () => alintiFormu(), kelimeEkle, geri: () => history.back(), kitapDuzen: kitapFormu, yedekIndir, yedekSec: () => $('#yedekDosya').click(), yedekYapistir, metin: hepsiMetin, ayarlar, araAc: () => { sz.ac = true; ciz(); scrollTo(0, 0); $('#ara').focus(); }, araKapat: () => { sz.ac = false; sz.q = ''; ciz(); }, kapakTasarla, kitabaAlinti, kitapEkle };
dlg.addEventListener('click', e => { const b = e.target.closest('[data-is]'); if (b) IS[b.dataset.is]();
  const t = e.target.closest('[data-tema]'); if (t) { tema.koy(t.dataset.tema); ic.querySelectorAll('[data-tema]').forEach(x => x.setAttribute('aria-pressed', x === t)); }
});
ekran.addEventListener('click', e => {
  if (kitap && e.target.closest('.kbas .kapak')) return kapakTasarla();
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.alinti) alintiAc(d.alinti);
  else if (d.kelime) kelimeAc(d.kelime);
  else if (d.yeni) kelimeEkle(d.yeni);
  else if (d.harf) $(`.kel[data-h="${CSS.escape(d.harf)}"]`)?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  else if (d.fav) { const q = veri.alinti.find(x => x.id === d.fav); koy('alinti', { ...q, fav: !q.fav }).then(() => { b.setAttribute('aria-pressed', !q.fav); if (sz.cip === '*' || !$('[data-cip="*"]')) ciz(); }, () => bildirim('Kaydedilemedi')); }
  else if (d.cip !== undefined) { sz.cip = d.cip; ekran.querySelectorAll('.cip[data-cip]').forEach(x => x.setAttribute('aria-pressed', x === b)); listele(alintiListesi()); }
  else if (d.kitap !== undefined) { kitap = d.kitap; history.pushState({ kitap: 1 }, ''); gec(() => { ciz(); scrollTo(0, 0); }, kitap); }
  else if (d.is) IS[d.is]();
});
ekran.addEventListener('submit', e => { // Enter: kayıtlıysa açar, değilse ekler
  e.preventDefault(); if (sekme !== 'sozluk') return; const w = temizKelime(sz.wq), k = kelimeKaydi(w);
  if (k) kelimeAc(k.id); else if (w.length > 1) kelimeEkle(w);
});
ekran.addEventListener('input', e => {
  if (e.target.id === 'ara') { sz.q = e.target.value; listele(alintiListesi()); }
  if (e.target.id === 'kara') { sz.wq = e.target.value; const s = $('.sozluk'), once = s.classList.contains('ariyor'); s.classList.toggle('ariyor', !!sz.wq); if (!once && sz.wq) scrollTo(0, 0); if (once && !sz.wq) cerceveBoya($('.lugat .cerceve'), lugatKapak); listele(sozlukSonuc()); }
  if (e.target.id === 'sira') { sz.sira = e.target.value; listele(alintiListesi()); }
});
$('#nav').addEventListener('click', e => {
  const t = e.target.closest('[data-tab]');
  if (t) { const k = kitap !== null; sekme = t.dataset.tab; kitap = null; sz.ac = false; sz.q = ''; if (k) history.back(); ciz(); scrollTo(0, 0); }
  else if (e.target.closest('#ekle')) sekme === 'sozluk' ? kelimeEkle() : kitap ? kitabaAlinti() : sekme === 'kitaplar' && kitap === null ? kitapEkle() : alintiFormu();
});

camla($('.tabbar')); camla($('#ekle'));
if (history.state) history.replaceState(null, '');
try { await ac(); ciz(); eksikleriTamamla(); fotoTemizle([...veri.alinti, ...veri.kelime].map(q => q.foto).filter(Boolean)).catch(() => {}); dokuTemizle([...veri.alinti.map(alintiKapagi), ...veri.kelime.map(kelimeKapagi), kapak(''), LUGAT]).catch(() => {}); }
catch (e) { console.error(e); ekran.innerHTML = bos('Kayıtlar açılamadı', 'Tarayıcın gizli modda olabilir. Uygulamayı normal bir pencerede yeniden aç.'); }
if ('serviceWorker' in navigator && !new URLSearchParams(location.search).has('test')) navigator.serviceWorker.register('sw.js').catch(() => {});
