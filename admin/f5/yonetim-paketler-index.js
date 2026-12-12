/* kaynak: DadaGastro@f38af276fe:public/f5/yonetim-izin.js · uyarlama: yalnız onay kapısı (`data-izin-onay` → `data-paket-onay`); satırın silme düğmesi `form` + `formaction`, toplu Arşivle `name=islem` ile gizli formu gönderir (G `data-a5-sil` · `data-a5-toplu`, hizalama H4); ekran sürücüsü rota adından (`yonetim.paketler.index`) */
/**
 * admin-paketler — satırın çöpü sürümü SİLER (satın alınmış sürümde pasif), toplu "Arşivle" seçilenleri arşivler. Düğme `data-paket-onay` (metin), isteğe bağlı
 * `data-paket-onay-baslik` ve `-dugme` taşır; tıklama yakalama evresinde durdurulur, `DM_ONAY` (tek onay
 * penceresi, `confirm()` yok) açılır, onaylanırsa düğme kendi formuyla (`form` + `formaction`) gönderilir.
 */
(function () {
  'use strict';
  document.addEventListener('click', function (e) {
    var d = e.target.closest && e.target.closest('[data-paket-onay]');
    if (!d || d.disabled) return;
    e.preventDefault();
    e.stopPropagation();
    if (typeof window.DM_ONAY !== 'function') return;
    window.DM_ONAY(d.getAttribute('data-paket-onay-baslik') || 'Emin misin?', d.getAttribute('data-paket-onay'),
      d.getAttribute('data-paket-onay-dugme') || 'Onayla', function (evet) {
        if (!evet || !d.form) return;
        if (typeof d.form.requestSubmit === 'function') d.form.requestSubmit(d);
        else { d.form.action = d.getAttribute('formaction') || d.form.action; d.form.submit(); }
      });
  }, true);
}());
