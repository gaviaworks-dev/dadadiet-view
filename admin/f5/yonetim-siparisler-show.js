/* kaynak: DadaGastro@abce20980b:public/f5/a4-liste.js · uyarlama: yalnız `data-a4-adres` gezinmesi (`data-siparis-git`) ve `data-a4-onay` kapısı (`data-siparis-onay` + kitin `DM_ONAY`ı); liste H0 sunucu listesinin sürücüsünde (`/dadadiet-view/f5/yonetim-sunucu-liste.js`: arama, süzgeç, sıra, sayfa); ekran sürücüsü rota adından (`yonetim.siparisler.show`) */
/**
 * Paket alımı detayı — "İstisnai iade" kitin onay penceresini açar (`data-siparis-onay`), "evet"te gizli form gönderilir.
 * "İade geçmişi"nin iade talebi kararı (G F7-B57) G'deki gibi `data-a4-gonder` ucudur; sürücü `/dadadiet-view/f5/a4-liste.js`
 * (yakalama evresinde çalışır, ikinci kez yüklenirse kendini atlar).
 */
(function () {
  'use strict';

  var a4 = document.createElement('script');
  a4.src = '/dadadiet-view/f5/a4-liste.js';
  a4.defer = true;
  document.head.appendChild(a4);

  window.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    var git = t.closest('[data-siparis-git]');
    if (git && !git.disabled) {
      e.preventDefault();
      e.stopPropagation();
      window.location.assign(git.getAttribute('data-siparis-git'));
      return;
    }
    var onay = t.closest('[data-siparis-onay]');
    if (!onay || onay.disabled) return;
    if (onay.getAttribute('data-siparis-onaylandi') === '1') { onay.removeAttribute('data-siparis-onaylandi'); return; }
    e.preventDefault();
    e.stopPropagation();
    if (typeof window.DM_ONAY !== 'function' || !onay.form) return;
    window.DM_ONAY(onay.getAttribute('data-siparis-onay-baslik') || 'Emin misin?', onay.getAttribute('data-siparis-onay'),
      onay.getAttribute('data-siparis-onay-dugme') || 'Onayla', function (evet) {
        if (!evet) return;
        if (typeof onay.form.requestSubmit === 'function') { onay.form.requestSubmit(onay); return; }
        onay.setAttribute('data-siparis-onaylandi', '1');
        onay.click();
      });
  }, true);
}());
