/* kaynak: DadaGastro@abce20980b:public/f5/yonetim-destek-talep.js · uyarlama: A4 sürücüsü yok (yanıt, durum ve atama gerçek formlar); kaydın sonucu D'nin `parcalar.yonetim.bildirim` tostunda; ekran sürücüsü rota adından (`yonetim.destek.show`) */
/**
 * Talep detayı — yanıt, durum ve atama gerçek formlarla gider (`@csrf`, POST, yönlendirme). Betik yalnız durum
 * seçildikçe o kuyruğun açıklamasını seçicinin altına yazar.
 */
(function () {
  'use strict';
  var durum = document.getElementById('dtDurum');
  var yardim = document.querySelector('#dtDurumYardim span');
  if (!durum || !yardim) return;
  durum.addEventListener('change', function () {
    var secili = durum.options[durum.selectedIndex];
    yardim.textContent = secili ? (secili.getAttribute('data-aciklama') || '') : '';
  });
}());
