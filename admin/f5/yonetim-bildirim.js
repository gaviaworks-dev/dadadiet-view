/* kaynak: DadaGastro@f38af276fe:public/f5/yonetim-a3-bildirim.js · uyarlama: ad genelleşti (a3 → yonetim), meta yonetim-bildirim → DM_TOAST */
/* Panelin işlem bildirimi (`parcalar.yonetim.bildirim`): sunucunun sonucunu ya da hatasını kitin tostunda
   gösterir. Betik kitten önce koşar; `DM_TOAST` DOMContentLoaded'da hazırdır (panel standardı: tost koşulsuz
   DOMContentLoaded'a bağlanır). */
(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', function () {
    var m = document.querySelector('meta[name="yonetim-bildirim"]');
    if (!m || typeof window.DM_TOAST !== 'function') return;
    var b;
    try { b = JSON.parse(m.getAttribute('content') || '{}'); } catch (h) { return; }
    if (b.hata) window.DM_TOAST(b.hata, 'hata');
    if (b.basari) window.DM_TOAST(b.basari, b.tur || 'basarili');
  });
}());
