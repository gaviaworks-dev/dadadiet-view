/* kaynak: DadaGastro@abce20980b:public/f5/a4-liste.js · uyarlama: yalnız `data-a4-adres` gezinmesi (`data-odeme-git`) ve `data-a4-onay` kapısı (`data-odeme-onay` + kitin `DM_ONAY`ı); liste H0 sunucu listesinin sürücüsünde (`/dadadiet-view/f5/yonetim-sunucu-liste.js`: arama, süzgeç, sıra, sayfa); ekran sürücüsü rota adından (`yonetim.odemeler.index`) */
/**
 * Ödemeler — sekmeler adresle açılır (`data-odeme-git`); satırın "İade"si kitin onay penceresini açar (`data-odeme-onay`), "evet"te gizli form gönderilir. Kit yoksa hiçbir şey gönderilmez (`confirm()` yasak).
 */
(function () {
  'use strict';

  window.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    var git = t.closest('[data-odeme-git]');
    if (git && !git.disabled) {
      e.preventDefault();
      e.stopPropagation();
      window.location.assign(git.getAttribute('data-odeme-git'));
      return;
    }
    var onay = t.closest('[data-odeme-onay]');
    if (!onay || onay.disabled) return;
    if (onay.getAttribute('data-odeme-onaylandi') === '1') { onay.removeAttribute('data-odeme-onaylandi'); return; }
    e.preventDefault();
    e.stopPropagation();
    if (typeof window.DM_ONAY !== 'function' || !onay.form) return;
    window.DM_ONAY(onay.getAttribute('data-odeme-onay-baslik') || 'Emin misin?', onay.getAttribute('data-odeme-onay'),
      onay.getAttribute('data-odeme-onay-dugme') || 'Onayla', function (evet) {
        if (!evet) return;
        if (typeof onay.form.requestSubmit === 'function') { onay.form.requestSubmit(onay); return; }
        onay.setAttribute('data-odeme-onaylandi', '1');
        onay.click();
      });
  }, true);
}());
