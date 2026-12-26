// Görünüm: sistem, acik ya da koyu. Sayfa çizilmeden önce çalışır ki açılışta yanlış renk parlamasın.
(() => {
  const metalar = [...document.querySelectorAll('meta[name=theme-color]')], ilk = metalar.map(m => m.content);
  const al = () => { try { const t = localStorage.getItem('iktibas-tema'); return t === 'acik' || t === 'koyu' ? t : 'sistem'; } catch { return 'sistem'; } };
  const uygula = t => {
    document.documentElement.style.colorScheme = t === 'koyu' ? 'dark' : t === 'acik' ? 'light' : '';
    metalar.forEach((m, i) => { m.content = t === 'koyu' ? '#000000' : t === 'acik' ? '#ffffff' : ilk[i]; });
  };
  window.tema = { al, koy(t) { try { localStorage.setItem('iktibas-tema', t); } catch {} uygula(t); } };
  uygula(al());
})();
