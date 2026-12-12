/* kaynak: DadaGastro@abce20980b:public/f5/a4-liste.js · uyarlama: yalnız `data-a4-adres` gezinmesi (`data-moderasyon-git`: kova çipleri, Sırala) ve `data-a4-onay` kapısı (`data-moderasyon-onay` + kitin `DM_ONAY`ı; "Kararı geri al"); liste H0 sunucu listesinin sürücüsünde (`/dadadiet-view/f5/yonetim-sunucu-liste.js`), karar penceresi `/dadadiet-view/f5/yonetim-izin-karar.js`; ekran sürücüsü rota adından (`yonetim.moderasyon.index`) */
/**
 * Moderasyon — kova çipleri ve Sırala menüsü gidecekleri adresi `data-moderasyon-git` ile taşır; tıklama PENCEREDE
 * yakalanır (panel.js çipi yerinde çevirmesin, kitin şerit süzgeci satır metnini süzmesin). Satırın düğmeleri gizli
 * forma `form=` ile bağlı gerçek gönderimdir; `data-moderasyon-onay` taşıyan ("Kararı geri al") önce kitin onay
 * penceresini açar, "evet"te form o düğmeyle gönderilir. Kit yoksa hiçbir şey gönderilmez (`confirm()` yasak).
 */
(function () {
  'use strict';

  window.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    var git = t.closest('[data-moderasyon-git]');
    if (git && !git.disabled) {
      e.preventDefault();
      e.stopPropagation();
      window.location.assign(git.getAttribute('data-moderasyon-git'));
      return;
    }
    var onay = t.closest('[data-moderasyon-onay]');
    if (!onay || onay.disabled) return;
    if (onay.getAttribute('data-moderasyon-onaylandi') === '1') { onay.removeAttribute('data-moderasyon-onaylandi'); return; }
    e.preventDefault();
    e.stopPropagation();
    if (typeof window.DM_ONAY !== 'function' || !onay.form) return;
    window.DM_ONAY(onay.getAttribute('data-moderasyon-onay-baslik') || 'Emin misin?', onay.getAttribute('data-moderasyon-onay'),
      onay.getAttribute('data-moderasyon-onay-dugme') || 'Onayla', function (evet) {
        if (!evet) return;
        if (typeof onay.form.requestSubmit === 'function') { onay.form.requestSubmit(onay); return; }
        onay.setAttribute('data-moderasyon-onaylandi', '1');
        onay.click();
      });
  }, true);
}());
