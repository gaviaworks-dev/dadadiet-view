/* eklendi: Dil & Çeviri ekranının sürücüsü (D3-1) — Gastro'da karşılığı yok (G'nin dil ekranı kapalı); donörün "<Dil> arayüz açık" anahtarı gerçek forma bağlanır */
/**
 * admin-dil-ceviri — dil anahtarı değişince bağlı olduğu gizli formu (`form=` niteliği) hemen gönderir. Olay
 * PENCEREDE yakalanır: kitin anahtar davranışı ("kaydedildi" maketi) koşmaz. İşaretsiz anahtar `aktif` göndermez,
 * sunucu dili kapatır.
 */
(function () {
  'use strict';

  window.addEventListener('change', function (e) {
    var anahtar = e.target instanceof HTMLInputElement && e.target.hasAttribute('data-dil-durum') ? e.target : null;
    if (!anahtar || !anahtar.form) return;
    e.stopPropagation();
    if (typeof anahtar.form.requestSubmit === 'function') anahtar.form.requestSubmit(); else anahtar.form.submit();
  }, true);
}());
