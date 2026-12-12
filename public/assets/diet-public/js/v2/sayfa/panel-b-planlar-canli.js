/* V2 Beslenme Planları (F4a panel-plan). Donör: dadadiet-prototip @e22f726 assets/js/sayfa/panel-b-planlar.js.
   Prototipte liste demo durumundan çizilir, sekme ve arama istemcide süzer, eylemler demo durumuna yazar. Canlıda liste sunucuda
   (sekme bağları, sayfalama); burada yalnız arama: yazmayı 400 ms bekleyip formu gönderir (K15), boşaltılınca da. Satır eylemleri
   sunucu formlarıdır, onaylıları `panel-a-ortak-canli.js` sorar. Demo durumu (`PB.demo`, localStorage) taşınmaz.
   Deploy-8 P5 (`hizalama.v2.uzman_icerik`): Şablonlar'daki "Örnek menü olarak paylaş" çekmecesi doğrulama hatasıyla dönünce açık gelir
   (`data-acik`), açıklama alanının sayacı (`data-sayac`) yazdıkça güncellenir. Çekmece açma/kapama `ortak.js` `[data-ac]`. */
(function () {
  'use strict';
  const ornekMenu = () => {
    document.addEventListener('input', (e) => {
      const alan = e.target.closest && e.target.closest('textarea[data-sayac]');
      const sayac = alan && document.getElementById(alan.dataset.sayac);
      if (sayac) sayac.textContent = alan.value.length + '/' + alan.maxLength;
    });
    const acik = document.querySelector('[data-ornek-menu-cekmece][data-acik]');
    if (acik && window.DD && DD.ac) DD.ac(acik);
  };
  const kur = () => {
    ornekMenu();
    const form = document.querySelector('form[data-plan-arama]');
    const girdi = form && form.querySelector('#planAra');
    if (!girdi) return;
    const ilk = girdi.value;
    let zaman = null;
    girdi.addEventListener('input', () => {
      clearTimeout(zaman);
      zaman = setTimeout(() => { if (girdi.value.trim() !== ilk.trim()) form.requestSubmit ? form.requestSubmit() : form.submit(); }, 400);
    });
    if (ilk) { girdi.focus(); girdi.setSelectionRange(ilk.length, ilk.length); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur); else kur();
})();
