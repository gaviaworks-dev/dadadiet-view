/* kaynak: DadaGastro@956acb363b:public/f5/yonetim-raporlar.js · uyarlama: yok */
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

/**
 * RAPORLAR · sunucunun sonucu (log ekranının kalıbı, `yonetim-log.js`). Süzgeçler sunucuda ve
 * adreste; kitin adres okuyucusu (`admin-kit.js` §22) şeritte `data-suzgec` denetimi olmayan her
 * parametreyi (`?aralik=7g`) satır METNİNDE arar, belgedeki ilk tablonun satırlarını gizler, ilk
 * boş durumu kapatır ve bir "…süzgeciyle açıldı" notu düşürür. Bu betik kitten önce koşar:
 * sunucunun bastığı hâli okur, kitin işinden sonra geri koyar.
 */
(function () {
  'use strict';
  var kok = document.querySelector('main.panel-govde');
  if (!kok || !kok.querySelector('[role="tabpanel"]')) return;
  var ilk = [].map.call(kok.querySelectorAll('.bos-durum, .tablo-kap, table.tablo'), function (el) {
    return { el: el, hidden: el.hidden };
  });
  function sunucuHali() {
    document.querySelectorAll('.suzgec-adres-notu, .suzgec-bos-satiri').forEach(function (el) { el.remove(); });
    kok.querySelectorAll('table.tablo tbody tr').forEach(function (tr) { tr.hidden = false; });
    ilk.forEach(function (k) { k.el.hidden = k.hidden; });
  }
  document.addEventListener('DOMContentLoaded', function () { setTimeout(sunucuHali, 0); });
  window.addEventListener('load', sunucuHali);
})();

/**
 * RAPORLAR · süzgeç şeridi (plan §4.4): denetim değişince adres değişir. Denetimler gizli
 * `rpSuzgec` formuna `form=` ile bağlı; adres boş değerler atılarak kurulur. Tarih kutusunda iki
 * gün seçilince aralık "Özel aralık" olur; hazır bir aralık seçilince özel günler düşer.
 */
(function () {
  'use strict';
  function git(form) {
    var q = new URLSearchParams();
    new FormData(form).forEach(function (deger, ad) {
      if (String(deger).trim() !== '') q.append(ad, String(deger).trim());
    });
    if (q.get('aralik') !== 'ozel') { q.delete('bas'); q.delete('bit'); }
    var dize = q.toString();
    window.location.assign(form.getAttribute('action') + (dize ? '?' + dize : ''));
  }
  document.addEventListener('submit', function (e) {
    if (!e.target || e.target.id !== 'rpSuzgec') return;
    e.preventDefault();
    git(e.target);
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    var form = document.getElementById('rpSuzgec');
    if (!form || !t) return;
    if (t.id === 'rpTarih') {
      var fp = t._flatpickr;
      if (!fp || fp.selectedDates.length !== 2) return;
      var iso = function (d) {
        return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
      };
      form.elements.bas.value = iso(fp.selectedDates[0]);
      form.elements.bit.value = iso(fp.selectedDates[1]);
      document.getElementById('rpAralik').value = 'ozel';
      git(form);
      return;
    }
    if (t.form !== form || t.type === 'search') return;
    if (t.id === 'rpAralik' && t.value === 'ozel') {
      var tarih = document.getElementById('rpTarih');
      if (tarih && tarih._flatpickr) tarih._flatpickr.open();
      return;
    }
    git(form);
  });
})();

/* RAPORLAR · "Veriyi yenile"nin sonucu — panel form standardının kayıt bildirimi kalıbı: metin
   formun `data-bildirim`inde gelir. Sürücü kitten önce koşar; `DM_TOAST` `DOMContentLoaded`ta var. */
(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', function () {
    var form = document.getElementById('rpTazele');
    var metin = form && form.getAttribute('data-bildirim');
    if (metin && typeof window.DM_TOAST === 'function') {
      window.DM_TOAST(metin, form.getAttribute('data-bildirim-tur') || 'basarili');
    }
  });
})();

/**
 * RAPORLAR · Anlık yenileme (soru 10, plan §4.3): pano `data-anlik` ucundan `data-anlik-aralik`
 * saniyede bir yenilenir; YALNIZ Anlık sekmesi açıkken (pano başka sekmede basılmaz, sekme bağı
 * sayfayı değiştirir) VE sayfa görünürken (`visibilityState`). Sayfa gizlenince zamanlayıcı
 * silinir, görünür olunca süresi geçtiyse hemen sorar. `data-anlik-hareketsizlik` saniye
 * hareketsizlikte durur ve "Sürdür" çıkar. Sunucu ortak önbellekten okur (GA'ya en çok 120 sn'de bir).
 */
(function () {
  'use strict';
  var pano = document.querySelector('[data-anlik]');
  if (!pano || !window.fetch) return;
  var ek = document.querySelector('[data-anlik-ek]');
  var aralik = (parseInt(pano.getAttribute('data-anlik-aralik'), 10) || 120) * 1000;
  var hareketsizlik = (parseInt(pano.getAttribute('data-anlik-hareketsizlik'), 10) || 1800) * 1000;
  var son = Date.now();
  var hareket = Date.now();
  var zaman = null;
  var durdu = false;
  var sorguda = false;
  function gorunur() { return document.visibilityState === 'visible'; }
  function yaz(metin) {
    var el = pano.querySelector('[data-anlik-yenileme]');
    if (el) el.textContent = metin;
  }
  function kur() {
    clearTimeout(zaman);
    zaman = null;
    if (durdu || !gorunur()) return;
    zaman = setTimeout(cek, Math.max(0, son + aralik - Date.now()));
  }
  function dur() {
    durdu = true;
    clearTimeout(zaman);
    var kutu = pano.querySelector('[data-anlik-durdu]');
    if (kutu) kutu.hidden = false;
    yaz('yenileme durdu.');
  }
  function cek() {
    zaman = null;
    if (durdu || sorguda || !gorunur()) return;
    if (Date.now() - hareket >= hareketsizlik) { dur(); return; }
    sorguda = true;
    fetch(pano.getAttribute('data-anlik'), { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
      .then(function (y) { return y.ok ? y.json() : Promise.reject(y.status); })
      .then(function (j) {
        if (!j || typeof j.html !== 'string') throw new Error('yanıt');
        pano.innerHTML = j.html;
        if (ek && typeof j.ek === 'string') ek.innerHTML = j.ek;
      })
      .catch(function () {
        var s = new Date();
        yaz('yenilenemedi (' + ('0' + s.getHours()).slice(-2) + ':' + ('0' + s.getMinutes()).slice(-2) + '); bir sonraki deneme ' + Math.round(aralik / 60000) + ' dakika sonra.');
      })
      .then(function () { sorguda = false; son = Date.now(); kur(); });
  }
  ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(function (ad) {
    window.addEventListener(ad, function () { hareket = Date.now(); }, { passive: true });
  });
  document.addEventListener('visibilitychange', function () {
    if (gorunur()) kur();
    else { clearTimeout(zaman); zaman = null; }
  });
  pano.addEventListener('click', function (e) {
    var d = e.target && e.target.closest ? e.target.closest('[data-anlik-surdur]') : null;
    if (!d) return;
    durdu = false;
    hareket = Date.now();
    var kutu = pano.querySelector('[data-anlik-durdu]');
    if (kutu) kutu.hidden = true;
    cek();
  });
  kur();
})();

/* RAPORLAR · sütun grafiği (kanon §71 `.grafik-hafta`): çubuğun yüksekliği sunucunun `data-oran`ından
   (kaynağın `v / en büyük × 96` çarpanı). Markup'ta satır içi stil yok; ekip kurallarındaki `data-gorsel` kalıbı. */
(function () {
  'use strict';
  function kur() {
    document.querySelectorAll('.grafik-cubuk[data-oran]').forEach(function (el) {
      el.style.height = el.getAttribute('data-oran') + '%';
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur);
  else kur();
})();

/* RAPORLAR · sayaçların tanım ipucu (plan §4.6): kit balonu her kaydırmada kapatır (`admin-kit.js`,
   `scroll` → gizle). Dar ekranda Tab'la gelinen kart görünür alana kaydırılınca balon hemen kapanıyordu
   (ölçüldü, 390: odağın kaydırdığı 6 kartın 6'sında). Kaydırma durunca klavye odağındaki kart görünür
   alandaysa kitin odak yolu yeniden tetiklenir; balonu yine kit çizer. Dokunmayla odaklanan kartta
   (`:focus-visible` değil) kaydırmadan sonra balon kapalı kalır. */
(function () {
  'use strict';
  var zaman = null;
  window.addEventListener('scroll', function () {
    clearTimeout(zaman);
    zaman = setTimeout(function () {
      var el = document.activeElement;
      if (!el || !el.matches || !el.matches('.kart.kpi[data-ipucu]:focus-visible')) return;
      var r = el.getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= window.innerHeight) return;
      el.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    }, 150);
  }, { capture: true, passive: true });
})();

/**
 * RAPORLAR · "Dışa aktar" penceresi (RAPORLAR-DENETIM A2). Düğme `rpDisaPencere`yi açar; birinci adım rapor
 * türü (kitin seçim kapısının görünüşü, kitin sahte üreticisi değil). Tür seçilince önizleme ucu sorulur
 * (`data-onizleme`, şeridin süzgeçleriyle) ve sunucunun HTML'i ikinci adıma konur: bölümler ve satır
 * sayıları, süzgeç özeti, tarih aralığı, biçim. Tarih değişince önizleme yeniden sorulur (Özel'de seçimler
 * korunur). "İndir" formun gerçek GET gönderimidir: dosya iner, sayfa yerinde kalır; dosya verilemezse sunucu
 * sekmeye bildirimle döner. Özel'de en az bir bölüm seçilmeden "İndir" kapalı. Esc, örtüye tık ve Vazgeç kapatır;
 * odak açan düğmeye döner.
 */
(function () {
  'use strict';
  var pencere = document.getElementById('rpDisaPencere');
  if (!pencere || !window.fetch) return;
  var kutu = pencere.querySelector('.onay-kapi');
  var adim1 = pencere.querySelector('[data-rp-disa-adim="1"]');
  var adim2 = pencere.querySelector('[data-rp-disa-adim="2"]');
  var acan = null;
  var rapor = null;

  function ac(dugme) {
    acan = dugme;
    adim2.hidden = true;
    adim2.innerHTML = '';
    adim1.hidden = false;
    kutu.setAttribute('aria-labelledby', 'rpDisaBas');
    pencere.hidden = false;
    var ilk = adim1.querySelector('.secenek:not(:disabled)');
    if (ilk) ilk.focus();
  }
  function kapat() {
    if (pencere.hidden) return;
    pencere.hidden = true;
    if (acan && document.contains(acan)) acan.focus();
  }
  function birinci() {
    adim2.hidden = true;
    adim1.hidden = false;
    kutu.setAttribute('aria-labelledby', 'rpDisaBas');
    var s = rapor && adim1.querySelector('[data-rp-rapor="' + rapor + '"]');
    if (s) s.focus();
  }
  function sorgu(ek) {
    var q = new URLSearchParams(new FormData(document.getElementById('rpDisaSuzgec')));
    Object.keys(ek).forEach(function (ad) {
      q.delete(ad);
      [].concat(ek[ad]).forEach(function (d) { if (d !== '' && d !== null) q.append(ad, d); });
    });
    return q;
  }
  function onizle(ek) {
    adim2.setAttribute('aria-busy', 'true');
    if (adim2.hidden) {
      adim2.innerHTML = '<h2 id="rpDisaBas2">Önizleme hazırlanıyor…</h2><p>Raporun bölümleri ekranın verisinden sayılıyor.</p>';
      adim1.hidden = true;
      adim2.hidden = false;
      kutu.setAttribute('aria-labelledby', 'rpDisaBas2');
    }
    var q = sorgu(Object.assign({ rapor: rapor }, ek || {}));
    return fetch(pencere.getAttribute('data-onizleme') + '?' + q.toString(), { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
      .then(function (y) { return y.ok ? y.json() : Promise.reject(y.status); })
      .then(function (j) {
        adim2.innerHTML = j.html;
        kutu.setAttribute('aria-labelledby', 'rpDisaBas2');
        durum();
        var bas = adim2.querySelector('#rpDisaBas2');
        if (bas) bas.focus();
      })
      .catch(function (kod) {
        adim2.innerHTML = '<h2 id="rpDisaBas2" tabindex="-1">Önizleme alınamadı</h2><p>Sunucu yanıt vermedi' + (typeof kod === 'number' ? ' (HTTP ' + kod + ')' : '') + '. Yeniden dene ya da Vazgeç.</p>' +
          '<div class="eylem-satiri"><button type="button" class="dugme hayalet" data-rp-disa-geri>Geri</button><button type="button" class="dugme hayalet" data-rp-disa-kapat>Vazgeç</button></div>';
      })
      .then(function () { adim2.removeAttribute('aria-busy'); });
  }
  /* Özel: seçili bölümlerden verisi olan var mı → "İndir" açık mı; basılacak bölüm sayısı → CSV kaç dosya. */
  function durum() {
    var form = adim2.querySelector('[data-rp-disa-form]');
    if (!form || form.getAttribute('data-ozel') !== '1') return;
    var n = 0;
    var veri = 0;
    form.querySelectorAll('[data-rp-bolum]').forEach(function (k) {
      var c = k.querySelector('input[type=checkbox]');
      if (!c || !c.checked) return;
      if (k.getAttribute('data-dolu') === '1') n++;
      if (k.getAttribute('data-veri') === '1') veri++;
    });
    // Seçili bölümlerin hiçbirinde veri yoksa dosya verilmez (uç da reddeder).
    var indir = form.querySelector('[data-rp-disa-indir]');
    if (indir) indir.disabled = veri === 0;
    var not = form.querySelector('[data-rp-csv-notu]');
    if (not) not.textContent = n > 1 ? n + ' dosya, zip olarak' : 'Tek dosya';
  }

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    var d = t.closest('[data-rp-disa-ac]');
    if (d) { e.preventDefault(); ac(d); return; }
    if (pencere.hidden) return;
    if (t === pencere || t.closest('[data-rp-disa-kapat]')) { kapat(); return; }
    if (t.closest('[data-rp-disa-geri]')) { birinci(); return; }
    var s = t.closest('[data-rp-rapor]');
    if (s && !s.disabled) { rapor = s.getAttribute('data-rp-rapor'); onizle(); }
  });
  pencere.addEventListener('change', function (e) {
    var t = e.target;
    if (t.matches('[data-rp-disa-aralik]')) {
      var secili = [].map.call(adim2.querySelectorAll('input[name="bolum[]"]:checked'), function (c) { return c.value; });
      var ek = { aralik: t.value, 'bolum[]': secili };
      if (t.value !== 'ozel') { ek.bas = ''; ek.bit = ''; }
      onizle(ek);
      return;
    }
    if (t.matches('input[name="bolum[]"]')) durum();
  });
  pencere.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form.matches('[data-rp-disa-form]')) return;
    if (form.getAttribute('data-ozel') === '1' && !form.querySelector('input[name="bolum[]"]:checked')) { e.preventDefault(); return; }
    // Gerçek GET gönderimi: dosya iner, sayfa yerinde kalır. Pencere kapanır; bildirim dosyanın hazırlandığını söyler.
    if (typeof window.DM_TOAST === 'function') window.DM_TOAST('Dosya hazırlanıyor; indirme birkaç saniye içinde başlar.', 'basarili');
    setTimeout(kapat, 0);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !pencere.hidden) { e.preventDefault(); kapat(); }
  });
})();
