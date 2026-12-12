/* kaynak: DadaGastro@905288b7b2:public/f5/yonetim-reklam-alan-form.js · uyarlama: birebir */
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

/* Faz 3b C5 · alan formu sürücüsü. Kabuk bu dosyayı `<head>`te `defer` ile yükler: kitten ve `admin-veri.js`ten ÖNCE koşar.
   1 · DİL RAYINA ALMANCA. Görünen ad TR/EN/DE'dir (KARARLAR E6: DE yalnız panelde). Kitin dil rayı listeyi
       `window.DM_DILLER`den kurar; liste kanonun `admin-veri.js`inde TR ve EN olarak atanır ve kanon değişmez. Atama
       anında listeye DE eklenir (özellik erişimcisi; Konumlar formlarının kalıbı, `yonetim-reklam-konum.js` §1).
   2 · KAYIT BİLDİRİMİ. Formun `data-bildirim`i kitin bildiriminde gösterilir; türü denetleyiciden `data-bildirim-tur`da (karar 63).
   3 · SİLME. `data-alan-sil="<uç>"` kitin onay penceresini (`DM_ONAY`) açar; "Sil" denirse uca gerçek bir form gider
       (POST + `_method=DELETE`, jeton `dada-kimlik`ten) ve sunucunun yönlendirmesi izlenir. */
(function () {
  var DE = { kod: 'de', ad: 'Almanca', varsayilan: false, yedek: false };
  function ekle(liste) {
    return Array.isArray(liste) && !liste.some(function (d) { return d && d.kod === 'de'; }) ? liste.concat([DE]) : liste;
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

document.addEventListener('DOMContentLoaded', function () {
  var form = document.getElementById('raForm');
  var bildirim = form && form.getAttribute('data-bildirim');
  if (bildirim && typeof window.DM_TOAST === 'function') {
    window.DM_TOAST(bildirim, form.getAttribute('data-bildirim-tur') || 'basarili');
  }
});

document.addEventListener('click', function (e) {
  var dugme = e.target && e.target.closest && e.target.closest('[data-alan-sil]');
  if (!dugme || typeof window.DM_ONAY !== 'function') return;
  e.preventDefault();
  window.DM_ONAY('Emin misin?', dugme.getAttribute('data-alan-onay') || '', 'Sil', function (evet) {
    if (!evet) return;
    var meta = document.querySelector('meta[name="dada-kimlik"]');
    var jeton = '';
    try { jeton = (JSON.parse(meta.getAttribute('content')) || {}).csrf || ''; } catch (h) { jeton = ''; }
    var form = document.createElement('form');
    form.method = 'POST';
    form.action = dugme.getAttribute('data-alan-sil');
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
