/* kaynak: DadaGastro@abce20980b:public/f5/a4-liste.js · uyarlama: yalnız `data-a4-adres` gezinmesi (`data-fatura-git`) ve `data-a4-onay` kapısı (`data-fatura-onay` + kitin `DM_ONAY`ı); liste H0 sunucu listesinin sürücüsünde (`/dadadiet-view/f5/yonetim-sunucu-liste.js`: arama, süzgeç, sıra, sayfa); ekran sürücüsü rota adından (`yonetim.faturalar.goster`) */
/**
 * Fatura detayı — "İade et" kitin onay penceresini açar (`data-fatura-onay`), "evet"te gizli form gönderilir.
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
    var onay = t.closest('[data-fatura-onay]');
    if (!onay || onay.disabled) return;
    if (onay.getAttribute('data-fatura-onaylandi') === '1') { onay.removeAttribute('data-fatura-onaylandi'); return; }
    e.preventDefault();
    e.stopPropagation();
    if (typeof window.DM_ONAY !== 'function' || !onay.form) return;
    window.DM_ONAY(onay.getAttribute('data-fatura-onay-baslik') || 'Emin misin?', onay.getAttribute('data-fatura-onay'),
      onay.getAttribute('data-fatura-onay-dugme') || 'Onayla', function (evet) {
        if (!evet) return;
        if (typeof onay.form.requestSubmit === 'function') { onay.form.requestSubmit(onay); return; }
        onay.setAttribute('data-fatura-onaylandi', '1');
        onay.click();
      });
  }, true);
}());
