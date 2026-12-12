/* kaynak: DadaGastro@905288b7b2:public/f5/yonetim-reklam-komisyon-ayarlari.js · uyarlama: birebir */
/**
 * Reklam · komisyon-ayarlari · sayfa sürücüsü — kabuk bu dosyayı ROTA ADINDAN bulur (`yonetim.reklam-komisyon-ayarlari`).
 * Kayıt bildirimi formun `data-bildirim`inden kitin `DM_TOAST`uyla, türü `data-bildirim-tur`dan (karar 63);
 * kilitleme gerçek form gönderimidir ve kitin onay penceresini açar (A4 sürücüsü).
 */
(function () {
  'use strict';
  var s = document.createElement('script');
  s.src = '/dadadiet-view/f5/a4-liste.js';
  s.defer = true;
  document.head.appendChild(s);

  document.addEventListener('DOMContentLoaded', function () {
    var form = document.getElementById('kaForm');
    var metin = form ? form.getAttribute('data-bildirim') : '';
    if (metin && typeof window.DM_TOAST === 'function') window.DM_TOAST(metin, form.getAttribute('data-bildirim-tur') || 'basarili');
  });
})();
