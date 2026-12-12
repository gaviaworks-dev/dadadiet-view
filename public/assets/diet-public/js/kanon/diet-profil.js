/* ══════════════════════════════════════════════════════════════════════
   DadaDiet · PROFİL MODÜL EKRANLARI — sekme sürücüsü ve pano eylemleri
   ----------------------------------------------------------------------
   KURULUM BAYRAĞI SORUSU (kanon dersi, 2026-09-03): kabuğun kendi sekme
   sürücüsü `#hsRay` + `.hesap-bolme[role="tabpanel"]` çiftine bakıyor ve
   ilk satırında `if(!ray) return;` diyor. Bu hat O ADLARI KULLANMAZ —
   modül kipi `nav[data-sekme-grup]` + `.fit-pane[data-pane]`. İki sürücü
   aynı düğmeye hiç dokunmuyor; "çift anahtar" tuzağı doğmuyor.

   🔴 SINIF İLE ARIA BİRLİKTE güncellenir (erişilebilirlik tabanı) ve
      gizleme `hidden` NİTELİĞİYLE yapılır — kanonun `[hidden]` kuralı
      dosya sonunda TEK YETKİLİ, ikinci bir gizleme kuralı yazılmaz.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var raylar = [].slice.call(document.querySelectorAll('nav[data-sekme-grup]'));
  if (!raylar.length) return;

  raylar.forEach(function (ray) {
    var sekmeler = [].slice.call(ray.querySelectorAll('.sekme[role="tab"]'));
    var panolar = sekmeler.map(function (s) {
      return document.getElementById(s.getAttribute('aria-controls'));
    });

    function ac(i, odakla) {
      if (i < 0 || i >= sekmeler.length) return;
      sekmeler.forEach(function (s, k) {
        var etkin = k === i;
        s.classList.toggle('aktif', etkin);
        s.setAttribute('aria-selected', etkin ? 'true' : 'false');
        s.tabIndex = etkin ? 0 : -1;
      });
      panolar.forEach(function (p, k) { if (p) p.hidden = k !== i; });
      if (odakla) sekmeler[i].focus();
    }

    function indeks(ad) {
      for (var i = 0; i < sekmeler.length; i++) {
        if (sekmeler[i].getAttribute('data-tab') === ad) return i;
      }
      return -1;
    }

    sekmeler.forEach(function (s, i) {
      s.addEventListener('click', function () {
        ac(i, false);
        try { history.replaceState(null, '', '#' + s.getAttribute('data-tab')); } catch (_) {}
      });
      s.addEventListener('keydown', function (e) {
        var k = e.key, y = -1, n = sekmeler.length;
        if (k === 'ArrowRight' || k === 'ArrowDown') y = (i + 1) % n;
        else if (k === 'ArrowLeft' || k === 'ArrowUp') y = (i - 1 + n) % n;
        else if (k === 'Home') y = 0;
        else if (k === 'End') y = n - 1;
        if (y < 0) return;
        e.preventDefault();
        ac(y, true);
        try { history.replaceState(null, '', '#' + sekmeler[y].getAttribute('data-tab')); } catch (_) {}
      });
    });

    /* Pano içinden sekmeye gönderen bağlantılar — "Alternatife geç" gibi.
       Kendi rayına ait olmayan adı görmezden gelir; iki ray aynı sayfada
       yaşayabilsin diye indeks HER RAYDA ayrı çözülür. */
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('[data-sekme-git]');
      if (!a) return;
      var i = indeks(a.getAttribute('data-sekme-git'));
      if (i < 0) return;
      e.preventDefault();
      ac(i, false);
      ray.scrollIntoView({ block: 'start' });
      try { history.replaceState(null, '', '#' + a.getAttribute('data-sekme-git')); } catch (_) {}
    });

    var basAd = (location.hash || '').replace(/^#/, '');
    var bas = basAd ? indeks(basAd) : -1;
    ac(bas < 0 ? 0 : bas, false);
  });

  /* ── AÇILIR KART — "Diyetisyene not gönder" ve kardeşleri ────────────
     Kart markup'ta DURUYOR ve `hidden`; düğme yalnız niteliği kaldırır.
     Markup'ı JS'in basması hâlinde kanonun kuralları ilk boyamada
     eşleşmez (kaynakta ölçülmüş kip). */
  function kartKip(acAd, kapatAd, kartId) {
    var kart = document.getElementById(kartId);
    if (!kart) return;
    document.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[' + acAd + ']')) {
        kart.hidden = false;
        var ilk = kart.querySelector('select, textarea, input');
        if (ilk) ilk.focus();
        kart.scrollIntoView({ block: 'nearest' });
      } else if (e.target.closest && e.target.closest('[' + kapatAd + ']')) {
        kart.hidden = true;
      }
    });
  }
  kartKip('data-not-ac', 'data-not-kapat', 'bpNot');
  kartKip('data-olcum-ac', 'data-olcum-kapat', 'sdOlcumForm');
  kartKip('data-belge-ac', 'data-belge-kapat', 'sdBelgeForm');
  kartKip('data-izin-ac', 'data-izin-kapat', 'viIzinForm');
  kartKip('data-randevu-ac', 'data-randevu-kapat', 'dyRandevuForm');
  kartKip('data-kayit-ac', 'data-kayit-kapat', 'gtKayitForm');

  /* ── SU TAKİBİ — bardak sayacı ──────────────────────────────────────
     Hedef ve alınan miktar markup'ta yazılı; betik yalnız artırıp azaltır
     ve §46 ölçerini günceller. Değer uydurmaz, markup'takini okur. */
  var suKap = document.getElementById('gtSu');
  if (suKap) {
    var olcer = suKap.querySelector('.olcer > span');
    var sayiEl = suKap.querySelector('[data-su-sayi]');
    var toplamEl = suKap.querySelector('[data-su-toplam]');
    var hedef = parseInt(suKap.getAttribute('data-hedef'), 10) || 10;
    var ml = parseInt(suKap.getAttribute('data-bardak-ml'), 10) || 250;
    function tazele(n) {
      var yuzde = Math.min(100, Math.round((n / hedef) * 100));
      if (olcer) olcer.style.width = yuzde + '%';
      if (sayiEl) sayiEl.textContent = n + ' / ' + hedef;
      if (toplamEl) toplamEl.textContent = ((n * ml) / 1000).toFixed(2).replace('.', ',') + ' L';
      var o = suKap.querySelector('.olcer');
      if (o) o.setAttribute('aria-label', 'Su hedefi: yüzde ' + yuzde);
      [].forEach.call(suKap.querySelectorAll('[data-bardak]'), function (b, i) {
        b.classList.toggle('aktif', i < n);
        b.setAttribute('aria-pressed', i < n ? 'true' : 'false');
      });
    }
    suKap.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-bardak]');
      if (b) {
        var i = parseInt(b.getAttribute('data-bardak'), 10);
        var suan = suKap.querySelectorAll('[data-bardak].aktif').length;
        tazele(i + 1 === suan ? i : i + 1);
        return;
      }
      if (e.target.closest && e.target.closest('[data-su-ekle]')) {
        tazele(Math.min(hedef, suKap.querySelectorAll('[data-bardak].aktif').length + 1));
      }
    });
    tazele(suKap.querySelectorAll('[data-bardak].aktif').length);
  }
})();
