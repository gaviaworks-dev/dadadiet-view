/* kaynak: DadaGastro@abce20980b:public/f5/yonetim-sss.js · uyarlama: a4-liste.js'in sekme/çip gezinmesiyle birlikte; süzgeç, arama, sıra ve sayfa ortak `/dadadiet-view/f5/yonetim-sunucu-liste.js`te; burada yalnız görünüm sekmeleri ve durum çipleri (`data-ss-git`, G `data-a4-adres`) ve SIRA (kit L10, `DM_TEKRAR_KUR`: her konu grubu ve Konular tablosu); ekran sürücüsü rota adından (`yonetim.sss.index`) */
/**
 * admin-sss — 1 · Sekme ve durum çipi sunucuya gider (`data-ss-git`); tıklama PENCEREDE yakalanır (panel.js sekmeyi
 * yerinde çevirmesin). 2 · SIRA: her konu grubu (`[data-ss-sira]`, ayrı `<tbody>`) ve Konular tablosu
 * (`[data-ss-konu-sira]`) kendi içinde sürüklenir; kit L10 satırı yalnız kendi kabında taşır. Kit sunucuya yazmaz;
 * kalıcı kayıt "Sırayı kaydet" formundadır (gizli `sira[]` girdileri DOM sırasıyla gider).
 */
(function () {
  'use strict';

  window.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    var git = t ? t.closest('[data-ss-git]') : null;
    if (!git || git.disabled) return;
    e.preventDefault();
    e.stopPropagation();
    window.location.assign(git.getAttribute('data-ss-git'));
  }, true);

  document.addEventListener('DOMContentLoaded', function () {
    if (typeof window.DM_TEKRAR_KUR !== 'function') return;
    document.querySelectorAll('[data-ss-sira], [data-ss-konu-sira]').forEach(function (liste) { window.DM_TEKRAR_KUR(liste); });
  });
}());
