/* V2 Ödeme adımı (F3b, canlı). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/uye-gastro-odeme.js.
   Taşınan: onay kutusu işaretlenmeden "Sipariş oluştur" düğmesi kapalı kalır (prototipteki `durum()`).
   Taşınmayan (prototipe özgü, ORTAK-KURALLAR B5): demo paket listesi ve `?paket=` seçimi, demo kayıtlı kart seçimi, `G.satinAl` ile tarayıcıda
   satın alma kaydı ve Diyetisyenim'e yönlendirme. Canlıda form sunucuya gider (`uye.orders.store`), akış sunucuda. */
(function () {
  'use strict';
  const onay = document.getElementById('odemeOnay'), dugme = document.getElementById('odemeBtn');
  if (!onay || !dugme) return;
  const durum = () => { dugme.disabled = !onay.checked; };
  onay.addEventListener('change', durum);
  durum();
})();
