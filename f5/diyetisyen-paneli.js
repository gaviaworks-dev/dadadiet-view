/* kaynak: DadaGastro@f38af276fe:public/f5/yonetim-izin.js · uyarlama: Diet `public/f5/yonetim-paketler-index.js` kalıbıyla; onay kapısı `data-dp-onay` diyetisyen panelinin bütün yıkıcı ve sonuç düğmelerinde (sil · iptal · gelmedi · ret) */
/**
 * Diyetisyen paneli — düğme `data-dp-onay` (metin), isteğe bağlı `data-dp-onay-baslik` ve `-dugme` taşır; tıklama
 * yakalama evresinde durdurulur, `DM_ONAY` (tek onay penceresi, `confirm()` yok) açılır, onaylanırsa düğme kendi
 * formuyla (`form` + `formaction`) gönderilir. Varsayılan başlık ve düğme metni betik etiketinin `data-onay-baslik` /
 * `data-onay-dugme`sinden (diyetisyen paneli dil dosyasından basar, B21-13 D aşama 2); yoksa Türkçe (yönetim ekranları).
 * Deploy-15 (sim dd3 C-DD3-03): iptal düğmesinin metni de betik etiketinin `data-onay-vazgec`inden. Pencereyi kuran kit
 * (`kanon/admin-kit.js`, bayt kopyası) "Vazgeç"i sabit yazar ve pencereyi ilk kullanımda bir kez kurup bir daha metne dokunmaz;
 * metin pencere sayfaya eklenince bir kez basılır — `DM_ONAY`ı kim çağırırsa çağırsın. Nitelik yoksa kitin metni kalır.
 */
(function () {
  'use strict';
  var betik = document.currentScript;
  var varsayilanBaslik = (betik && betik.getAttribute('data-onay-baslik')) || 'Emin misin?';
  var varsayilanDugme = (betik && betik.getAttribute('data-onay-dugme')) || 'Onayla';
  var vazgecMetni = betik && betik.getAttribute('data-onay-vazgec');
  document.addEventListener('click', function (e) {
    var d = e.target.closest && e.target.closest('[data-dp-onay]');
    if (!d || d.disabled) return;
    e.preventDefault();
    e.stopPropagation();
    if (typeof window.DM_ONAY !== 'function') return;
    window.DM_ONAY(d.getAttribute('data-dp-onay-baslik') || varsayilanBaslik, d.getAttribute('data-dp-onay'),
      d.getAttribute('data-dp-onay-dugme') || varsayilanDugme, function (evet) {
        if (!evet || !d.form) return;
        if (typeof d.form.requestSubmit === 'function') d.form.requestSubmit(d);
        else { d.form.action = d.getAttribute('formaction') || d.form.action; d.form.submit(); }
      });
  }, true);

  function vazgecBas() {
    var v = document.querySelector('.onay-ortu [data-onay="hayir"]');
    if (v) v.textContent = vazgecMetni;
    return !!v;
  }
  if (vazgecMetni && !vazgecBas() && typeof MutationObserver === 'function') {
    var gozcu = new MutationObserver(function () { if (vazgecBas()) gozcu.disconnect(); });
    gozcu.observe(document.body || document.documentElement, { childList: true });
  }

  /* Deploy-14 (sim dd2 C-DD2-01): `data-dp-kutu="<kutu id>"` taşıyan onay düğmesi o zorunlu kutu işaretsizken kapalıdır; pencere
     ancak kutu işaretliyken açılır (sunucu da kutusuz isteği reddeder). Betiksiz sayfada düğme açık kalır, sunucu kapısı geçerlidir. */
  function kutuKapilari() {
    document.querySelectorAll('[data-dp-kutu]').forEach(function (d) {
      var kutu = document.getElementById(d.getAttribute('data-dp-kutu'));
      if (!kutu) return;
      var esle = function () { d.disabled = !kutu.checked; };
      kutu.addEventListener('change', esle);
      esle();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kutuKapilari);
  else kutuKapilari();
}());
