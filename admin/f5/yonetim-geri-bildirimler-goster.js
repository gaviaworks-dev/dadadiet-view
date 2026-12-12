/* kaynak: DadaGastro@956acb363b:public/f5/yonetim-geri-bildirim-ayrinti.js · uyarlama: yok; ekran sürücüsü rota adından (`yonetim.geri-bildirimler.goster`) */
/* Yönetim › Geri Bildirim ayrıntısı — iletişim bloğunun "Kopyala" düğmesi (Beyar 3 Eki): e-posta adresini panoya yazar,
   düğme kısa süre "Kopyalandı" der (ekran okuyucu `aria-live` ile duyar). Pano izni yoksa adres seçili bırakılır. */
(function () {
  'use strict';
  document.addEventListener('click', function (e) {
    var d = e.target.closest('[data-gb-kopyala]');
    if (!d) return;
    e.preventDefault();
    var deger = d.getAttribute('data-gb-kopyala'), yazi = d.querySelector('[data-gb-kopyala-metin]');
    var bitti = function (metin) {
      if (!yazi) return;
      yazi.textContent = metin;
      clearTimeout(d._gbZaman); d._gbZaman = setTimeout(function () { yazi.textContent = 'Kopyala'; }, 1800);
    };
    var sec = function () {
      var bag = document.getElementById('gbaEposta');
      if (bag) { var r = document.createRange(); r.selectNodeContents(bag); var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
      bitti('Seçildi');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(deger).then(function () { bitti('Kopyalandı'); }, sec);
    else sec();
  });
})();

/* D7 17b (Beyar 11.11): ayrıntının "Sil" düğmesi (kayıt çöp kutusuna) önce kitin onay penceresini açar — listenin
   `data-gb-onay` kalıbı (`yonetim-geri-bildirimler-index.js` 2); onaylanırsa düğme kendi formuyla (`form="gbaHizli"`) gönderilir. */
(function () {
  'use strict';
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
