/* kaynak: DadaGastro@905288b7b2:public/f5/yonetim-reklam-paket-form.js · uyarlama: birebir */
/* Reklam paketi formu · sayfa sürücüsü — kabuk bu dosyayı ROTA ADINDAN bulur (`yonetim.reklam-paket-form`).
   1 · DİL RAYINA ALMANCA. Paketin adı TR/EN/DE'dir (KARARLAR E6: DE yalnız panelde). Kitin dil rayı listeyi `window.DM_DILLER`den
       kurar; atama anında listeye DE eklenir (alan formunun kalıbı, `yonetim-reklam-alan-form.js` §1).
   2 · KAYIT BİLDİRİMİ. Formun `data-bildirim`i kitin bildiriminde; türü `data-bildirim-tur`da (karar 63).
   3 · TÜRE GÖRE ALANLAR. Kalemin türü değişince yalnız o türün alanları görünür (`data-pk-tur`: alan · icerik · hizmet =
       içerik üretimi ve dönem sonu raporu); kanal ücreti bölümü yalnız kanal setinde. Sunucu anlamsız alanları zaten yok sayar. */
(function () {
  // Y-35 (yön.): ad beş dilde — panelde açık olmayan dil de rayda (DE, ES, RU).
  var EK = [
    { kod: 'de', ad: 'Almanca', varsayilan: false, yedek: false },
    { kod: 'es', ad: 'İspanyolca', varsayilan: false, yedek: false },
    { kod: 'ru', ad: 'Rusça', varsayilan: false, yedek: false }
  ];
  function ekle(liste) {
    if (!Array.isArray(liste)) return liste;
    return liste.concat(EK.filter(function (e) { return !liste.some(function (d) { return d && d.kod === e.kod; }); }));
  }
  var liste = ekle(window.DM_DILLER);
  try {
    Object.defineProperty(window, 'DM_DILLER', {
      configurable: true,
      enumerable: true,
      get: function () { return liste; },
      set: function (yeni) { liste = ekle(yeni); }
    });
  } catch (e) { /* tanımlanamazsa ray TR/EN kalır; DE deposu sunucudan gelir ve kayıtta silinmez */ }
})();

(function () {
  function oge(secim) {
    var kap = secim.closest('[data-tekrarli-oge]');
    if (!kap) return;
    var tur = secim.value;
    kap.querySelectorAll('[data-pk-tur]').forEach(function (el) {
      var t = el.getAttribute('data-pk-tur');
      el.hidden = !(t === tur || (t === 'hizmet' && (tur === 'icerik' || tur === 'rapor')));
    });
  }
  function hepsi() {
    document.querySelectorAll('#pkForm [data-pk="tur"]').forEach(oge);
    var set = document.querySelector('#pkForm [data-pk="set"]');
    var kanal = document.querySelector('#pkForm [data-pk-kanal]');
    if (set && kanal) kanal.hidden = set.value !== 'kanal';
  }

  document.addEventListener('DOMContentLoaded', function () {
    var form = document.getElementById('pkForm');
    var bildirim = form && form.getAttribute('data-bildirim');
    if (bildirim && typeof window.DM_TOAST === 'function') {
      window.DM_TOAST(bildirim, form.getAttribute('data-bildirim-tur') || 'basarili');
    }
    hepsi();
  });
  document.addEventListener('change', function (e) {
    if (e.target && e.target.matches && e.target.matches('#pkForm [data-pk]')) hepsi();
  });
  // "+ Ekle" yeni öğeyi şablondan kurar; kurulduktan sonra türüne göre alanları gizle.
  document.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('#pkForm')) setTimeout(hepsi, 0);
  });
})();

/* 4 · SİLME (Y-35). `data-paket-sil="<uç>"` kitin onay penceresini (`DM_ONAY`) açar; "Sil" denirse uca gerçek bir form gider
   (POST + `_method=DELETE`, jeton `dada-kimlik`ten) — alan formunun kalıbı (`yonetim-reklam-alan-form.js` §3). */
document.addEventListener('click', function (e) {
  var dugme = e.target && e.target.closest && e.target.closest('[data-paket-sil]');
  if (!dugme || typeof window.DM_ONAY !== 'function') return;
  e.preventDefault();
  window.DM_ONAY('Emin misin?', dugme.getAttribute('data-paket-onay') || '', 'Sil', function (evet) {
    if (!evet) return;
    var meta = document.querySelector('meta[name="dada-kimlik"]');
    var jeton = '';
    try { jeton = (JSON.parse(meta.getAttribute('content')) || {}).csrf || ''; } catch (h) { jeton = ''; }
    var form = document.createElement('form');
    form.method = 'POST';
    form.action = dugme.getAttribute('data-paket-sil');
    form.hidden = true;
    [['_token', jeton], ['_method', 'DELETE']].forEach(function (a) {
      var girdi = document.createElement('input');
      girdi.type = 'hidden';
      girdi.name = a[0];
      girdi.value = a[1];
      form.appendChild(girdi);
    });
    document.body.appendChild(form);
    form.submit();
  });
});
