/* kaynak: DadaGastro@956acb363b:public/f5/yonetim-icerik-onaylari.js · uyarlama: yalnız tür sekmeleri ve durum çiplerinin adres gezinmesi (`data-onay-git`, G `data-a4-adres`); liste H0 sunucu listesinin sürücüsünde (`/dadadiet-view/f5/yonetim-sunucu-liste.js`); ekran sürücüsü rota adından (`yonetim.icerik-onaylari.index`) */
/**
 * İçerik Onayları — içerik türü sekmeleri (adreste yol parçası) ve durum çipleri (`?sekme=`) gidecekleri adresi
 * `data-onay-git` ile taşır. Tıklama PENCEREDE yakalanır: panel.js sekmeyi yerinde çevirmesin, kitin şerit süzgeci çip
 * metnini süzmesin.
 */
(function () {
  'use strict';

  window.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    var git = t ? t.closest('[data-onay-git]') : null;
    if (!git || git.disabled) return;
    e.preventDefault();
    e.stopPropagation();
    if (git.getAttribute('aria-selected') === 'true') return;
    window.location.assign(git.getAttribute('data-onay-git'));
  }, true);
}());
