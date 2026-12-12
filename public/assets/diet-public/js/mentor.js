/* Yüzen Mentör düğmesi — ESKİ KABUK (layouts/public, layouts/uye; Türkçe dışındaki diller). Bayrak `hizalama.v2.mentor`;
   kök sunucuda basılır (`parcalar/kabuk/mentor`, `App\System\Servisler\MentorKabugu`). v2 kabuk bunu yüklemez (js/v2/mentor.js).
   Donör: canlı dadagastro.com /kabuk/mentor.js?v=011f5efaf223 (10.11.2026). Gastro'dan farklar (Diet eki):
   · ENGEL eski Diet kabuğunun alt yüzeyleri: çerez/yasal kabul bandı (`.cookie-banner.show`), alt sekme çubuğu (`.bottom-nav.alt-cubuk`),
     reklam alt barı (`.rk-std-altbar`).
   · Dışarı tık ve panelden çıkan odak paneli kapatır (Esc ve küçült gibi), odağı düğmeye çekmeden.
   · Panel açıkken `<html data-mentor-acik>`: mobilde sağ alttaki #toTop / #msjFab çekilir (css/mentor.css sonu). */
(function () {
  var kok = document.getElementById('dadaMentor');
  if (!kok) return;
  var ac = kok.querySelector('.mp-mini-overlay');
  var kucult = kok.querySelector('.mp-toggle');
  var ust = kok.querySelector('.mp-top');
  var govde = kok.querySelector('.mp-chat');
  var video = kok.querySelector('video');
  var hareketsiz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var acik = false;
  var ENGEL = '#cookieBanner,.cookie-banner.show,[data-rk-bicim=altbar],.rk-std-altbar,.rd-actbar,.actbar,.bottom-nav,.alt-cubuk';

  function gorunur(o) {
    if (o.hidden) return false;
    if (o.checkVisibility) return o.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    return o.getClientRects().length > 0;
  }

  function olc() {
    var sol = kok.offsetLeft;
    var sag = sol + (acik ? Math.min(360, innerWidth - 32) : (innerWidth > 640 ? 148 : 56));
    var engel = 0;
    document.querySelectorAll(ENGEL).forEach(function (o) {
      if (!gorunur(o) || getComputedStyle(o).position !== 'fixed') return;
      var r = o.getBoundingClientRect();
      if (r.height > 0 && r.top < innerHeight && r.left < sag && r.right > sol) engel = Math.max(engel, Math.round(innerHeight - r.top));
    });
    kok.style.setProperty('--mentor-engel', engel + 'px');
    var en = document.documentElement.scrollHeight - innerHeight;
    var y = window.scrollY || document.documentElement.scrollTop;
    kok.classList.toggle('foot-hide', en > 320 && en - y < 260);
  }

  var bekleyen = false;
  function olcSonra() {
    if (bekleyen) return;
    bekleyen = true;
    requestAnimationFrame(function () { bekleyen = false; olc(); });
  }

  /* Geçiş ortasında okunan değer ara değerdir ve iptal olan geçiş `transitionend` vermez: engel oynadıktan sonra son bir ölçüm */
  var dingin = null;
  function olcDingin() {
    olcSonra();
    clearTimeout(dingin);
    dingin = setTimeout(olc, 500);
  }

  function durum(yeni, odak) {
    acik = yeni;
    document.documentElement.toggleAttribute('data-mentor-acik', acik);
    kok.classList.toggle('mini', !acik);
    kok.setAttribute('data-state', acik ? 'full' : 'mini');
    ac.setAttribute('aria-expanded', acik ? 'true' : 'false');
    ac.inert = acik;
    ust.inert = !acik;
    govde.inert = !acik;
    if (acik) {
      if (!video.getAttribute('src')) video.setAttribute('src', video.getAttribute('data-mentor-video'));
      if (!hareketsiz) { var oynat = video.play(); if (oynat) oynat.catch(function () {}); }
      kucult.focus({ preventScroll: true });
    } else {
      video.pause();
      if (odak !== false) ac.focus({ preventScroll: true });
    }
    olcSonra();
  }

  ac.addEventListener('click', function () { durum(true); });
  kucult.addEventListener('click', function () { durum(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && acik) durum(false); });
  /* Diet eki: dışarı tık ve odağın panelden çıkması paneli kapatır (v2 kabuğun js/v2/mentor.js davranışı); odak düğmeye çekilmez */
  document.addEventListener('click', function (e) { if (acik && !kok.contains(e.target)) durum(false, false); });
  document.addEventListener('focusin', function (e) { if (acik && !kok.contains(e.target)) durum(false, false); });

  window.addEventListener('scroll', olcSonra, { passive: true });
  window.addEventListener('resize', olcSonra, { passive: true });
  window.addEventListener('load', olcSonra);
  ['transitionend', 'transitioncancel', 'animationend'].forEach(function (olay) {
    document.addEventListener(olay, function (e) { if (e.target.matches && e.target.matches(ENGEL)) olcDingin(); }, true);
  });
  new MutationObserver(function (kayitlar) {
    for (var i = 0; i < kayitlar.length; i++) {
      if (kayitlar[i].target.matches(ENGEL)) { olcDingin(); return; }
    }
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
  new MutationObserver(olcDingin).observe(document.body, { childList: true });
  olc();
})();
