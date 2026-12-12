/* kaynak: DadaGastro@905288b7b2:public/f5/yonetim-reklam-onizle.js · uyarlama: birebir */
/* REKLAM & SPONSORLUK · "Önizle" penceresi (Beyar 3 Eki).
 *
 * Liste satırındaki göz düğmesi (`[data-rk-onizle]`, `yonetim/reklam/_onizle-dugme`) kaydın önizleme ucunu çağırır
 * (`yonetim.reklam-onizle`, salt okunur) ve dönen pencereyi kanonun önizleme kabına koyar: `.onay-ortu.kit-onizleme`
 * (`kanon/admin-kit.js` `panelAc` ile aynı kap ve sınıflar). Kapatma: "Kapat", Esc, perdeye (pencerenin dışına)
 * tıklama; odak pencerede döner ve kapanınca düğmeye geri gelir. "Düzenle" düz bağdır (formun kendi adresi).
 * Uç hata verirse pencere açılmaz, kitin bildirimi söyler. Hiçbir şey depoya yazılmaz.
 */
(function () {
  'use strict';

  var acik = null;      // açık perde
  var donus = null;     // kapanınca odağın döneceği düğme
  var sira = 0;         // üst üste basışta yalnız son yanıt açılır

  function odaklanabilir(kap) {
    return Array.prototype.filter.call(kap.querySelectorAll('a[href], button:not([disabled])'), function (e) {
      return e.checkVisibility ? e.checkVisibility() : true;
    });
  }

  function tus(e) {
    if (!acik) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); kapat(); return; }
    if (e.key !== 'Tab') return;
    var o = odaklanabilir(acik);
    if (!o.length) return;
    var ilk = o[0], son = o[o.length - 1];
    if (e.shiftKey && document.activeElement === ilk) { e.preventDefault(); son.focus(); }
    else if (!e.shiftKey && document.activeElement === son) { e.preventDefault(); ilk.focus(); }
    else if (!acik.contains(document.activeElement)) { e.preventDefault(); ilk.focus(); }
  }

  function kapat() {
    if (!acik) return;
    acik.remove();
    acik = null;
    document.removeEventListener('keydown', tus, true);
    document.documentElement.classList.remove('rk-onizle-acik');
    if (donus && document.contains(donus)) donus.focus({ preventScroll: true });
  }

  function ac(dugme) {
    var no = ++sira;
    donus = dugme;
    dugme.setAttribute('aria-busy', 'true');
    fetch(dugme.getAttribute('data-rk-onizle'), {
      credentials: 'same-origin',
      headers: { 'X-Requested-With': 'XMLHttpRequest', Accept: 'text/html' }
    }).then(function (y) {
      if (!y.ok) throw new Error(String(y.status));
      return y.text();
    }).then(function (html) {
      if (no !== sira) return;
      kapat();
      var perde = document.createElement('div');
      perde.className = 'onay-ortu kit-onizleme rk-onizle';
      perde.innerHTML = html;
      perde.addEventListener('click', function (e) {
        if (e.target === perde || (e.target.closest && e.target.closest('[data-onz-kapat]'))) kapat();
      });
      document.body.appendChild(perde);
      acik = perde;
      document.documentElement.classList.add('rk-onizle-acik');
      document.addEventListener('keydown', tus, true);
      var k = perde.querySelector('[data-onz-kapat]');
      if (k) k.focus({ preventScroll: true });
    }).catch(function () {
      (window.DM_TOAST || function () {})('Önizleme açılamadı. Sayfayı yenileyip yeniden dene.', 'uyari');
    }).then(function () {
      dugme.removeAttribute('aria-busy');
    });
  }

  document.addEventListener('click', function (e) {
    var d = e.target.closest ? e.target.closest('[data-rk-onizle]') : null;
    if (!d) return;
    e.preventDefault();
    ac(d);
  });
})();
