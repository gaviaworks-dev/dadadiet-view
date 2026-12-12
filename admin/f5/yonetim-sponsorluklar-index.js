/* kaynak: DadaGastro@abce20980b:public/f5/a5-panel.js · uyarlama: liste H0 sunucu listesinin sürücüsünde (`/dadadiet-view/f5/yonetim-sunucu-liste.js`: arama, süzgeç, sıra, sayfa); burada yalnız `data-a5-sil` / toplu "Reddet" onay kapısı (`data-sponsorluk-onay` + kitin `DM_ONAY`ı; `confirm()` yok); düğme kendi gizli formunu (`form` + `formaction`, toplu `name=islem`) gönderir; ekran sürücüsü rota adından (`yonetim.sponsorluklar.index`) */
/**
 * Reklam & Sponsorluk listesi — satırın çöpü ve toplu "Reddet" onay ister. Tıklama yakalama evresinde durdurulur,
 * `DM_ONAY` açılır, "evet"te düğme formunu gönderir.
 */
(function () {
  'use strict';

  window.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    var d = t ? t.closest('[data-sponsorluk-onay]') : null;
    if (!d || d.disabled) return;
    if (d.getAttribute('data-sponsorluk-onaylandi') === '1') { d.removeAttribute('data-sponsorluk-onaylandi'); return; }
    e.preventDefault();
    e.stopPropagation();
    if (typeof window.DM_ONAY !== 'function' || !d.form) return;
    window.DM_ONAY(d.getAttribute('data-sponsorluk-onay-baslik') || 'Emin misin?', d.getAttribute('data-sponsorluk-onay'),
      d.getAttribute('data-sponsorluk-onay-dugme') || 'Onayla', function (evet) {
        if (!evet) return;
        if (typeof d.form.requestSubmit === 'function') { d.form.requestSubmit(d); return; }
        d.setAttribute('data-sponsorluk-onaylandi', '1');
        d.click();
      });
  }, true);
}());
