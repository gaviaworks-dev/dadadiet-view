/* DadaDiet dil menüsü — DadaGastro `public/f7/dil-menusu.js` kanonu (A8, 24 Eki): aynı sunucu seçimi, masaüstü
 * şeridi (`.tb-lang`) ve mobil çekmece (`.drawer-lang`). Açılış olayını capture evresinde sahiplenir; kabuğun eski
 * dil düğmesi betiği (`resources/js/public.js`, `[data-lang-dropdown]`) ikinci kez açıp kapatamaz. localStorage yok.
 *
 * Seçim adresle olur. Sunucu bu betiğin etiketine `data-dil-adresleri='{"tr":"…","en":"…"}'` basar (yalnız bu
 * kullanıcıya açık dillerde bu sayfanın karşılıkları; Gastro'da `<meta name="dada-dil-adresleri">` — Diet'in kabuğu
 * `<body>`de basıldığı için etikette). Hedef dilin adresi varsa oraya gidilir; yoksa seçicide sayfanın kendi
 * `<template data-dil-yok="xx">` notu gösterilir ve hiçbir yere gidilmez (sessizce ana sayfaya ya da Türkçeye atmak
 * yok). Metinlerin hepsi sayfaya basılı; betik metin yazmaz, yalnız basılı notu kopyalar.
 *
 * `data-acik-diller` (taslak dil ziyaretçiden gizli): çekmecedeki seçici o listeye budanır, tek dil kalırsa kaldırılır.
 */
(function () {
  'use strict';
  var betik = document.currentScript;
  var acikDiller = betik && betik.dataset && betik.dataset.acikDiller
    ? betik.dataset.acikDiller.split(',') : null;
  var haritaMetni = betik && betik.dataset ? betik.dataset.dilAdresleri : null;

  function adresler() {
    var ham = haritaMetni;
    if (!ham) {
      var meta = document.querySelector('meta[name="dada-dil-adresleri"]');
      ham = meta ? meta.getAttribute('content') : null;
    }
    if (!ham) return null;
    try {
      var veri = JSON.parse(ham);
      return veri && typeof veri === 'object' && !Array.isArray(veri) ? veri : null;
    } catch (hata) { return null; }
  }

  function buda(kutular) {
    if (!acikDiller) return kutular;
    return kutular.filter(function (kutu) {
      kutu.querySelectorAll('[data-lang]').forEach(function (secim) {
        if (acikDiller.indexOf(secim.dataset.lang) < 0) secim.remove();
      });
      if (kutu.querySelectorAll('[data-lang]').length > 1) return true;
      kutu.remove();
      return false;
    });
  }

  function baglaninca() {
    var kutular = buda(Array.from(document.querySelectorAll('.tb-lang, .drawer-lang')));
    if (!kutular.length) return;
    var aktif = document.querySelector('.tb-lang [data-lang][aria-checked="true"]');
    var kod = aktif ? aktif.dataset.lang : document.documentElement.lang || 'tr';
    function tetik(kutu) { return kutu.querySelector('.tb-lang-btn, .drawer-lang-toggle'); }
    function notuKaldir(kutu) {
      kutu.querySelectorAll('[data-dil-yok-not]').forEach(function (not) { not.remove(); });
    }
    function kapat(kutu) {
      kutu.classList.remove('open');
      notuKaldir(kutu);
      if (tetik(kutu)) tetik(kutu).setAttribute('aria-expanded', 'false');
    }
    function ac(kutu) {
      kutular.forEach(function (diger) { if (diger !== kutu) kapat(diger); });
      kutu.classList.add('open'); tetik(kutu).setAttribute('aria-expanded', 'true');
    }
    /* Hedef dilde bu sayfa yok: basılı notu seçicinin listesinin sonuna koy. */
    function yokNotu(kutu, hedef) {
      notuKaldir(kutu);
      var sablon = document.querySelector('template[data-dil-yok="' + hedef + '"]');
      var liste = kutu.querySelector('.tb-lang-menu, .drawer-lang-list');
      if (!sablon || !liste) return false;
      liste.appendChild(sablon.content.cloneNode(true));
      return true;
    }
    kutular.forEach(function (kutu) {
      kapat(kutu);
      kutu.querySelectorAll('[data-lang]').forEach(function (secim) {
        var secili = secim.dataset.lang === kod;
        secim.setAttribute('aria-checked', String(secili)); secim.classList.toggle('active', secili);
      });
      var mobilKod = kutu.querySelector('.drawer-lang-cur span[lang]');
      if (mobilKod) { mobilKod.textContent = kod.toUpperCase(); mobilKod.lang = kod; }
    });
    document.addEventListener('click', function (olay) {
      /* R15: notun "o dilin ana sayfası" bağı sıradan bağdır — seçici onu yutmaz. */
      if (olay.target.closest && olay.target.closest('[data-dil-anasayfa]')) return;
      var hedef = olay.target.closest('.tb-lang-btn, .drawer-lang-toggle, [data-lang]');
      var kutu = hedef && hedef.closest('.tb-lang, .drawer-lang');
      if (!kutu) { kutular.forEach(kapat); return; }
      olay.preventDefault(); olay.stopImmediatePropagation();
      if (!hedef.hasAttribute('data-lang')) {
        if (kutu.classList.contains('open')) kapat(kutu); else ac(kutu);
        return;
      }
      var dil = hedef.dataset.lang;
      if (hedef.getAttribute('aria-checked') === 'true' || !dil) { kapat(kutu); return; }
      var harita = adresler();
      if (harita) {
        if (typeof harita[dil] === 'string' && harita[dil]) {
          kapat(kutu);
          window.location.assign(harita[dil]);
        } else {
          yokNotu(kutu, dil);
        }
        return;
      }
      kapat(kutu);
      var url = new URL(window.location.href);
      url.searchParams.set('dil', dil);
      window.location.assign(url.toString());
    }, true);
    document.addEventListener('keydown', function (olay) {
      var kutu = olay.target.closest && olay.target.closest('.tb-lang, .drawer-lang');
      if (olay.key === 'Escape') {
        var acik = kutular.find(function (k) { return k.classList.contains('open'); });
        if (acik) { olay.preventDefault(); olay.stopImmediatePropagation(); kapat(acik); tetik(acik).focus(); }
        return;
      }
      if (!kutu || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(olay.key)) return;
      olay.preventDefault(); olay.stopImmediatePropagation(); ac(kutu);
      var secimler = Array.from(kutu.querySelectorAll('[data-lang]'));
      var i = secimler.indexOf(document.activeElement);
      var sira = olay.key === 'Home' ? 0 : olay.key === 'End' ? secimler.length - 1
        : olay.key === 'ArrowDown' ? (i + 1) % secimler.length : (i < 0 ? secimler.length - 1 : (i - 1 + secimler.length) % secimler.length);
      if (secimler[sira]) secimler[sira].focus();
    }, true);
    document.addEventListener('focusin', function (olay) {
      if (!olay.target.closest || !olay.target.closest('.tb-lang, .drawer-lang')) kutular.forEach(kapat);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', baglaninca);
  else baglaninca();
})();
