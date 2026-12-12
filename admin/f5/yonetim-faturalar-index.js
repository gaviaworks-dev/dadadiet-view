/* kaynak: DadaGastro@abce20980b:public/f5/a4-liste.js · uyarlama: yalnız `data-a4-adres` gezinmesi (`data-fatura-git`); liste H0 sunucu listesinin sürücüsünde (`/dadadiet-view/f5/yonetim-sunucu-liste.js`: arama, süzgeç, sıra, sayfa); ekran sürücüsü rota adından (`yonetim.faturalar.index`) */
/**
 * Faturalar — sekmeler adresle açılır (`data-fatura-git`); tıklama PENCEREDE yakalanır (panel.js sekmeyi yerinde çevirmesin).
 */
(function () {
  'use strict';

  window.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    var git = t.closest('[data-fatura-git]');
    if (git && !git.disabled) {
      e.preventDefault();
      e.stopPropagation();
      window.location.assign(git.getAttribute('data-fatura-git'));
      return;
    }
  }, true);
}());
