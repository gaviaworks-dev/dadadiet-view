/* kaynak: DadaGastro@f38af276fe:public/f5/yonetim-renk-alani.js · uyarlama: Gastro metinleri çıktı */
/**
 * Ortak renk alanı · `x-yonetim.renk-alani`ın sürücüsü. Kutu tarayıcının renk seçicisidir
 * (`input type="color"`, adsız: gönderilmez); kayıt yalnız #RRGGBB metin alanından gider.
 *  · Kutuda seçilen renk metin alanına yazılır. Alanın bugünkü harf biçimi korunur (küçük harfli kayıt küçük, büyük
 *    harfli büyük harfle sürer; harfsiz ya da boş alan #RRGGBB'nin büyük harfiyle) ve aynı renk seçilirse alana
 *    dokunulmaz: değiştirmeden kayıt 0 yazar.
 *  · Alana elle geçerli kod yazılınca kutu güncellenir; geçersiz ya da boş değerde kutu boş görünür (`data-renk-bos`).
 * Dinleyiciler belgededir (sonradan basılan alan da çalışır). Kutudan gelen değişiklik metin alanında `input` ve
 * `change` olayı olarak da duyurulur: kitin anlık denetimi ve sayfanın kendi önizlemesi aynı yoldan beslenir.
 */
(function () {
  'use strict';
  var KALIP = /^#[0-9a-f]{6}$/i;

  function eslesen(el, secici) {
    var kap = el.closest('[data-renk-alani]');
    return kap ? kap.querySelector(secici) : null;
  }

  function kutuyuEsle(girdi) {
    var kutu = eslesen(girdi, '[data-renk-kutu]');
    if (!kutu) return;
    var deger = (girdi.value || '').trim();
    if (KALIP.test(deger)) {
      kutu.value = deger.toLowerCase();
      kutu.removeAttribute('data-renk-bos');
    } else {
      kutu.setAttribute('data-renk-bos', '');
    }
  }

  function alanaYaz(kutu) {
    var girdi = eslesen(kutu, '[data-renk-girdi]');
    if (!girdi) return;
    var eski = (girdi.value || '').trim();
    if (eski.toLowerCase() === kutu.value.toLowerCase()) return;
    var kucuk = eski !== eski.toUpperCase();
    girdi.value = kucuk ? kutu.value.toLowerCase() : kutu.value.toUpperCase();
    kutu.removeAttribute('data-renk-bos');
    girdi.dispatchEvent(new Event('input', { bubbles: true }));
    girdi.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function olay(e) {
    var t = e.target;
    if (!t || !t.matches) return;
    if (t.matches('[data-renk-kutu]')) alanaYaz(t);
    else if (t.matches('[data-renk-girdi]')) kutuyuEsle(t);
  }
  document.addEventListener('input', olay);
  document.addEventListener('change', olay);
})();
