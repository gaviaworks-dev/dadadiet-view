/* kaynak: DadaGastro@905288b7b2:public/f5/yonetim-reklam-sponsorlar.js · uyarlama: birebir */
/* Reklam · Sponsorlar & partnerler listesi (kanal markaları · komisyon defteri) · YÜKLEYİCİ — kabuk bu dosyayı ROTA
   ADINDAN bulur (`yonetim.reklam-sponsorlar`). Sayfa sekmeleri, "Temizle" ve sayfalayıcı adresleri sunucudan
   `data-a5-git` ile gelir; sürücü `public/f5/a5-panel.js` (yüklenmezse sekmeye tık hiçbir şey yapmıyordu, ölçüldü).

   SUNUCU SÜZDÜ — liste tarayıcıda ikinci kez süzülmez. Kitin adres okuyucusu (`admin-kit.js` · `adrestenSuzgec`)
   şeritte denetimi olmayan `marka=16` parametresini satır METNİNDE arıyor, "16"yı bulamayıp satırların hepsini
   gizliyor ve "eşleşen kayıt yok" notu açıyordu (ölçüldü: 3 satırın 3'ü gizli). Bu betik kitten ÖNCE koşar; ilk
   okuma sunucunun hâlidir ve kitin geçişinden sonra satırlar, boş durum, "Temizle" ve şerit sayaçları o hâle döner
   (SSS, Tarifler ve Destek listelerinin kalıbı). */
(function () {
  'use strict';
  var s = document.createElement('script');
  s.src = '/dadadiet-view/f5/a5-panel.js';
  s.defer = true;
  document.head.appendChild(s);

  var sayfa = document.querySelector('.panel-sayfa');
  if (!sayfa) return;
  var izlenen = [].slice.call(sayfa.querySelectorAll('.tablo-kap, .bos-durum, [data-durum="bos"], .suzgec-temizle'));
  var ilk = izlenen.map(function (el) { return el.hidden; });
  var sayaclar = [].slice.call(sayfa.querySelectorAll('.suzgec-sayac b'));
  var ilkSayac = sayaclar.map(function (el) { return el.textContent; });

  function sunucuHali() {
    document.querySelectorAll('.suzgec-adres-notu, .suzgec-bos-satiri').forEach(function (el) { el.remove(); });
    sayfa.querySelectorAll('table tbody tr').forEach(function (tr) { tr.hidden = false; });
    izlenen.forEach(function (el, i) { el.hidden = ilk[i]; });
    sayaclar.forEach(function (el, i) { el.textContent = ilkSayac[i]; });
  }

  document.addEventListener('DOMContentLoaded', function () { setTimeout(sunucuHali, 0); });
  window.addEventListener('load', sunucuHali);
})();
