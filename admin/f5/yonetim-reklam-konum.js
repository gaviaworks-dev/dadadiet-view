/* kaynak: DadaGastro@905288b7b2:public/f5/yonetim-reklam-konum.js · uyarlama: birebir */
/**
 * Reklam · Konumlar ekranlarının sürücüsü (liste, ülke ve şehir formları).
 * `<head>`te `defer` ile yüklenir: kitten ve `admin-veri.js`ten ÖNCE koşar.
 *
 * 1 · DİL RAYINA ALMANCA. Konum adları TR/EN/DE'dir (KARARLAR E6: panelde DE çevirisi var, sitenin
 *     dil seçicisine DE eklenmez). Kitin dil rayı listeyi `window.DM_DILLER`den kurar; o liste
 *     kanonun `admin-veri.js`inde TR ve EN olarak ATANIR ve kanon değişmez. Bu yüzden atama anında
 *     listeye DE eklenir (özellik erişimcisi); ray kurulurken okunan liste üç dildir. DE deposu
 *     sunucudan basılır (`ad[de]`), kit var olan depoyu yeniden yaratmaz.
 * 2 · KAYIT BİLDİRİMİ. `data-bildirim` (form ya da liste kabı) kitin bildiriminde gösterilir.
 *     Kit bu betikten sonra koşar; çağrı `DOMContentLoaded`a bağlıdır (o anda `DM_TOAST` vardır).
 * 3 · SİLME. `data-konum-sil="<uç>"` taşıyan düğme kitin onay penceresini (`DM_ONAY`) açar; "Sil"
 *     denirse uca gerçek bir form gönderilir (POST + `_method=DELETE`, jeton `dada-kimlik`ten) ve
 *     sunucunun yönlendirmesi izlenir. Sayfada ayrı bir silme formu yoktur: ana formun dışında adlı
 *     denetim bırakmaz.
 * ⚠ Herkese açık dosya: yönetim ucu yazılmaz, adresler ve metinler markup'tan okunur.
 */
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
  var kap = document.querySelector('[data-bildirim]');
  var bildirim = kap && kap.getAttribute('data-bildirim');
  if (bildirim && typeof window.DM_TOAST === 'function') {
    window.DM_TOAST(bildirim, kap.getAttribute('data-bildirim-tur') || 'basarili');
  }
});

document.addEventListener('click', function (e) {
  var dugme = e.target && e.target.closest && e.target.closest('[data-konum-sil]');
  if (!dugme || typeof window.DM_ONAY !== 'function') return;
  e.preventDefault();
  window.DM_ONAY('Emin misin?', dugme.getAttribute('data-konum-onay') || '', 'Sil', function (evet) {
    if (!evet) return;
    var meta = document.querySelector('meta[name="dada-kimlik"]');
    var jeton = '';
    try { jeton = (JSON.parse(meta.getAttribute('content')) || {}).csrf || ''; } catch (h) { jeton = ''; }
    var form = document.createElement('form');
    form.method = 'POST';
    form.action = dugme.getAttribute('data-konum-sil');
    form.hidden = true;
    [['_token', jeton], ['_method', 'DELETE']].forEach(function (a) {
      var girdi = document.createElement('input');
      girdi.type = 'hidden';
      girdi.name = a[0];
      girdi.value = a[1];
      form.appendChild(girdi);
    });
    document.body.appendChild(form);
    dugme.disabled = true;
    form.submit();
  });
});
