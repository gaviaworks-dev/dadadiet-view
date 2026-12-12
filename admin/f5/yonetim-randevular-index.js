/* eklendi: Y31 Yönetim › Randevular — tarih aralığı süzgeci. Kitin aralık seçicisi (`data-tarih="aralik"`) "gg.aa.yyyy - gg.aa.yyyy"
   yazar; değer değişince adresin `bas` / `bit` parametreleri (ISO) kurulur ve liste sunucudan yeniden açılır (sayfa 1). Boş değer
   iki parametreyi siler. Öbür süzgeçler `yonetim-sunucu-liste.js`te. */
(function () {
  'use strict';

  function iso(metin) {
    var p = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec((metin || '').trim());
    return p ? p[3] + '-' + p[2] + '-' + p[1] : null;
  }

  function uygula(girdi) {
    var parca = (girdi.value || '').split(/\s+-\s+|\s+to\s+/);
    var bas = iso(parca[0]);
    var bit = iso(parca[1] || parca[0]);
    var u = new URL(window.location.href);
    if ((girdi.value || '').trim() === '') { u.searchParams.delete('bas'); u.searchParams.delete('bit'); }
    else if (bas && bit) { u.searchParams.set('bas', bas); u.searchParams.set('bit', bit); }
    else return;
    u.searchParams.delete('sayfa');
    if (u.toString() !== window.location.href) window.location.assign(u.toString());
  }

  document.addEventListener('change', function (e) {
    var g = e.target instanceof HTMLInputElement && e.target.hasAttribute('data-rv-tarih') ? e.target : null;
    if (g) uygula(g);
  });
}());
