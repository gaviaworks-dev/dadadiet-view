/* kaynak: DadaGastro@f38af276fe:public/kabuk/menu-gruplari.js · uyarlama: yok (markup'ı Diet'te components/admin/kenar-menu basar) */
/* KENAR MENÜSÜ GRUPLARI — panel revize K7. Markup'ı sunucu basar (`App\Http\Middleware\MenuGruplari`):
 *
 *   <div class="menu-grup" data-menu-grup="…" [data-aktif]>
 *     <button class="menu-grup-bas" aria-expanded="…">ikon · ad · ok</button>
 *     <div class="menu-grup-govde" role="group" [hidden]> a.panel-menu-link … </div>
 *   </div>
 *
 * Üç kip:
 *   geniş (>1100)        başlığa tıklayınca (Enter, Space) grup yerinde açılır ve kapanır;
 *   dar (`panel-katli`)  başlığın üzerine gelince ya da odaklanınca sağa uçan yüzey açılır;
 *                        tıklama yüzeyi sabitler, dışarı tıklama ve Escape kapatır;
 *   çekmece (≤1100)      geniş kipteki gibi, yerinde (akordeon).
 * Aktif sayfanın grubu açık başlar (sunucu öyle basar). Kapalı grubun başlığında satırların
 * sayaç toplamı görünür.
 *
 * Grupların açık/kapalı durumu sekmenin oturum deposuna (`sessionStorage`, yalnız arayüz durumu)
 * yazılır: kurulumda ve her aç/kapada, o an menüde görünen hâliyle (aktif grup dahil). Sonraki
 * sayfada `menu-konum.js` (menünün ardına satır içi basılır, ilk boyamadan önce) onu uygular ve
 * menünün kaydırma konumunu geri koyar — panel revize B-3.
 *
 * 🔴 SIRA: betik `defer` ile `<head>`te, kitten (`kanon/admin-kit.js`) ÖNCE koşar. Kurulum
 * `DOMContentLoaded`ı bekler: kit dar kipi (`panel-katli`) o zamana kadar uygulamış,
 * `panel-sayaclari.js` donmuş sayıları gerçeğine çevirmiş olur.
 */
(function () {
  'use strict';

  var CEKMECE = window.matchMedia('(max-width:1100px)');   // kanon §75i
  var KAPANMA_GECIKMESI = 250;                             // başlıktan yüzeye geçerken boşlukta kapanmasın
  var DEPO = 'dm-panel-menu-gruplar';                      // okuyan: `menu-konum.js`
  var gruplar = [];

  /* Dar kipte `aria-expanded` uçan yüzeyi gösterir; yazılan, grubun yerinde açık olup olmadığı. */
  function durumuYaz() {
    var h = {};
    gruplar.forEach(function (o) { h[o.grup.getAttribute('data-menu-grup')] = o.acik; });
    try { sessionStorage.setItem(DEPO, JSON.stringify(h)); } catch (e) { /* depo kapalı */ }
  }

  function kip() {
    if (CEKMECE.matches) return 'cekmece';
    return document.body.classList.contains('panel-katli') ? 'dar' : 'genis';
  }

  function ciz(o) {
    var dar = kip() === 'dar';
    var acik = dar ? o.ucuyor : o.acik;
    o.bas.setAttribute('aria-expanded', String(acik));
    o.govde.hidden = !acik;
    o.grup.classList.toggle('ucuyor', dar && o.ucuyor);
    if (dar && o.ucuyor) konumla(o);
    else o.govde.style.left = o.govde.style.top = '';
  }

  /* Uçan yüzey menünün sağ kenarına, başlığın hizasına; ekrandan taşacaksa yukarı çekilir. */
  function konumla(o) {
    var menu = document.querySelector('.panel-menu');
    if (!menu) return;
    var r = o.bas.getBoundingClientRect();
    var h = o.govde.offsetHeight;
    var ust = Math.max(8, Math.min(r.top, window.innerHeight - h - 8));
    o.govde.style.left = Math.round(menu.getBoundingClientRect().right) + 'px';
    o.govde.style.top = Math.round(ust) + 'px';
  }

  /* Menünün dibinde açılan grubun satırları kaydırılmadan görünmüyordu (390 çekmecede ölçüldü:
     "Sistem" açıldı, satırları görünüm alanının altında kaldı). Menü gövdesi grubun dibi
     görünene kadar kayar; başlık üst kenarın üstüne çıkmaz. Sayfa kaydırılmaz. */
  function gorunsun(o) {
    var kap = o.grup.closest('.panel-menu-govde');
    if (!kap) return;
    var k = kap.getBoundingClientRect();
    var r = o.grup.getBoundingClientRect();
    if (r.bottom > k.bottom) kap.scrollTop += Math.min(r.bottom - k.bottom, r.top - k.top);
  }

  function uc(o, sabit) {
    clearTimeout(o.zaman);
    gruplar.forEach(function (x) { if (x !== o && x.ucuyor) kapat(x); });
    o.ucuyor = true;
    o.sabit = o.sabit || !!sabit;
    ciz(o);
  }

  function kapat(o) {
    clearTimeout(o.zaman);
    o.ucuyor = false;
    o.sabit = false;
    ciz(o);
  }

  function hepsiniCiz() {
    gruplar.forEach(function (o) { o.ucuyor = false; o.sabit = false; ciz(o); });
  }

  /* Satırların sayaç toplamı: kanonun sayacı `panel-sayaclari.js`ten sonra okunur. Sayaçsız
     grupta başlığa rozet konmaz; toplam 0 ise rozet gizlenir (satırlardaki 0 gibi). */
  function toplamYaz(o) {
    var rozetler = o.govde.querySelectorAll('.panel-menu-link .sayac');
    var t = o.bas.querySelector('.menu-grup-toplam');
    if (!rozetler.length) { if (t) t.remove(); return; }
    var toplam = 0;
    rozetler.forEach(function (r) { var n = parseInt(r.textContent, 10); if (!isNaN(n)) toplam += n; });
    if (!t) {
      t = document.createElement('span');
      t.className = 'menu-grup-toplam';
      o.bas.insertBefore(t, o.bas.querySelector('.menu-grup-ok'));
    }
    t.textContent = String(toplam);
    t.hidden = toplam === 0;
  }

  function kur() {
    document.querySelectorAll('.panel-menu .menu-grup').forEach(function (grup) {
      var bas = grup.querySelector(':scope > .menu-grup-bas');
      var govde = grup.querySelector(':scope > .menu-grup-govde');
      if (!bas || !govde) return;
      var o = { grup: grup, bas: bas, govde: govde, acik: bas.getAttribute('aria-expanded') === 'true', ucuyor: false, sabit: false, zaman: null, donus: false };
      gruplar.push(o);
      toplamYaz(o);
      new MutationObserver(function () { toplamYaz(o); }).observe(govde, { subtree: true, childList: true, characterData: true });

      bas.addEventListener('click', function () {
        if (kip() === 'dar') { uc(o, true); return; }
        o.acik = !o.acik;
        ciz(o);
        durumuYaz();
        if (o.acik) gorunsun(o);
      });
      /* Dar kip: üzerine gelince açılır. Dokunmada `pointerenter` tıklamadan hemen önce gelir;
         yüzeyi ona bırakmak tıklamayla açıp kapatmak olurdu, bu yüzden yalnız fare ve kalem. */
      grup.addEventListener('pointerenter', function (e) {
        if (kip() !== 'dar' || e.pointerType === 'touch') return;
        uc(o, false);
      });
      grup.addEventListener('pointerleave', function (e) {
        if (kip() !== 'dar' || e.pointerType === 'touch' || o.sabit) return;
        clearTimeout(o.zaman);
        o.zaman = setTimeout(function () { kapat(o); }, KAPANMA_GECIKMESI);
      });
      bas.addEventListener('focus', function () {
        if (kip() === 'dar' && !o.donus) uc(o, false);
        o.donus = false;
      });
      grup.addEventListener('focusout', function (e) {
        if (kip() === 'dar' && o.ucuyor && !grup.contains(e.relatedTarget)) kapat(o);
      });
      /* Escape yüzeyi kapatır ve odağı başlığa döndürür; dönüş odağı yüzeyi yeniden açmaz. */
      grup.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape' || kip() !== 'dar' || !o.ucuyor) return;
        kapat(o);
        if (document.activeElement !== bas) { o.donus = true; bas.focus({ preventScroll: true }); }
      });
      ciz(o);
      /* Aktif satırı görünür alana getirmek `menu-konum.js`in işi: ilk boyamadan önce. Burada
         (`DOMContentLoaded`) kaydırmak menüyü çizildikten sonra zıplatıyordu (B-3, ölçüldü). */
    });
    if (!gruplar.length) return;
    durumuYaz();

    document.addEventListener('click', function (e) {
      gruplar.forEach(function (o) { if (o.ucuyor && !o.grup.contains(e.target)) kapat(o); });
    });
    /* Menü kayarsa ya da pencere değişirse başlık yerinden oynar; yüzey kapanır. */
    var govde = document.querySelector('.panel-menu-govde');
    if (govde) govde.addEventListener('scroll', function () { gruplar.forEach(function (o) { if (o.ucuyor) kapat(o); }); }, { passive: true });
    window.addEventListener('resize', function () { gruplar.forEach(function (o) { if (o.ucuyor) kapat(o); }); });
    /* Kip değişimi: kitin çentiği `panel-katli`yi çevirir, pencere 1100'ü geçer. */
    new MutationObserver(hepsiniCiz).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    if (CEKMECE.addEventListener) CEKMECE.addEventListener('change', hepsiniCiz);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur);
  else kur();
})();
