/* V2 Hizmet Paketlerim (F4a panel-ticari): prototipin `assets/js/sayfa/panel-b-paketler.js` dosyasının canlı karşılığı.
   Donör: dadadiet-prototip @e22f726 (durum süzgeci + arama `ciz()`). Satırlar ve sayaçlar sunucuda basılır; burada yalnız istemci süzgeci:
   satırın `data-suzgec` (boşlukla ayrılmış: yayinda · onay · kapali) ve `data-ad` (küçük harf) nitelikleri. Yayından kaldırma, onaya
   gönderme ve silme gizli formlarla sunucuya gider (onay sorusu `panel-a-ortak-canli.js` `data-onay-*`). Taşınmayan (demo): `PB.*`
   durumu, "Yönetim onayını işle (demo)", `?kayit=1` tostu (canlıda sunucu bildirimi). */
(function () {
  'use strict';
  let suzgec = 'hepsi', q = '';
  const kucuk = (s) => String(s || '').toLocaleLowerCase('tr-TR');
  function ciz() {
    const satirlar = [...document.querySelectorAll('#paketSatirlar > tr')];
    let n = 0;
    satirlar.forEach((tr) => {
      const uygun = (suzgec === 'hepsi' || (tr.dataset.suzgec || '').split(' ').includes(suzgec)) && (tr.dataset.ad || '').includes(q);
      tr.hidden = !uygun;
      if (uygun) n++;
    });
    const sayac = document.getElementById('paketSayac');
    if (sayac) sayac.textContent = n;
    const tablo = document.getElementById('paketTablo'), bos = document.getElementById('paketBos');
    if (tablo) tablo.hidden = !n;
    if (bos) bos.hidden = n > 0;
  }
  document.addEventListener('dd:secim', (e) => { if (e.target.id === 'paketSuzgec') { suzgec = e.detail.deger; ciz(); } });
  const kur = () => {
    const ara = document.getElementById('paketAra');
    if (ara) ara.addEventListener('input', function () { q = kucuk(this.value.trim()); ciz(); });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur); else kur();
})();
