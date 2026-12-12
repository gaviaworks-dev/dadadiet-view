/* kaynak: DadaGastro@956acb363b:public/f5/yonetim-paketler.js · uyarlama: yalnız sekme satırının adres gezinmesi (`data-hizmet-git`, G `data-a5-git`); liste H0 sunucu listesinin sürücüsünde (`/dadadiet-view/f5/yonetim-sunucu-liste.js`), onay penceresi `/dadadiet-view/f5/diyetisyen-paneli.js`; ekran sürücüsü rota adından (`yonetim.hizmet-paketleri.index`) */
/**
 * Hizmet Paketleri — sekmeler (Paket onayları · Hizmet paketleri) gidecekleri adresi `data-hizmet-git` ile taşır; yalnız
 * açık sekmenin listesi basılı. Tıklama PENCEREDE yakalanır: panel.js sekmeyi yerinde çevirmesin.
 */
(function () {
  'use strict';

  window.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    var git = t ? t.closest('[data-hizmet-git]') : null;
    if (!git || git.disabled) return;
    e.preventDefault();
    e.stopPropagation();
    if (git.getAttribute('aria-selected') === 'true') return;
    window.location.assign(git.getAttribute('data-hizmet-git'));
  }, true);
}());
