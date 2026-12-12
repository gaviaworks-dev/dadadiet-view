/* kaynak: DadaGastro@956acb363b:public/f5/yonetim-geri-bildirimler.js · uyarlama: kuyruk sekmelerinin adres gezinmesi (`data-geri-bildirim-git`, G `data-a4-adres`) ve toplu "Sil"in onayı kitin `DM_ONAY`ıyla (G `window.confirm`; D'de `confirm()` yok, emsal `/dadadiet-view/f5/diyetisyen-paneli.js`); liste H0 sunucu listesinin sürücüsünde (`/dadadiet-view/f5/yonetim-sunucu-liste.js`, G'nin "sunucunun sonucu" bölümü orada); ekran sürücüsü rota adından (`yonetim.geri-bildirimler.index`) */
/**
 * Geri Bildirimler — 1 · kuyruk sekmesi adresle açılır (yalnız açık panonun listesi basılı); tıklama PENCEREDE
 * yakalanır, panel.js sekmeyi yerinde çevirmez. 2 · toplu "Sil" geri alınamaz: `data-gb-onay` taşıyan düğme önce tek
 * onay penceresini açar, onaylanırsa kendi formuyla (`form` + `name=islem`) gönderilir. 3 · satır tıklanınca ayrıntı.
 */
(function () {
  'use strict';

  window.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    var git = t ? t.closest('[data-geri-bildirim-git]') : null;
    if (!git || git.disabled) return;
    e.preventDefault();
    e.stopPropagation();
    if (git.getAttribute('aria-selected') === 'true') return;
    window.location.assign(git.getAttribute('data-geri-bildirim-git'));
  }, true);

  /* 3 · D7 17a (Beyar 11.11): satırın tamamı ayrıntıyı açar. Seçim kutusu, bağ, düğme ve metin seçimi kendi işini yapar;
     Ctrl/Cmd ya da orta tık ayrıntıyı yeni sekmede açar. */
  document.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    var satir = t ? t.closest('tr[data-gb-ayrinti]') : null;
    if (!satir || t.closest('a, button, input, label, select, textarea')) return;
    if (String(window.getSelection ? window.getSelection() : '').trim() !== '') return;
    var adres = satir.getAttribute('data-gb-ayrinti');
    if (e.ctrlKey || e.metaKey || e.button === 1) window.open(adres, '_blank', 'noopener');
    else window.location.assign(adres);
  });

  window.addEventListener('click', function (e) {
    var d = e.target instanceof Element ? e.target.closest('[data-gb-onay]') : null;
    if (!d || d.disabled || typeof window.DM_ONAY !== 'function') return;
    e.preventDefault();
    e.stopPropagation();
    window.DM_ONAY(d.getAttribute('data-gb-onay-baslik') || 'Emin misin?', d.getAttribute('data-gb-onay'),
      d.getAttribute('data-gb-onay-dugme') || 'Sil', function (evet) {
        if (!evet || !d.form) return;
        if (typeof d.form.requestSubmit === 'function') d.form.requestSubmit(d);
        else d.form.submit();
      });
  }, true);
}());
