/* Yatay kaydırılan şerit ve kaplar — TEK kaynak (7e P3: bütün v2 düzenlerinde `_belge` bağlar).
   1) Fareyle sürükleme: tek satırlı çip şeridi ve [data-surukle] taşıyan yatay ray. Dokunmatik ekran ve dokunmatik yüzey şeridi kendisi kaydırır.
   2) Kenar solması (Gourmet @07437c0 canlı `scroll-affordance.js` + `prototip.css:74-91` kalıbı): kaydırılacak yer varken kaba
      `kaydir-sag` / `kaydir-sol` sınıfı konur, solma `css/v2/mobil/sayfa.css` "serit" bloğunda maskeyle çizilir (yeni renk yok, içerikle kaymaz).
      Kapsam: çip/sekme/segment şeritleri ve tablo kabı (`KAYAN`). */
(function () {
  'use strict';
  if (window.__ddYatayKaydir) return;
  window.__ddYatayKaydir = true;
  const SEC = '.cipler.tek-satir, [data-surukle]';
  const KAYAN = '.cipler.serit, .cipler.tek-satir, .sekmeler, .segment, .tablo-kap, [data-kaydir-solma]';
  let kap = null, x0 = 0, s0 = 0, kaydi = false;
  document.addEventListener('pointerdown', (e) => {
    const k = e.pointerType === 'mouse' && e.target.closest && e.target.closest(SEC);
    if (!k || k.scrollWidth <= k.clientWidth) return;
    kap = k; x0 = e.clientX; s0 = k.scrollLeft; kaydi = false;
  });
  document.addEventListener('pointermove', (e) => {
    if (!kap) return;
    const d = e.clientX - x0;
    if (Math.abs(d) > 5 && !kaydi) { kaydi = true; kap.style.scrollSnapType = 'none'; }
    if (kaydi) kap.scrollLeft = s0 - d;
  });
  document.addEventListener('pointerup', () => { if (kap) kap.style.scrollSnapType = ''; kap = null; });
  /* Sürükleme bitince çip seçilmez */
  document.addEventListener('click', (e) => {
    if (kaydi && e.target.closest && e.target.closest(SEC)) { e.preventDefault(); e.stopPropagation(); }
    kaydi = false;
  }, true);

  /* Kenar solması: yalnız gerçekten taşan kapta; sağdan-sola dilde scrollLeft eksiye gider, mutlak değer kullanılır */
  const esitle = (el) => {
    const kalan = el.scrollWidth - el.clientWidth, x = Math.abs(el.scrollLeft);
    el.classList.toggle('kaydir-sag', kalan - x > 4);
    el.classList.toggle('kaydir-sol', x > 4);
  };
  const bagli = new WeakSet();
  const ro = 'ResizeObserver' in window ? new ResizeObserver((g) => g.forEach((x) => esitle(x.target))) : null;
  const bagla = (el) => {
    if (bagli.has(el)) return;
    bagli.add(el);
    el.addEventListener('scroll', () => esitle(el), { passive: true });
    if (ro) ro.observe(el);
    esitle(el);
  };
  const tara = (kok) => {
    if (kok.matches && kok.matches(KAYAN)) bagla(kok);
    if (kok.querySelectorAll) kok.querySelectorAll(KAYAN).forEach(bagla);
  };
  const basla = () => {
    tara(document);
    /* Sonradan basılan şeritler (sekme içerikleri, istemci listeleri) */
    new MutationObserver((m) => m.forEach((k) => k.addedNodes.forEach((n) => n.nodeType === 1 && tara(n)))).observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', basla); else basla();
})();
