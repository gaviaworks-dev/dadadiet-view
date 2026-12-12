/* eklendi: Hakediş Defteri sürücüsü (Gastro'da karşılığı yok; kalıp public/f5/yonetim-geri-bildirimler-index.js) · kuyruk sekmelerinin adres gezinmesi `data-hakedis-git`; toplu "Ödendi işaretle"nin onayı kitin `DM_ONAY`ıyla (`data-hk-onay`; `confirm()` yok); liste H0 sunucu listesinin sürücüsünde (`/dadadiet-view/f5/yonetim-sunucu-liste.js`); ekran sürücüsü rota adından (`yonetim.hakedisler.index`) */
/**
 * Hakediş Defteri — 1 · kuyruk sekmesi adresle açılır (yalnız açık panonun listesi basılı); tıklama PENCEREDE yakalanır.
 * 2 · toplu "Ödendi işaretle": önce formun kendi doğrulaması (tarih + referans zorunlu), sonra tek onay penceresi; onaylanırsa
 * düğmenin kendi formuyla (`form` + `name=islem`) gönderilir. Kit yoksa hiçbir şey gönderilmez.
 */
(function () {
  'use strict';

  window.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    var git = t ? t.closest('[data-hakedis-git]') : null;
    if (!git || git.disabled) return;
    e.preventDefault();
    e.stopPropagation();
    if (git.getAttribute('aria-selected') === 'true') return;
    window.location.assign(git.getAttribute('data-hakedis-git'));
  }, true);

  window.addEventListener('click', function (e) {
    var d = e.target instanceof Element ? e.target.closest('[data-hk-onay]') : null;
    if (!d || d.disabled) return;
    if (d.getAttribute('data-hk-onaylandi') === '1') { d.removeAttribute('data-hk-onaylandi'); return; }
    e.preventDefault();
    e.stopPropagation();
    if (!d.form || typeof window.DM_ONAY !== 'function') return;
    if (typeof d.form.reportValidity === 'function' && !d.form.reportValidity()) return;
    window.DM_ONAY(d.getAttribute('data-hk-onay-baslik') || 'Emin misin?', d.getAttribute('data-hk-onay'),
      d.getAttribute('data-hk-onay-dugme') || 'Onayla', function (evet) {
        if (!evet) return;
        if (typeof d.form.requestSubmit === 'function') { d.form.requestSubmit(d); return; }
        d.setAttribute('data-hk-onaylandi', '1');
        d.click();
      });
  }, true);
}());
