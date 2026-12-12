/* eklendi: Y22 (Beyar 12.11, canlı yönetim testi): liste aramaları Enter bekliyordu. Yeni yazıldı (donörde karşılığı yok); kalıp `/dadadiet-view/f5/yonetim-sunucu-liste.js`.
 *
 * YÖNETİM LİSTELERİNDE YAZARKEN ARAMA — bütün yönetim listeleri için TEK sürücü (`layouts.admin`, yalnız `yonetim.*` rotaları).
 *
 * Sunucu listesi (arama kutusunun `name`i var: `q`): yazma durunca (300 ms) aynı adresin arama parametreli hâli arka planda
 * istenir (`X-Canli-Arama: 1`; sunucu `CanliAramaKisiti` ile kısıtlar), gelen sayfadan yalnız veri bölgeleri (satır gövdesi,
 * sayfalama, boş durum, sayaç, `[data-canli-bolge]`) ve gezinme adresleri (süzgeç/sekme `href`/`data-*-git`) yerinde değişir.
 * Arama kutusu, odak ve imleç yerinde kalır. Adres `history` ile eşlenir (geri düğmesi önceki aramaya döner). Eski istek
 * iptal edilir (AbortController), geç gelen yanıt yok sayılır. En az 2 karakter; boş kutu aramayı kaldırır; Enter beklemeden
 * arar (tek karakter de). Sonuç ekran okuyucuya `role=status` ile söylenir; liste bölgesi istek sürerken `aria-busy`.
 * Bölge eşleşmezse ya da istek düşerse sayfa eski yoldan (tam gezinme) açılır — sessiz hata yok.
 *
 * İstemci listesi (kutunun `name`i yok): satırlar yerinde süzülür — yalnız kutunun kendi kartındaki tablo (kitin süzgeci
 * belgedeki İLK tabloya bakıyordu: iki listeli ekranda ikinci kutu birinci tabloyu süzüyordu).
 *
 * Dışarıda: açılır içi arama (`.acilir-arama`), seçim kutuları (`role=combobox`), kendi canlı aramasını yapanlar
 * (`[data-ara-adres]`), başka forma bağlı kutular (`form=`), `data-canli-arama="yok"`.
 */
(function () {
  'use strict';

  if (!document.body || document.body.getAttribute('data-panel') !== 'yonetim') return;

  var GECIKME = 300;
  var EN_AZ = 2;
  var BOLGELER = ['tbody', '.sayfalama', '.sayfalama-bilgi', '.bos-durum', '.suzgec-sayac', '[data-canli-bolge]'];
  var ADRES_ADI = /^(href|action|data-[a-z0-9-]*(git|ara|arama|adres|sayfa))$/;

  function aramaKutusu(el) {
    if (!(el instanceof HTMLInputElement) || el.type !== 'search') return false;
    if (!el.closest('#ana-icerik')) return false;
    if (el.matches('.acilir-arama, [role="combobox"], [form], [data-canli-arama="yok"]')) return false;
    if (el.closest('[data-ara-adres], [role="dialog"]')) return false;
    /* POST formunun içindeki adlı kutu bir form alanıdır (ör. seçim kutusu); adsız kutu formun içindeki listeyi süzer. */
    if (el.name && el.closest('form[method="post"], form[method="POST"]')) return false;

    return true;
  }
  function sunucuKutusu(el) { return !!(el.name || el.getAttribute('data-suzgec') === 'q'); }
  function parametreAdi(el) { return el.name || el.getAttribute('data-suzgec') || 'q'; }

  /* ── Durum bildirimi (ekran okuyucu) ───────────────────────────────────── */
  var durum = document.createElement('div');
  durum.className = 'yalniz-okuyucu';
  durum.id = 'canliAramaDurumu';
  durum.setAttribute('role', 'status');
  durum.setAttribute('aria-live', 'polite');
  durum.setAttribute('aria-atomic', 'true');
  document.body.appendChild(durum);
  function soyle(metin) {
    durum.textContent = '';
    window.setTimeout(function () { durum.textContent = metin; }, 30);
  }

  function hazirla(el) {
    if (el.__canliArama) return;
    el.__canliArama = true;
    var tanim = el.getAttribute('aria-describedby');
    if (!tanim || tanim.split(/\s+/).indexOf(durum.id) === -1) el.setAttribute('aria-describedby', ((tanim || '') + ' ' + durum.id).trim());
    var kart = el.closest('.kart');
    var tablo = kart && kart.querySelector('table');
    if (tablo) {
      if (!tablo.id) tablo.id = 'canliTablo' + Math.random().toString(36).slice(2, 8);
      el.setAttribute('aria-controls', tablo.id);
    }
    if (sunucuKutusu(el)) el.setAttribute('autocomplete', 'off');
  }
  document.querySelectorAll('#ana-icerik input[type="search"]').forEach(function (el) { if (aramaKutusu(el)) hazirla(el); });

  /* ── Adres: Enter'ın gittiği adresin aynısı ─────────────────────────────── */
  function aramaAdresi(el, deger) {
    var ad = parametreAdi(el);
    var u;
    var kalip = el.getAttribute('data-a5-ara');
    if (kalip) {
      u = new URL(kalip.replace('__Q__', encodeURIComponent(deger)), window.location.href);
      if (!deger) u.searchParams.delete(ad);
    } else {
      var kaynak = el.getAttribute('data-en-ara') || el.getAttribute('data-sd-ara');
      var kap = el.closest('[data-ce-arama], [data-medya-arama]');
      var form = el.closest('form[data-ar-arama]');
      if (kaynak) u = new URL(kaynak, window.location.href);
      else if (kap) u = new URL(kap.getAttribute('data-ce-arama') || kap.getAttribute('data-medya-arama'), window.location.href);
      else if (form) {
        u = new URL(form.getAttribute('action') || window.location.href, window.location.href);
        new FormData(form).forEach(function (v, k) { v = String(v).trim(); if (v) u.searchParams.set(k, v); });
      } else u = new URL(window.location.href);
      if (deger) u.searchParams.set(ad, deger); else u.searchParams.delete(ad);
    }
    u.searchParams.delete('sayfa');
    u.searchParams.delete('page');
    u.hash = '';

    return u.pathname + u.search;
  }

  /* ── Yama: gelen sayfanın veri bölgeleri ve gezinme adresleri ───────────── */
  function enDistakiler(kok, secici, haric) {
    return [].filter.call(kok.querySelectorAll(secici), function (el) {
      if (haric && el.contains(haric)) return false;
      var ust = el.parentElement && el.parentElement.closest(BOLGELER.join(','));

      return !ust || !kok.contains(ust);
    });
  }
  function yamala(eski, yeni, kutu) {
    /* Kitin adres notu ve boş satırı sunucu sayfasında yok: sayım bozulmasın. */
    document.querySelectorAll('.suzgec-adres-notu, .suzgec-bos-satiri').forEach(function (el) { el.remove(); });
    var esler = [];
    for (var i = 0; i < BOLGELER.length; i++) {
      var a = enDistakiler(eski, BOLGELER[i], kutu);
      var b = enDistakiler(yeni, BOLGELER[i], null);
      if (a.length !== b.length) return false;
      for (var j = 0; j < a.length; j++) esler.push([a[j], b[j]]);
    }
    /* Gezinme adresleri (süzgeç çipi, sekme, dışa aktar…): sunucu bunları aramayla basar; bölge dışında kalanlar
       öznitelik adına göre sırayla eşlenir (kitin sınıf/metin değişikliği eşlemeyi bozmasın). Sayı tutmayan öznitelik
       ailesine dokunulmaz. Önce eşler toplanır (yeni bölgeler eklenmeden), sonra yazılır. */
    var bolgede = function (el, liste) { return liste.some(function (b) { return b.contains(el); }); };
    var eskiBolgeler = esler.map(function (e) { return e[0]; });
    var yeniBolgeler = esler.map(function (e) { return e[1]; });
    var aile = function (kok, bolgeler) {
      var a = {};
      kok.querySelectorAll('*').forEach(function (el) {
        if (bolgede(el, bolgeler)) return;
        [].forEach.call(el.attributes, function (at) {
          if (ADRES_ADI.test(at.name)) (a[at.name] = a[at.name] || []).push([el, at.value]);
        });
      });

      return a;
    };
    var ea = aile(eski, eskiBolgeler);
    var ya = aile(yeni, yeniBolgeler);
    var yazilacak = [];
    Object.keys(ea).forEach(function (ad) {
      var y = ya[ad];
      if (!y || y.length !== ea[ad].length) return;
      ea[ad].forEach(function (s, k) { if (s[1] !== y[k][1]) yazilacak.push([s[0], ad, y[k][1]]); });
    });
    yazilacak.forEach(function (w) { w[0].setAttribute(w[1], w[2]); });
    esler.forEach(function (e) {
      if (e[0].isEqualNode(e[1])) return;
      e[0].replaceWith(document.importNode(e[1], true));
    });
    /* Boş sonuçta tablo gizlenip açılabilir. */
    var ta = eski.querySelectorAll('table');
    var tb = yeni.querySelectorAll('table');
    if (ta.length === tb.length) [].forEach.call(ta, function (t, k) { t.hidden = tb[k].hidden; });

    return true;
  }
  function sonrasi(kok) {
    document.querySelectorAll('.suzgec-adres-notu, .suzgec-bos-satiri').forEach(function (el) { el.remove(); });
    kok.querySelectorAll('[data-kolon-anahtar]').forEach(function (k) { k.dispatchEvent(new Event('change', { bubbles: true })); });
    kok.querySelectorAll('.liste-onizleme[data-gorsel]').forEach(function (el) {
      var yol = el.getAttribute('data-gorsel');
      if (yol && !el.style.backgroundImage) el.style.backgroundImage = 'url(' + JSON.stringify(yol) + ')';
    });
    document.dispatchEvent(new CustomEvent('yonetim:liste-yenilendi', { detail: { kok: kok } }));
  }
  function sonucMetni(kok, kutu) {
    var kart = (kutu && kutu.closest('.kart')) || kok;
    var bos = [].some.call(kart.querySelectorAll('.bos-durum'), function (el) { return !el.hidden && el.offsetParent !== null; });
    var bilgi = kart.querySelector('.sayfalama-bilgi');
    var satir = kart.querySelector('tbody');
    var n = satir ? [].filter.call(satir.rows, function (tr) { return !tr.hidden && !tr.querySelector('.bos-durum'); }).length : 0;
    if (bos || (satir && n === 0)) return 'Sonuç bulunamadı.';
    if (bilgi && bilgi.textContent.trim()) return bilgi.textContent.trim().replace(/\s+/g, ' ') + '.';

    return n + ' sonuç.';
  }

  /* ── Yedek yol: tam gezinme, odak yeni sayfada geri gelir ────────────────
     Gelen sayfa bu sayfanın iskeletine oturmuyorsa (ör. SSS: aramasız liste konu gruplu sıra kipi, aramalı liste sayfalı) ya da
     istek düşerse sayfa normal yoldan açılır; yazan kişi kutudan düşmesin diye odak ve imleç yeni sayfada aynı kutuya döner. */
  var ODAK = 'yonetim.canliArama.odak';
  function gez(hedef, kutu) {
    try {
      if (kutu) {
        var liste = [].slice.call(document.querySelectorAll('#ana-icerik input[type="search"]'));
        sessionStorage.setItem(ODAK, JSON.stringify({ yol: new URL(hedef, window.location.href).pathname, sira: liste.indexOf(kutu), id: kutu.id || '' }));
      }
    } catch (e) { /* depolama kapalı: odak dönmez, arama yine çalışır */ }
    window.location.assign(hedef);
  }
  try {
    var odak = JSON.parse(sessionStorage.getItem(ODAK) || 'null');
    sessionStorage.removeItem(ODAK);
    if (odak && odak.yol === window.location.pathname) {
      var hedefKutu = (odak.id && document.getElementById(odak.id)) || document.querySelectorAll('#ana-icerik input[type="search"]')[odak.sira];
      if (hedefKutu) {
        var odakla = function () {
          if (document.activeElement === hedefKutu) return;
          hedefKutu.focus();
          var son = hedefKutu.value.length;
          try { hedefKutu.setSelectionRange(son, son); } catch (e) { /* type=search seçim desteklemeyebilir */ }
        };
        odakla();
        /* Kit ve ekran sürücüleri yükleme sonunda odağı başka yere alabilir: kimse almadıysa geri ver. */
        window.addEventListener('load', function () { if (document.activeElement === document.body || !document.activeElement) odakla(); });
      }
    }
  } catch (e) { /* depolama kapalı */ }

  /* ── Sunucu araması ─────────────────────────────────────────────────────── */
  var denetleyici = null;
  var sira = 0;
  var zamanlayici = null;
  var sonYigin = 0;

  function ara(kutu, hemen) {
    var deger = (kutu.value || '').trim();
    var hedef = aramaAdresi(kutu, deger);
    var simdiki = window.location.pathname + window.location.search;
    if (hedef === simdiki) { if (hemen) soyle(sonucMetni(document.getElementById('ana-icerik'), kutu)); return; }
    if (!hemen && deger !== '' && deger.length < EN_AZ) { soyle('Aramak için en az ' + EN_AZ + ' karakter yazın.'); return; }
    getir(hedef, kutu, 'yaz');
  }

  function getir(hedef, kutu, kaynak) {
    if (denetleyici) denetleyici.abort();
    denetleyici = 'AbortController' in window ? new AbortController() : null;
    var no = ++sira;
    var kok = document.getElementById('ana-icerik');
    var bolge = (kutu && kutu.closest('.kart')) || kok;
    bolge.setAttribute('aria-busy', 'true');
    fetch(hedef, {
      credentials: 'same-origin',
      headers: { Accept: 'text/html', 'X-Requested-With': 'XMLHttpRequest', 'X-Canli-Arama': '1' },
      signal: denetleyici ? denetleyici.signal : undefined,
    }).then(function (y) {
      if (y.status === 429) { var e = new Error('kisit'); e.kisit = true; throw e; }
      if (!y.ok) throw new Error(String(y.status));
      /* Sunucu aramayı temizleyip aynı listeye yönlendirebilir (ör. `<` ayıklanır): sonuç o listedir, adres onun adresi.
         Başka yere yönlendirme (oturum düştü → giriş) yedek yola (tam gezinme) düşer. */
      if (y.redirected) {
        var son = new URL(y.url, window.location.href);
        if (son.origin !== window.location.origin || son.pathname !== new URL(hedef, window.location.href).pathname) throw new Error('yonlendi');
        hedef = son.pathname + son.search;
      }

      return y.text();
    }).then(function (html) {
      if (no !== sira) return;
      bolge.removeAttribute('aria-busy');
      var belge = new DOMParser().parseFromString(html, 'text/html');
      var yeni = belge.getElementById('ana-icerik');
      if (!yeni || !yamala(kok, yeni, kutu)) { gez(hedef, kutu); return; }
      if (kaynak === 'yaz') {
        var durumu = { canliArama: true };
        var simdi = Date.now();
        if (history.state && history.state.canliArama && simdi - sonYigin < 2000) history.replaceState(durumu, '', hedef);
        else history.pushState(durumu, '', hedef);
        sonYigin = simdi;
      }
      sonrasi(kok);
      soyle(sonucMetni(kok, kutu));
    }).catch(function (hata) {
      if (hata && hata.name === 'AbortError') return;
      if (no !== sira) return;
      bolge.removeAttribute('aria-busy');
      if (hata && hata.kisit) { soyle('Çok hızlı arama yapıldı; birkaç saniye sonra yeniden deneyin.'); return; }
      gez(hedef, kutu);
    });
  }

  /* ── İstemci süzgeci (adı olmayan kutu) ─────────────────────────────────── */
  var stil = document.createElement('style');
  stil.textContent = '#ana-icerik tr[data-canli-gizli]{display:none!important}';
  document.head.appendChild(stil);
  function yerindeSuz(kutu) {
    var q = (kutu.value || '').trim().toLocaleLowerCase('tr');
    var kart = kutu.closest('.kart') || document;
    var govde = kart.querySelector('table tbody');
    if (!govde) return;
    /* Kendi işaretiyle gizler (`hidden` değil): kitin süzgeç tazelemesi `hidden`ı yeniden yazıyor ve çip süzgeciyle birleşmeli. */
    var n = 0;
    [].forEach.call(govde.rows, function (tr) {
      var uy = !q || (tr.textContent || '').toLocaleLowerCase('tr').indexOf(q) !== -1;
      if (uy) tr.removeAttribute('data-canli-gizli'); else tr.setAttribute('data-canli-gizli', '');
      if (uy && !tr.hidden) n++;
    });
    var sayi = kart.querySelector('.suzgec-sayac b');
    if (sayi) sayi.textContent = String(n);
    soyle(n ? n + ' sonuç.' : 'Sonuç bulunamadı.');
  }

  /* Yakalama evresi, pencere düzeyi: sürücülerin belge düzeyindeki durdurucularından önce koşar. */
  window.addEventListener('input', function (e) {
    var kutu = e.target;
    if (!aramaKutusu(kutu)) return;
    hazirla(kutu);
    e.stopImmediatePropagation();
    if (!sunucuKutusu(kutu)) { yerindeSuz(kutu); return; }
    window.clearTimeout(zamanlayici);
    zamanlayici = window.setTimeout(function () { ara(kutu, false); }, GECIKME);
  }, true);

  window.addEventListener('keydown', function (e) {
    var kutu = e.target;
    if (e.key !== 'Enter' || e.isComposing || !aramaKutusu(kutu)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    window.clearTimeout(zamanlayici);
    if (!sunucuKutusu(kutu)) { yerindeSuz(kutu); return; }
    ara(kutu, true);
  }, true);

  /* Kutunun "×" düğmesi ya da Escape ile boşalan arama hemen kalkar. */
  window.addEventListener('search', function (e) {
    var kutu = e.target;
    if (!aramaKutusu(kutu) || kutu.value) return;
    e.stopImmediatePropagation();
    window.clearTimeout(zamanlayici);
    if (!sunucuKutusu(kutu)) { yerindeSuz(kutu); return; }
    ara(kutu, true);
  }, true);

  /* Geri / ileri: adresteki aramayı kutuya ve listeye geri yükler. */
  window.addEventListener('popstate', function () {
    var kutular = [].filter.call(document.querySelectorAll('#ana-icerik input[type="search"]'), function (el) { return aramaKutusu(el) && sunucuKutusu(el); });
    if (!kutular.length) return;
    var u = new URL(window.location.href);
    var degisti = kutular.filter(function (k) { return (k.value || '').trim() !== (u.searchParams.get(parametreAdi(k)) || ''); });
    if (!degisti.length && !(history.state && history.state.canliArama) && !sonYigin) return;
    kutular.forEach(function (k) { k.value = u.searchParams.get(parametreAdi(k)) || ''; });
    getir(u.pathname + u.search, kutular[0], 'geri');
  });
})();
