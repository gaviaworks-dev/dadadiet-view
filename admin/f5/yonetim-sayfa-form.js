/* kaynak: DadaGastro@f38af276fe:public/f5/yonetim-sayfa-form.js · uyarlama: A1 ortak sürücü yüklemesi ve kayıt bildirimi yok (D'de kayıt listeye döner, KayitDonusu); seçici `form[data-sayfa-form]`; açık sekme iki gizli alana (ana sekme + şemanın açık bölümü); açılmayan sekme bloğu aynen */
/**
 * admin-sayfa-form — Sayfalar & SEO formunun sürücüsü (M01).
 *
 * 1 · TEK DİL DURUMU. Kanon kiti (K12) her sekme panosuna AYRI bir dil rayı kurar ve her rayın kendi dil durumu
 *     vardır: bir panoda İngilizceye geçip ötekine dönen kullanıcı Türkçe görürdü. Bir rayda dil seçilince öteki
 *     rayların aynı sekmesi TIKLANIR — geçişi kitin kendi yolu yapar, burada yalnız yayılır.
 * 2 · KAYDETTEN DÖNÜŞ. Açık ana sekme (İçerik · Gövde blokları · SEO), şemalı sayfanın açık bölümü ve dil gizli
 *     alanlara yazılır; doğrulama hatasından dönüşte sunucu aynı sekmeleri açar, dil burada geri seçilir.
 * 3 · GÖNDERİMDE SON DEĞER. TinyMCE textarea'yı ancak `save` ile günceller; gönderimde her görünen alanın değeri
 *     panosunun o anki dilinin deposuna yazılır.
 * 4 · AÇILMAYAN SEKME. `aria-disabled` taşıyan sekme seçilmez (panel.js `aria-disabled`a bakmaz).
 */
(function () {
  'use strict';
  var form = document.querySelector('form[data-sayfa-form]');
  if (!form) return;
  var sekmeAlani = form.querySelector('[data-sayfa-sekme]');
  var bolumAlani = form.querySelector('[data-sayfa-bolum]');
  var dilAlani = form.querySelector('[data-sayfa-dil]');
  var yayiliyor = false;

  function raylar() { return [].slice.call(form.querySelectorAll('.dil-sekmeler')); }

  function editor(el) {
    return window.tinymce && window.tinymce.get && el.id ? window.tinymce.get(el.id) : null;
  }

  /* 1 · bir rayda seçilen dil ötekilere yayılır */
  form.addEventListener('click', function (e) {
    var sekme = e.target.closest ? e.target.closest('[data-dil-sekme]') : null;
    if (!sekme || yayiliyor) return;
    var kod = sekme.getAttribute('data-dil-sekme');
    yayiliyor = true;
    try {
      raylar().forEach(function (ray) {
        if (ray.contains(sekme)) return;
        var es = ray.querySelector('[data-dil-sekme="' + kod + '"]');
        if (es && es.getAttribute('aria-selected') !== 'true') es.click();
      });
    } finally {
      yayiliyor = false;
    }
    if (dilAlani) dilAlani.value = kod;
  });

  /* 2 · açık sekme — tıklama da ok tuşları da `aria-selected`i değiştirir */
  function sekmeyiYaz() {
    var ana = form.querySelector('.kart.panel > .form-bolum [role="tab"][aria-selected="true"]');
    if (sekmeAlani && ana) sekmeAlani.value = ana.getAttribute('data-sekme') || 'icerik';
    var bolum = form.querySelector('#hk-pano-icerik [role="tab"][aria-selected="true"]');
    if (bolumAlani && bolum) bolumAlani.value = bolum.getAttribute('data-sekme') || '';
  }
  form.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[role="tab"]')) setTimeout(sekmeyiYaz, 0);
  });
  form.addEventListener('keyup', function (e) {
    if (e.target.closest && e.target.closest('[role="tablist"]')) setTimeout(sekmeyiYaz, 0);
  });

  /* 3 · gönderimde görünen değer panosunun dilinin deposuna */
  form.addEventListener('submit', function () {
    try { if (window.tinymce && window.tinymce.triggerSave) window.tinymce.triggerSave(); } catch (h) { /* editör yok */ }
    [].forEach.call(form.querySelectorAll('[data-dil][data-dil-ad]'), function (el) {
      var grup = el.closest('[data-dil-kuruldu="1"]');
      var kod = grup && grup.getAttribute('data-dil-aktif');
      if (!kod) return;
      var kap = el.closest('.alan') || el.parentNode;
      var depo = kap.querySelector('input[type="hidden"][data-dil-depo="' + kod + '"][data-dil-ad="' + el.getAttribute('data-dil-ad') + '"]');
      var ed = editor(el);
      if (depo) depo.value = ed ? ed.getContent() : el.value;
    });
  }, true);

  /* 4 · açılmayan sekme seçilmez */
  form.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[role="tab"][aria-disabled="true"]')) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);

  document.addEventListener('DOMContentLoaded', function () {
    /* 2 · dönüşte dil geri seçilir — ilk rayın sekmesi tıklanır, 1 ötekilere yayar */
    var dil = dilAlani && dilAlani.value;
    var ilk = raylar()[0];
    var hedef = dil && ilk ? ilk.querySelector('[data-dil-sekme="' + dil + '"]') : null;
    if (hedef && hedef.getAttribute('aria-selected') !== 'true') hedef.click();
    sekmeyiYaz();
  });
}());
