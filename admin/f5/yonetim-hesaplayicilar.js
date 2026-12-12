/* kaynak: DadaGastro@f38af276fe:public/f5/yonetim-taksonomi.js · uyarlama: yalnız SIRA bloğu, D `public/f5/yonetim-taksonomi-index.js` kalıbı; liste `[data-hk-sira]` (hesaplayıcı katalog sırası, hizalama H3) */
/**
 * Hesaplayıcılar listesi — SIRA: tutamaktan sürükle-bırak, kanon kitinin L10 kalıbıyla (`DM_TEKRAR_KUR`): satır
 * `.tekrar-satiri` olur, tutamak sürüklenir, ↑/↓ ve tıklama taşır. Kalıcı kayıt "Sırayı kaydet" formundadır (satırların
 * gizli `sira[]` girdileri DOM sırasıyla gider). `DOMContentLoaded` kitten sonra gelir.
 */
(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', function () {
    var govde = document.querySelector('[data-hk-sira]');
    if (govde && typeof window.DM_TEKRAR_KUR === 'function') window.DM_TEKRAR_KUR(govde);
  });
}());
