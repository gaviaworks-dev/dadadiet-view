/* kaynak: DadaGastro@abce20980b:public/f5/yonetim-taksonomi.js · uyarlama: a1-ortak.js'in sekme gezinmesiyle birlikte; yalnız sekme gezinmesi (`data-a1-adres` → `data-tx-git`; süzgeç, arama, sıra ve sayfa ortak `/dadadiet-view/f5/yonetim-sunucu-liste.js`te) ve SIRA bloğu; ekran sürücüsü rota adından (`yonetim.taksonomi.index`) */
/**
 * admin-taksonomi — iki iş:
 *
 * 1 · SEKMELER: içerik türü sekmesi sunucuya gider (`data-tx-git`, süzgeçler sıfırlanır). Tıklama PENCEREDE
 *     yakalanır: panel.js sekmeyi yerinde çevirmesin.
 * 2 · SIRA: tutamaktan sürükle-bırak, kanon kitinin L10 kalıbıyla. Kit L10'u yalnız bir `satir-ekle` düğmesinin
 *     bildirdiği listeye kendiliğinden bağlar; bu listede terim eklemek ayrı bir formdur. Liste kitin kendi kurulum
 *     yüzeyiyle (`DM_TEKRAR_KUR`) bağlanır. Kit sunucuya yazmaz; kalıcı kayıt "Sırayı kaydet" formundadır (satırların
 *     gizli `sira[]` girdileri DOM sırasıyla gider). `DOMContentLoaded` bütün betiklerden, yani kitten sonra gelir.
 */
(function () {
  'use strict';

  window.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    var git = t ? t.closest('[data-tx-git]') : null;
    if (!git || git.disabled) return;
    e.preventDefault();
    e.stopPropagation();
    window.location.assign(git.getAttribute('data-tx-git'));
  }, true);

  document.addEventListener('DOMContentLoaded', function () {
    var govde = document.querySelector('[data-tx-sira]');
    if (govde && typeof window.DM_TEKRAR_KUR === 'function') window.DM_TEKRAR_KUR(govde);
  });
}());
