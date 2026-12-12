/* kaynak: DadaGastro@905288b7b2:public/f5/yonetim-reklam-kampanya-form.js · uyarlama: birebir */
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

/* Faz 4b · kampanya formu sürücüsü: kayıt bildirimi (tost) ve Rezervasyonlar satırlarının canlı çakışma denetimi.
   Satır değiştikçe (gecikmeli) `data-rz-uc`a satırın alanları gider; yanıt (engel, uyarı, tutar, bitiş) satırın
   `[data-rz=denetim]`ine yazılır. Alan değişince "Nerede" seçenekleri, pay ve varsayılan kitle o alana göre kurulur.
   Faz 8 P4b: yeni paket satışı öğesinde paket, konum, süre ya da başlangıç değişince nokta seçicileri `data-ps-uc`dan gelir
   (kayıtlı öğeninkiyle aynı parça) ve öğenin `[data-ps=nokta]` bloklarının yerine, gerekçenin üstüne konur; formdaki seçim
   gider (o dönemde boş kalan korunur). Paket değişince eskisi hemen kalkar; yanıtlar karışırsa son istek kazanır. */
(function () {
  'use strict';
  var TL = new Intl.NumberFormat('tr-TR');
  document.addEventListener('DOMContentLoaded', function () {
    var form = document.getElementById('rkForm');
    if (!form) return;
    var bildirim = form.getAttribute('data-bildirim');
    if (bildirim && window.DM_TOAST) window.DM_TOAST(bildirim, form.getAttribute('data-bildirim-tur') || 'basarili');
    /* 7f-kopuk K-68: tekil alan seçicisinde (bayrak kapalı yüz) seçilen alanın istediği ölçü Künye'de ve Materyal'de yazar. */
    var alanSecici = document.getElementById('rkAlan');
    if (alanSecici) alanSecici.addEventListener('change', function () {
      var o = alanSecici.options[alanSecici.selectedIndex];
      var metin = (o && o.getAttribute('data-olcu')) || '';
      Array.prototype.forEach.call(document.querySelectorAll('[data-rk-olcu]'), function (k) { k.textContent = metin; });
    });
    var uc = form.getAttribute('data-rz-uc');
    var pano = document.getElementById('rf-p4');
    if (!uc || !pano) return;
    var alanlar = JSON.parse(pano.getAttribute('data-rz-alanlar') || '{}');
    var nereler = JSON.parse(pano.getAttribute('data-rz-nereler') || '{}');
    var jeton = (form.querySelector('input[name=_token]') || {}).value;
    var sayaclar = new WeakMap();

    function satirVerisi(oge) {
      var v = { kitle: [] };
      oge.querySelectorAll('[name]').forEach(function (g) {
        var m = /\]\[([a-z_]+)\](\[\])?$/.exec(g.name);
        if (!m || g.disabled) return;
        if (g.type === 'checkbox') {
          if (m[2]) { if (g.checked) v[m[1]].push(g.value); } else if (g.checked) v[m[1]] = '1';
        } else v[m[1]] = g.value;
      });
      return v;
    }
    function yaz(oge, html) { var d = oge.querySelector('[data-rz=denetim]'); if (d) d.innerHTML = html; }
    function kacis(s) { var e = document.createElement('span'); e.textContent = s; return e.innerHTML; }
    function tarih(iso) { return iso ? iso.split('-').reverse().join('.') : ''; }
    /* C-01: Takvim sekmesindeki (kaydedilmemiş) kampanya tarihleri canlı denetime gider; değişince satırlar yeniden denetlenir. */
    function donem() {
      var b = form.querySelector('[name=baslangic_at]'), s = form.querySelector('[name=bitis_at]'), d = {};
      if (b) d.baslangic_at = b.value; if (s) d.bitis_at = s.value;
      return d;
    }
    function sonucuYaz(oge, s) {
      var p = [];
      (s.engeller || []).forEach(function (e) { p.push('<b>Engel:</b> ' + kacis(e.ileti)); });
      (s.uyarilar || []).forEach(function (e) { p.push('<b>Uyarı:</b> ' + kacis(e.ileti)); });
      if (!(s.engeller || []).length) {
        var f = s.fiyat || {};
        var tutar = f.ozel_fiyat_kurus != null ? f.ozel_fiyat_kurus : (f.hesaplanan_fiyat_kurus != null ? f.hesaplanan_fiyat_kurus + (f.munhasirlik_eki_kurus || 0) : null);
        p.push((tutar != null ? 'Tutar ' + TL.format(Math.round(tutar / 100)) + ' TL (KDV hariç)' : 'Liste fiyatı yok (demo özel süre)') + (s.bitis ? ' · bitiş ' + tarih(s.bitis) : ''));
      }
      yaz(oge, '<span>' + p.join('<br>') + '</span>');
    }
    function istek(govde) {
      govde.kampanya_id = form.getAttribute('data-rz-kampanya');
      govde.donem = donem();
      return fetch(uc, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-CSRF-TOKEN': jeton },
        body: JSON.stringify(govde) }).then(function (y) { return y.ok ? y.json() : Promise.reject(y.status); });
    }
    var HATA = '<span>Çakışma denetimi şu an yapılamadı; kayıtta yine denetlenir.</span>';
    function denetle(oge) {
      var satir = satirVerisi(oge);
      if (!satir.alan_id) { yaz(oge, '<span></span>'); return; }
      istek({ satir: satir }).then(function (s) { sonucuYaz(oge, s); }).catch(function () { yaz(oge, HATA); });
    }
    /* Deploy-14 (sim dd2): açılışta ve Takvim tarihleri değişince bütün satırlar TEK istekte (`satirlar` → `sonuclar`, aynı sıra);
       önceden satır başına bir istek gidiyordu (DEMO-01: 12). Uç salt denetimdir (yazmaz, kilit almaz). */
    function hepsiniDenetle() {
      var ogeler = [], satirlar = [];
      pano.querySelectorAll('#rk-rezervasyonlar [data-tekrarli-oge]').forEach(function (oge) {
        var satir = satirVerisi(oge);
        if (!satir.alan_id) { yaz(oge, '<span></span>'); return; }
        ogeler.push(oge); satirlar.push(satir);
      });
      if (!satirlar.length) return;
      istek({ satirlar: satirlar })
        .then(function (y) { (y.sonuclar || []).forEach(function (s, i) { if (ogeler[i]) sonucuYaz(ogeler[i], s); }); })
        .catch(function () { ogeler.forEach(function (oge) { yaz(oge, HATA); }); });
    }
    var donemSayaci = null;
    function gecikmeli(oge) { clearTimeout(sayaclar.get(oge)); sayaclar.set(oge, setTimeout(function () { denetle(oge); }, 300)); }
    function alanDegisti(oge) {
      var a = alanlar[(oge.querySelector('[data-rz=alan]') || {}).value] || null;
      var ne = oge.querySelector('[data-rz=nerede]');
      if (ne) {
        ne.innerHTML = '<option value="">Her yer</option>';
        var liste = a && a.nerede ? (nereler[a.nerede] || {}) : {};
        Object.keys(liste).forEach(function (id) { var o = document.createElement('option'); o.value = id; o.textContent = liste[id]; ne.appendChild(o); });
        ne.disabled = !(a && a.nerede);
      }
      var pay = oge.querySelector('[data-rz=pay]');
      if (pay) Array.prototype.forEach.call(pay.options, function (o) { o.disabled = !!a && a.satis !== 'payli' && o.value !== '100'; if (o.disabled && o.selected) pay.value = '100'; });
      if (a) oge.querySelectorAll('[data-rz=kitle]').forEach(function (k) { k.checked = a.kitle.indexOf(k.value) !== -1; });
    }
    var psUc = form.getAttribute('data-ps-uc');
    var psSira = new WeakMap();
    function psNoktalar(oge) {
      var paket = oge.querySelector('select[id$="-paket"]');
      var sira = (psSira.get(oge) || 0) + 1;
      psSira.set(oge, sira);
      if (!paket || !paket.value) return;
      function deger(ad) { var g = oge.querySelector('[name$="[' + ad + ']"]'); return g ? g.value : ''; }
      var secim = {};
      oge.querySelectorAll('select[name*="[noktalar]"]').forEach(function (s) {
        var m = /\[noktalar\]\[(\d+)\]\[\]$/.exec(s.name);
        if (m && s.value) (secim[m[1]] = secim[m[1]] || []).push(s.value);
      });
      fetch(psUc, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'Accept': 'text/html', 'X-CSRF-TOKEN': jeton },
        body: JSON.stringify({ kampanya_id: form.getAttribute('data-rz-kampanya'), onek: paket.name.replace(/\[paket_id\]$/, ''), kimlik: paket.id.replace(/-paket$/, ''),
          oge: { paket_id: paket.value, konum: deger('konum'), sure_turu: deger('sure_turu'), baslangic: deger('baslangic'), noktalar: secim } }) })
        .then(function (y) { return y.ok ? y.text() : Promise.reject(y.status); })
        .then(function (html) {
          if (psSira.get(oge) !== sira) return;
          var yer = (oge.querySelector('[id$="-gerekce"]') || {}).parentNode;
          if (!yer) return;
          oge.querySelectorAll('[data-ps=nokta]').forEach(function (b) { b.remove(); });
          var t = document.createElement('template');
          t.innerHTML = html;
          yer.parentNode.insertBefore(t.content, yer);
        })
        .catch(function () {});
    }
    pano.addEventListener('change', function (e) {
      var oge = e.target.closest('[data-tekrarli-oge]');
      if (!oge) return;
      if (oge.closest('#rk-paketler')) {
        var kimlik = oge.querySelector('input[name$="[id]"]');
        if (!psUc || !kimlik || kimlik.value !== '' || !e.target.matches('[id$="-paket"], [id$="-konum"], [id$="-sure"], [id$="-bas"]')) return;
        if (e.target.matches('[id$="-paket"]')) oge.querySelectorAll('[data-ps=nokta]').forEach(function (b) { b.remove(); });
        clearTimeout(sayaclar.get(oge));
        sayaclar.set(oge, setTimeout(function () { psNoktalar(oge); }, 300));
        return;
      }
      if (e.target.matches('[data-rz=alan]')) alanDegisti(oge);
      gecikmeli(oge);
    });
    hepsiniDenetle();
    ['baslangic_at', 'bitis_at'].forEach(function (ad) {
      var g = form.querySelector('[name=' + ad + ']');
      if (g) g.addEventListener('change', function () { clearTimeout(donemSayaci); donemSayaci = setTimeout(hepsiniDenetle, 300); });
    });
  });
})();
