/* kaynak: DadaGastro@905288b7b2:public/f5/yonetim-reklam-kreatif-form.js · uyarlama: birebir */
/* F5 · A5 · YÜKLEYİCİ — asıl sürücü `public/f5/a5-panel.js`.
   `App\Http\Middleware\KabukKimligi::ekranBetigi()` yalnız `public/f4/`e ve
   yalnız ROTA ADINDAN türeyen ada bakıyor (`yonetim.yasal` → yonetim-yasal.js).
   Brifim betiklerimi `public/f5/a5-*.js` diye tanımlıyor; ikisi ancak böyle
   buluşuyor. `lead'e istek:` `ekranBetigi()` `f5/`e de baksın — o gün bu 19
   yükleyici silinir. Sürücü tek dosya; 19 kopya, 19 ayrı bozulma demekti. */
(function () {
  if (window.__a5PanelYuklendi) return;
  window.__a5PanelYuklendi = true;
  var s = document.createElement('script');
  s.src = '/dadadiet-view/f5/a5-panel.js';
  s.defer = true;
  document.head.appendChild(s);
})();

/* Faz 5b · kreatif formu sürücüsü (N8): kayıt bildirimi (tost); "Düğme ve hedef" seçicileri seçilen markaya, görsel
   türüne ve düğmeye göre kurulur (kural `CtaHedefi`, veri panonun `data-kr-kural` · `data-kr-markalar`); seçki ve tarif
   seçicisi yalnız kendi hedefinde görünür ve gönderilir; rezervasyon listesi seçilen kampanya ve alanınkiler.
   Sunucu aynı kuralı kayıtta yeniden denetler; betik yalnız seçenekleri kurar. */
(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', function () {
    var form = document.getElementById('krForm');
    if (!form) return;
    var bildirim = form.getAttribute('data-bildirim');
    if (bildirim && typeof window.DM_TOAST === 'function') window.DM_TOAST(bildirim, form.getAttribute('data-bildirim-tur') || 'basarili');
    var ogeler = {};
    ['krVeren', 'krGorselTuru', 'krCtaTur', 'krCtaHedef', 'krCtaSecki', 'krCtaTarif', 'krZemin', 'krKampanya', 'krAlan', 'krRezervasyon', 'krP-cta']
      .forEach(function (id) { ogeler[id] = document.getElementById(id); });
    var pano = ogeler['krP-cta'], veren = ogeler.krVeren, tur = ogeler.krCtaTur, hedef = ogeler.krCtaHedef;
    var yeniKayit = !form.querySelector('input[name=id]');
    var zeminDokunuldu = false;

    function rezervasyonlariKur() {
      var liste = ogeler.krRezervasyon;
      if (!liste) return;
      var dolu = false;
      Array.prototype.forEach.call(liste.options, function (o) {
        if (!o.value) return;
        var esli = o.getAttribute('data-kampanya') === ogeler.krKampanya.value && o.getAttribute('data-alan') === ogeler.krAlan.value;
        if (!esli && o.selected) liste.value = '';
        o.hidden = !esli;
        o.disabled = !esli;
        dolu = dolu || esli;
      });
      var yardim = form.querySelector('[data-kr-rz-yardim]');
      if (yardim) yardim.textContent = yardim.getAttribute(dolu ? 'data-dolu' : 'data-bos');
    }
    if (ogeler.krKampanya) ogeler.krKampanya.addEventListener('change', rezervasyonlariKur);
    if (ogeler.krAlan) ogeler.krAlan.addEventListener('change', rezervasyonlariKur);
    /* 7f-kopuk K-68: seçilen alanın istediği dosya ölçüsü (seçeneğin `data-olcu`su, `AlanOlcusu::metin`) alanın ve Görsel
       sekmesinin altında; kayıt reddi beklenmez. */
    function olcuyuYaz() {
      var o = ogeler.krAlan && ogeler.krAlan.options[ogeler.krAlan.selectedIndex];
      var metin = (o && o.getAttribute('data-olcu')) || '';
      Array.prototype.forEach.call(form.querySelectorAll('[data-kr-olcu]'), function (k) { k.textContent = metin; });
    }
    if (ogeler.krAlan) ogeler.krAlan.addEventListener('change', olcuyuYaz);
    /* Mega menü hücresi (N9) yalnız `menu.kategori-hucresi` alanında görünür ve gönderilir. */
    var hucre = form.querySelector('[data-kr-menu-hucresi]');
    if (hucre && ogeler.krAlan) ogeler.krAlan.addEventListener('change', function () {
      var acik = ogeler.krAlan.value === hucre.getAttribute('data-kr-menu-hucresi');
      hucre.hidden = !acik;
      hucre.querySelector('select').disabled = !acik;
    });
    /* Konum bölümü (plan §9.2): başlık seçilen alanın yüzeyini söyler; fırın kutusunda tarif ID yok (gizli ve gönderilmez). */
    var konumBaslik = form.querySelector('[data-kr-konum-baslik]'), fotoTarif = form.querySelector('[data-kr-foto-tarif]');
    if (konumBaslik && ogeler.krAlan) ogeler.krAlan.addEventListener('change', function () {
      var firin = ogeler.krAlan.value !== '' && ogeler.krAlan.value === konumBaslik.getAttribute('data-kr-konum-baslik');
      konumBaslik.textContent = konumBaslik.getAttribute(firin ? 'data-firin' : 'data-foto');
      if (fotoTarif) {
        fotoTarif.hidden = firin;
        fotoTarif.querySelector('input').disabled = firin;
      }
    });

    if (!pano || !veren || !tur || !hedef) return;
    var kural = JSON.parse(pano.getAttribute('data-kr-kural') || '{}');
    var markalar = JSON.parse(pano.getAttribute('data-kr-markalar') || '{}');

    function marka() {
      return markalar[veren.value] || { tur: null, secki: [], tarif: [], profil: false, zemin: false };
    }
    function secenekler(secici, ciftler, secili) {
      secici.textContent = '';
      ciftler.forEach(function (c) { secici.add(new Option(c[1], c[0], false, c[0] === secili)); });
    }
    function varMi(m, h) {
      return h === 'secki' ? m.secki.length > 0 : h === 'profil' ? m.profil : h === 'tarif' ? m.tarif.length > 0 : true;
    }
    function kimlikGoster() {
      [['secki', ogeler.krCtaSecki], ['tarif', ogeler.krCtaTarif]].forEach(function (c) {
        if (!c[1]) return;
        var acik = hedef.value === c[0];
        c[1].closest('[data-kr-hedef]').hidden = !acik;
        c[1].disabled = !acik;
      });
    }
    /* Düğme değişince hedef düğmenin varsayılanına döner (Keşfet: seçki → profil → dış, ilk canlı olan); düğme aynı
       kaldıysa seçili hedef hâlâ seçilebiliyorsa korunur. */
    var sonTur = tur.value;
    function hedefleriKur() {
      var m = marka(), onceki = tur.value === sonTur ? hedef.value : null;
      /* Kanal markasının Keşfet'i yalnız seçkiye gider (CtaHedefi::hedefler, Beyar 2 Eki). */
      var kaynak = (m.tur === 'kanal' && tur.value === 'kesfet') ? (kural.kanalKesfet || ['secki']) : (kural.tureGore[tur.value] || ['dis']);
      var liste = kaynak.filter(function (h) { return varMi(m, h); });
      secenekler(hedef, liste.map(function (h) { return [h, kural.hedefler[h]]; }), liste.indexOf(onceki) >= 0 ? onceki : liste[0]);
      sonTur = tur.value;
      kimlikGoster();
    }
    function turleriKur() {
      var m = marka(), onceki = tur.value;
      var beklenen = m.tur === 'kanal' ? 'siparis' : (ogeler.krGorselTuru && ogeler.krGorselTuru.value === 'urun' ? 'incele' : 'kesfet');
      var liste = [beklenen];
      if (m.tur === 'kanal' && m.secki.length) liste.push('kesfet');
      if (m.secki.length || m.tarif.length) liste.push('tarif');
      secenekler(tur, liste.map(function (t) { return [t, kural.turler[t]]; }), liste.indexOf(onceki) >= 0 ? onceki : beklenen);
      hedefleriKur();
    }
    function markaDegisti() {
      var m = marka();
      if (ogeler.krCtaSecki) secenekler(ogeler.krCtaSecki, m.secki, ogeler.krCtaSecki.value);
      if (ogeler.krCtaTarif) secenekler(ogeler.krCtaTarif, m.tarif, ogeler.krCtaTarif.value);
      var yardim = pano.querySelector('[data-kr-zemin-yardim]');
      if (yardim) yardim.textContent = yardim.getAttribute(m.zemin ? 'data-var' : 'data-yok');
      if (yeniKayit && !zeminDokunuldu && ogeler.krZemin) ogeler.krZemin.checked = m.zemin;
      turleriKur();
    }
    veren.addEventListener('change', markaDegisti);
    if (ogeler.krGorselTuru) ogeler.krGorselTuru.addEventListener('change', turleriKur);
    if (ogeler.krZemin) ogeler.krZemin.addEventListener('change', function () { zeminDokunuldu = true; });
    tur.addEventListener('change', hedefleriKur);
    hedef.addEventListener('change', kimlikGoster);
  });
})();
