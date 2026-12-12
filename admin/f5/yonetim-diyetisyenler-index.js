/* kaynak: DadaGastro@956acb363b:public/f5/yonetim-icerik-onaylari.js · uyarlama: yalnız sekme ve kova çiplerinin adres gezinmesi (`data-diyetisyen-git`, G `data-a4-adres`; D Üyeler'in `data-uye-git` kalıbı); liste H0 sunucu listesinin sürücüsünde (`/dadadiet-view/f5/yonetim-sunucu-liste.js`); ekran sürücüsü rota adından (`yonetim.diyetisyenler.index`) */
/**
 * Diyetisyenler — üst sekmeler (Diyetisyenler · Başvurular) ve başvuru kova çipleri (Bekleyen · Ek belge bekleniyor ·
 * Onaylanan · Reddedilen) gidecekleri adresi `data-diyetisyen-git` ile taşır; yalnız açık sekmenin listesi basılı.
 * Tıklama PENCEREDE yakalanır: panel.js sekmeyi yerinde çevirmesin (öbür pano basılı değil), kitin şerit süzgeci
 * çip metnini süzmesin.
 */
(function () {
  'use strict';

  window.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    var git = t ? t.closest('[data-diyetisyen-git]') : null;
    if (!git || git.disabled) return;
    e.preventDefault();
    e.stopPropagation();
    if (git.getAttribute('aria-selected') === 'true') return;
    window.location.assign(git.getAttribute('data-diyetisyen-git'));
  }, true);
}());
