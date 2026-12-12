/* Süzgeçli liste (canlı). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/public-beslenme-liste.js.
   Prototipte kartların hepsi derlemede basılır ve arama, çip, seçim, sıralama ve sayfalama yalnız görünürlüğü değiştirir. Canlıda liste
   SUNUCU sayfalıdır (yüzlerce kayıt, SEO sayfaları): çipler ve sayfalama düz bağ, arama ve sıralama gizli GET formuna (`form=`)
   gider; sayaç ve aralık metni sunucudan gelir. Bu betik yalnız iki şeyi tamamlar:
   1) seçim kutusu (`select[data-liste-secim]`, tarif dizini) değişince formu gönderir;
   2) gönderimde boş alanları göndermez (adres `?q=&siralama=` gibi boş parametre taşımasın). */
(function () {
  'use strict';
  document.querySelectorAll('[data-liste]').forEach(function (kok) {
    kok.querySelectorAll('select[data-liste-secim]').forEach(function (s) {
      s.addEventListener('change', function () {
        const f = s.form;
        if (f) (f.requestSubmit ? f.requestSubmit() : f.submit());
      });
    });
  });
  document.addEventListener('submit', function (e) {
    const f = e.target;
    if (!(f instanceof HTMLFormElement) || f.method.toLowerCase() !== 'get') return;
    [...f.elements].forEach(function (g) {
      if (g.name && !g.disabled && (g.value === '' || g.value == null) && g !== e.submitter) { g.disabled = true; g.dataset.bosKapali = ''; }
    });
  });
  /* Geri gelindiğinde (sayfa önbelleği) kapatılan alanlar yeniden açılır */
  window.addEventListener('pageshow', function () {
    document.querySelectorAll('[data-bos-kapali]').forEach(function (g) { g.disabled = false; delete g.dataset.bosKapali; });
  });
})();
