/* kaynak: DadaGastro@abce20980b:public/f5/a4-liste.js · uyarlama: yalnız `data-a4-adres` gezinmesi; liste H0 sunucu listesinin sürücüsünde (`/dadadiet-view/f5/yonetim-sunucu-liste.js`: arama, süzgeç, sıra, sayfa); burada yalnız kuyruk sekmelerinin adres gezinmesi (`data-destek-git`); ekran sürücüsü rota adından (`yonetim.destek.index`) */
/**
 * Destek kuyruğu — sekme kuyruğu ADRESLE açar (`?sekme=dk-…`; liste sunucuda süzülür). Tıklama PENCEREDE yakalanır:
 * panel.js sekmeyi yerinde çevirmesin, kitin şerit süzgeci satır metnini süzmesin.
 */
(function () {
  'use strict';

  window.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    var git = t ? t.closest('[data-destek-git]') : null;
    if (!git || git.disabled) return;
    e.preventDefault();
    e.stopPropagation();
    window.location.assign(git.getAttribute('data-destek-git'));
  }, true);
}());
