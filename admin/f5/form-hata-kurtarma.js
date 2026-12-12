/* kaynak: DadaGastro@f38af276fe:public/f5/form-hata-kurtarma.js · uyarlama: yok */
/**
 * FORM HATA KURTARMA — kanonun düzenleme kipinden sonra koşar.
 *
 * 🔴 ADI KULVAR ÖNEKİ TAŞIMIYOR ve bu bilerek: kusur A3'ün değil KANONUN,
 * yani beş kulvarın hepsinde aynı. Dosya `a3-form.js`ti; A3'ün 10 form
 * ekranının HEPSİ onu çağırmak yerine 31 satırı BİREBİR KOPYALAMIŞTI
 * (ölçüldü: 10 dosya, `md5` aynı) ve `a3-form.js`in kendisini hiçbir şey
 * yüklemiyordu — kabuk yalnız `public/f5/<rota-adi>.js` enjekte ediyor,
 * kulvar adını hiç bilmiyor. Artık rota betiği bunu bir kez enjekte eder
 * (A2/A4'ün kalıbı) ve davranış TEK yerde durur.
 *
 * 🔴 NE DÜZELTİR: `admin-kit.js` §19 düzenleme kipine girerken formdaki
 * bütün `.alan-hata` ve `.alan-ozet` kutularının `goster` sınıfını SİLİYOR
 * (kendi gerekçesi: "boş formun demo hata hâli dolu kayda ait değildir" —
 * donörün DONMUŞ hata kutuları için doğru bir temizlik). Ama sunucunun
 * GERÇEK doğrulama hatası da aynı sınıfı kullanıyor: kaydet'e basıp
 * `?id=`li adrese geri dönen kullanıcı, hatasını hiç görmüyordu.
 *
 * Ayrım kaynaktan gelir, biçimden değil: yalnız `data-form-hata` damgalı
 * kutular geri açılır — donörün maket hata kutuları kapalı kalır.
 */
(function () {
  function geriAc() {
    document.querySelectorAll('[data-form-hata]').forEach(function (e) {
      e.classList.add('goster');
      e.hidden = false;
      var alan = e.closest('.alan');
      var girdi = alan && alan.querySelector('input, select, textarea');
      if (girdi) { girdi.classList.add('hatali'); girdi.setAttribute('aria-invalid', 'true'); }
    });
  }
  /* Kit `defer` ile yükleniyor ve DOMContentLoaded'da koşuyor; sıfır
     gecikmeli zamanlayıcı bizi ONDAN SONRAYA alır. */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(geriAc, 0); });
  } else {
    setTimeout(geriAc, 0);
  }
})();
