/* Revize 25 Eki (Beyar, madde 6) — üye ve public tarih alanları Gastro'nun tarih seçicisinde: flatpickr 4.6.13 (yerel kopya
   `public/vendor/flatpickr/4.6.13`, panelle aynı) ve kanon kitin (`public/kanon/admin-tarih.js`, Gastro ile bayt aynı) seçenekleri:
   sayfa dilinde yerel, açılır ay, oklar, klavyeyle yazılabilir, mobilde yerel seçiciye düşmez, "Bugün · Temizle" ayağı.
   Görünen biçim kitinki: 04.09.2026.
   Kitten tek fark: kit görünen biçimi gönderir (panel uçları onu çözümlüyor); üye/public uçları ISO (`Y-m-d`) bekler, o yüzden
   `altInput` — görünen kutu `d.m.Y`, gönderilen değer ve `id` özgün girdide kalır (sayfa betikleri ISO okur). Etiket görünen
   kutuya bağlanır.
   Doğum yılı (`data-tarih="yil"`): flatpickr'ın yıl kipi yok; aynı takvim kutusunun görünüşünde (flatpickr sınıfları) on iki
   yıllık ızgara — yalnız yıl seçilir, klavyeyle de yazılabilir.
   Saat (Beyar 11.11, d7-saat-secici): `type="time"` ve `data-tarih="saat"` alanları kitin saat seçicisinde (`noCalendar`); görünen
   biçim noktalı `09.00` (kitin panel tarafı da `H.i`, `public/panel/diet-ek.js`). Görünen kutu `altInput`, özgün girdi `09:00`
   tutar: sayfa betikleri (öğün zinciri, oruç penceresi) ve üye/mobil uçları onu okur; sunucu ikisini de kabul eder
   (`Saat::saatMetni`). Betikle sonradan çizilen saat alanları da kurulur (gözlemci), sökülenin kutusu kaldırılır; betiğin
   `girdi.value = …` ataması görünen kutuya yansır. `step` dakika adımı, `min`/`max` saat sınırı olur. */
(function () {
  'use strict';

  var betik = document.currentScript;
  var M = betik ? betik.dataset : {};

  /* Fable 19:04 (Gourmet + Diet ortak kit): boş alanda dile göre biçim ipucu — görünen biçimle aynı ayraç (`d.m.Y`, `H.i`).
     Alanın kendi `placeholder`ı varsa o kalır. Sağdaki takvim / saat simgesi `tarih-secici.css`te (`.ts-gorunen`). */
  var YER_TUTUCU = { tr: ['gg.aa.yyyy', 'ss.dd'], en: ['dd.mm.yyyy', 'hh.mm'], de: ['TT.MM.JJJJ', 'hh.mm'], es: ['dd.mm.aaaa', 'hh.mm'], ru: ['дд.мм.гггг', 'чч.мм'] };
  function yerTutucu(saat) { var l = YER_TUTUCU[M.dil] || YER_TUTUCU.en; return l[saat ? 1 : 0]; }

  function ortak() {
    var yerel = window.flatpickr && flatpickr.l10ns && flatpickr.l10ns[M.dil];
    return {
      locale: yerel || 'default',
      time_24hr: true,
      allowInput: true,
      disableMobile: true,
      monthSelectorType: 'dropdown',
      nextArrow: '<i class="fa-solid fa-chevron-right" aria-hidden="true"></i>',
      prevArrow: '<i class="fa-solid fa-chevron-left" aria-hidden="true"></i>',
    };
  }

  function dugme(metin, tik) {
    var d = document.createElement('button');
    d.type = 'button'; d.className = 'dugme hayalet kucuk'; d.textContent = metin;
    d.addEventListener('click', tik);
    return d;
  }

  function ayak(kap, bugun, temizle) {
    var a = document.createElement('div');
    a.className = 'fp-kit-ayak';
    if (bugun) a.appendChild(dugme(M.bugun, bugun));
    a.appendChild(dugme(M.temizle, temizle));
    kap.appendChild(a);
  }

  function kurTarih(girdi) {
    var cfg = ortak();
    cfg.dateFormat = 'Y-m-d';
    cfg.altInput = true;
    cfg.altFormat = 'd.m.Y';
    cfg.altInputClass = girdi.className + ' ts-gorunen ts-tarih';
    if (girdi.min) cfg.minDate = girdi.min;
    if (girdi.max) cfg.maxDate = girdi.max;
    /* 9-simc C-KIS-02: `data-acik-gunler` (ISO, virgüllü) verilen alanda yalnız o günler basılabilir; açık saati olmayan gün
       geçmiş gün gibi gri. Klavyeyle yazılan kapalı gün için sayfanın kapalı gün notu yedek kalır. */
    if (girdi.dataset.acikGunler) cfg.enable = girdi.dataset.acikGunler.split(',');
    if (girdi.readOnly || girdi.disabled) cfg.clickOpens = false;
    /* 15-karar C-YENİ-04 (K230): pencere (`.modal-kutu`) içinde takvim alanın altında, pencerenin kaydırılan gövdesinde açılır
       (`static`); `auto` yer bulamayınca yukarı açılıp penceredeki uyarıyı ("Görüşme hakkın kalmadı") örtüyordu. */
    if (girdi.closest('.modal-kutu')) {
      cfg.static = true;
      /* 16-düzelt C-DD4-01: gövde kendiliğinden kaymadığından takvim görünür alanın altında kalıyordu (1440×900'de 42 günün 0'ı).
         Açılınca gövde takvim görünecek kadar kayar (alan görünür kalır), kapanınca kullanıcı kaydırmadıysa yerine döner. */
      var kaydirma = null, takvim = null;
      /* Açılış canlandırması (`fpFadeInDown`, -20px) sürerken kaydırma payı kısa kalır; bitince bir kez daha ölçülür. */
      var animSonu = function () { if (girdi._flatpickr && girdi._flatpickr.isOpen) kaydirma = takvimiGoster(takvim, kaydirma); };
      cfg.onOpen = function (secilen, dize, fp) {
        takvim = fp.calendarContainer;
        kaydirma = takvimiGoster(takvim, null);
        takvim.addEventListener('animationend', animSonu, { once: true });
      };
      cfg.onClose = function () {
        if (takvim) takvim.removeEventListener('animationend', animSonu);
        if (kaydirma && kaydirma.kap.scrollTop === kaydirma.yeni) kaydirma.kap.scrollTop = kaydirma.eski;
        kaydirma = null;
      };
    }
    cfg.onReady = function (secilen, dize, fp) {
      fp.calendarContainer.classList.add('tarih-kit');
      ayak(fp.calendarContainer, function () { fp.setDate(new Date(), true); fp.close(); }, function () { fp.clear(); fp.close(); });
      var gorunen = fp.altInput;
      if (!gorunen) return;
      gorunen.disabled = girdi.disabled;
      gorunen.readOnly = girdi.readOnly;
      ['title', 'aria-describedby', 'aria-disabled', 'aria-invalid', 'placeholder'].forEach(function (ad) {
        if (girdi.hasAttribute(ad)) gorunen.setAttribute(ad, girdi.getAttribute(ad));
      });
      if (!gorunen.placeholder) gorunen.placeholder = yerTutucu(false);
      if (girdi.id) {
        gorunen.id = girdi.id + 'Gorunen';
        var etiket = document.querySelector('label[for="' + girdi.id + '"]');
        if (etiket) etiket.htmlFor = gorunen.id;
      }
    };
    cfg.onChange = function () { kapaliNot(null); girdi.dispatchEvent(new Event('change', { bubbles: true })); };
    var fp = flatpickr(girdi, cfg);
    if (girdi.dataset.acikGunler) kapaliGunuTut(girdi, fp, kapaliNot);

    /* Sayfa notu olmayan açık günlü alanda sürücünün kendi notu (`tarih_secici.kapali_gun`); `null` kaldırır. */
    function kapaliNot(gun) {
      if (!girdi.dataset.acikGunler || girdi.hasAttribute('data-kapali-gun')) return;
      var notId = (girdi.id || 'tarih') + 'SeciciNot';
      var not = document.getElementById(notId);
      var gorunen = (girdi._flatpickr && girdi._flatpickr.altInput) || girdi;
      if (gun && !not) {
        not = document.createElement('p');
        not.className = 'alan-hata goster';
        not.id = notId;
        not.setAttribute('role', 'alert');
        not.innerHTML = '<i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i> <span></span>';
        (girdi.closest('.alan') || girdi.parentNode).appendChild(not);
      }
      if (!not) return;
      not.hidden = !gun;
      if (gun) not.querySelector('span').textContent = M.kapali || '';
      [girdi, gorunen].forEach(function (k) {
        if (gun) k.setAttribute('aria-invalid', 'true'); else k.removeAttribute('aria-invalid');
        var tanim = (k.getAttribute('aria-describedby') || '').split(/\s+/).filter(function (x) { return x && x !== notId; });
        if (gun) tanim.push(notId);
        if (tanim.length) k.setAttribute('aria-describedby', tanim.join(' ')); else k.removeAttribute('aria-describedby');
      });
      gorunen.classList.toggle('hatali', !!gun);
    }
  }

  /* Pencere içindeki (`static`) takvimin kaydırılan atasını takvimin alt kenarı görünecek kadar kaydırır; alanın üstü görünür
     alanın üstünden yukarı çıkmaz. Ölçü sarmalayıcıdan alınır (takvimin açılış canlandırması `transform` kullanır). */
  function takvimiGoster(takvim, onceki) {
    var sarma = takvim.parentNode, kap = sarma && sarma.parentElement;
    while (kap && !/(auto|scroll)/.test(getComputedStyle(kap).overflowY)) {
      if (kap.classList.contains('modal-kutu')) return onceki;
      kap = kap.parentElement;
    }
    if (!kap) return onceki;
    var k = kap.getBoundingClientRect(), s = sarma.getBoundingClientRect(), pay = 8;
    var gorunurUst = k.top + kap.clientTop, gorunurAlt = Math.min(gorunurUst + kap.clientHeight, window.innerHeight);
    var asma = s.bottom + 2 + takvim.offsetHeight + pay - gorunurAlt;
    if (asma <= 0) return onceki;
    var kay = Math.min(asma, Math.max(0, s.top - pay - gorunurUst));
    var eski = onceki ? onceki.eski : kap.scrollTop;
    kap.scrollTop += kay;
    return kap.scrollTop === eski ? onceki : { kap: kap, eski: eski, yeni: kap.scrollTop };
  }

  /* Deploy-14 (eski-nesil RAPOR "Lidere 2"): `enable` dışındaki gün klavyeyle yazılınca flatpickr onu seçmiyor ve iki kutuyu da
     SESSİZCE boşaltıyordu (not yok, saat listesi bütün seansları gösteriyordu). Artık reddedilen gün özgün girdiye ISO yazılır,
     görünen kutu onu `d.m.Y` gösterir ve `change` yayılır: sayfanın kapalı gün notu (`data-kapali-gun`, beş dil; TR v2
     `uye-diyetisyenim.js` ve eski nesil `uye-slot-gunu.js`) görünür, alan geçersiz, saat boş kalır. Sayfa notu yoksa sürücünün
     notu (`kapaliNot`). Sunucu kapalı günü yine reddeder (K-78). Çözülemeyen yazı flatpickr'ın davranışında kalır. */
  function kapaliGunuTut(girdi, fp, kapaliNot) {
    var ozgun = fp.setDate;
    fp.setDate = function (deger, tetikle, bicim) {
      var sonuc = ozgun.apply(fp, arguments);
      var yazi = typeof deger === 'string' ? deger.trim() : '';
      if (!yazi || fp.selectedDates.length) return sonuc;
      var gun = fp.parseDate(yazi, bicim);
      if (!gun || isNaN(gun.getTime())) return sonuc;
      girdi.value = fp.formatDate(gun, 'Y-m-d');
      if (fp.altInput) fp.altInput.value = fp.formatDate(gun, fp.config.altFormat);
      kapaliNot(gun);
      girdi.dispatchEvent(new Event('change', { bubbles: true }));
      return sonuc;
    };
  }

  /* `09.00`, `9.00`, `09:00` ve `2026-11-18T09:00` okunur. */
  function saatOku(metin) {
    var m = /(?:^|[T\s])(\d{1,2})[.:](\d{2})(?::\d{2})?$/.exec(String(metin || '').trim());
    if (!m || +m[1] > 23 || +m[2] > 59) return undefined;
    var d = new Date(); d.setHours(+m[1], +m[2], 0, 0);
    return d;
  }
  var NATIVE_DEGER = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');

  function kurSaat(girdi) {
    var cfg = ortak();
    var adim = parseInt(girdi.getAttribute('step') || '', 10);
    cfg.noCalendar = true;
    cfg.enableTime = true;
    cfg.dateFormat = 'H:i';
    cfg.altInput = true;
    cfg.altFormat = 'H.i';
    cfg.altInputClass = girdi.className + ' ts-gorunen ts-saat';
    cfg.parseDate = saatOku;
    if (adim >= 60 && adim % 60 === 0) cfg.minuteIncrement = adim / 60;
    if (girdi.min) cfg.minTime = girdi.min;
    if (girdi.max) cfg.maxTime = girdi.max;
    if (girdi.readOnly || girdi.disabled) cfg.clickOpens = false;
    var acilis = null;
    cfg.onReady = function (secilen, dize, fp) {
      fp.calendarContainer.classList.add('tarih-kit');
      var ayrac = fp.calendarContainer.querySelector('.flatpickr-time-separator');
      if (ayrac) ayrac.textContent = '.';
      var gorunen = fp.altInput;
      if (!gorunen) return;
      gorunen.disabled = girdi.disabled;
      gorunen.readOnly = girdi.readOnly;
      gorunen.setAttribute('inputmode', 'numeric');
      gorunen.size = 5; /* yerel saat kutusunun eni: metin kutusunun 20 karakterlik doğal eni `.saat-girdi`nin 132px'ini aşıyordu */
      ['title', 'aria-label', 'aria-describedby', 'aria-disabled', 'aria-invalid', 'placeholder', 'style'].forEach(function (ad) {
        if (girdi.hasAttribute(ad)) gorunen.setAttribute(ad, girdi.getAttribute(ad));
      });
      if (!gorunen.placeholder) gorunen.placeholder = yerTutucu(true);
      if (girdi.id) {
        gorunen.id = girdi.id + 'Gorunen';
        var etiket = document.querySelector('label[for="' + girdi.id + '"]');
        if (etiket) etiket.htmlFor = gorunen.id;
      }
    };
    /* Yerel saat girdisi gibi: `input` her değişimde, `change` kutu kapanınca (değer değiştiyse). Sayfa `change`te satırları
       yeniden çizebilir; açıkken çizse kutu elden giderdi. */
    cfg.onOpen = function () { acilis = girdi.value; };
    cfg.onChange = function () { girdi.dispatchEvent(new Event('input', { bubbles: true })); };
    cfg.onClose = function () {
      if (girdi.value !== acilis) girdi.dispatchEvent(new Event('change', { bubbles: true }));
      acilis = null;
    };
    cfg.onDestroy = function () { delete girdi.value; };
    var fp = flatpickr(girdi, cfg);
    /* Betiğin `girdi.value = '07:30'` ataması seçiciye (ve görünen kutuya) geçer; seçicinin kendi yazımı olduğu gibi. */
    Object.defineProperty(girdi, 'value', {
      configurable: true,
      get: function () { return NATIVE_DEGER.get.call(girdi); },
      set: function (v) {
        NATIVE_DEGER.set.call(girdi, v);
        var simdiki = fp.selectedDates[0] ? fp.formatDate(fp.selectedDates[0], 'H:i') : '';
        if (String(v || '') !== simdiki) fp.setDate(v || null, false);
      },
    });
  }

  function kurYil(girdi) {
    var enAz = parseInt(girdi.dataset.yilEnAz || '1900', 10);
    var enCok = parseInt(girdi.dataset.yilEnCok || String(new Date().getFullYear()), 10);
    var kutu = document.createElement('div');
    kutu.className = 'flatpickr-calendar tarih-kit yil-kip';
    kutu.setAttribute('role', 'dialog');
    kutu.hidden = true;
    var bas = document.createElement('div'); bas.className = 'flatpickr-months';
    var geri = document.createElement('span'); geri.className = 'flatpickr-prev-month'; geri.innerHTML = ortak().prevArrow;
    geri.setAttribute('role', 'button'); geri.setAttribute('aria-label', M.onceki); geri.tabIndex = 0;
    var ileri = document.createElement('span'); ileri.className = 'flatpickr-next-month'; ileri.innerHTML = ortak().nextArrow;
    ileri.setAttribute('role', 'button'); ileri.setAttribute('aria-label', M.sonraki); ileri.tabIndex = 0;
    var ay = document.createElement('div'); ay.className = 'flatpickr-month';
    var baslik = document.createElement('div'); baslik.className = 'flatpickr-current-month';
    ay.appendChild(baslik); bas.appendChild(geri); bas.appendChild(ay); bas.appendChild(ileri);
    var izgara = document.createElement('div'); izgara.className = 'yil-izgara';
    kutu.appendChild(bas); kutu.appendChild(izgara);
    ayak(kutu, null, function () { girdi.value = ''; girdi.dispatchEvent(new Event('change', { bubbles: true })); kapat(); });
    document.body.appendChild(kutu);

    var ilk = 0;
    function ciz() {
      var secili = parseInt(girdi.value, 10);
      baslik.textContent = ilk + ' – ' + Math.min(ilk + 11, enCok);
      izgara.innerHTML = '';
      for (var y = ilk; y < ilk + 12; y++) {
        var d = document.createElement('button');
        d.type = 'button'; d.className = 'flatpickr-day' + (y === secili ? ' selected' : '') + (y < enAz || y > enCok ? ' flatpickr-disabled' : '');
        d.textContent = String(y); d.disabled = y < enAz || y > enCok;
        d.addEventListener('click', (function (yil) { return function () { girdi.value = String(yil); girdi.dispatchEvent(new Event('change', { bubbles: true })); kapat(); girdi.focus(); }; })(y));
        izgara.appendChild(d);
      }
      geri.classList.toggle('flatpickr-disabled', ilk <= enAz);
      ileri.classList.toggle('flatpickr-disabled', ilk + 11 >= enCok);
    }
    function ac() {
      var secili = parseInt(girdi.value, 10);
      var odak = secili >= enAz && secili <= enCok ? secili : enCok - 30;
      ilk = Math.max(enAz, Math.min(odak - 5, enCok - 11));
      ciz();
      var r = girdi.getBoundingClientRect();
      kutu.style.top = (window.scrollY + r.bottom + 2) + 'px';
      kutu.style.left = (window.scrollX + r.left) + 'px';
      kutu.hidden = false; kutu.classList.add('open');
    }
    function kapat() { kutu.classList.remove('open'); kutu.hidden = true; }
    geri.addEventListener('click', function () { if (ilk > enAz) { ilk = Math.max(enAz, ilk - 12); ciz(); } });
    ileri.addEventListener('click', function () { if (ilk + 11 < enCok) { ilk = Math.min(enCok - 11, ilk + 12); ciz(); } });
    girdi.addEventListener('focus', ac);
    girdi.addEventListener('click', ac);
    girdi.addEventListener('input', function () { if (/^\d{4}$/.test(girdi.value)) { ilk = Math.max(enAz, Math.min(parseInt(girdi.value, 10) - 5, enCok - 11)); ciz(); } });
    document.addEventListener('mousedown', function (e) { if (!kutu.hidden && !kutu.contains(e.target) && e.target !== girdi) kapat(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !kutu.hidden) kapat(); });
    girdi.setAttribute('autocomplete', 'off');
  }

  var SAAT = 'input[type="time"], input[data-tarih="saat"]';
  function saatleriKur(kok) {
    if (kok.matches && kok.matches(SAAT) && !kok._flatpickr) kurSaat(kok);
    if (kok.querySelectorAll) kok.querySelectorAll(SAAT).forEach(function (g) { if (!g._flatpickr) kurSaat(g); });
  }
  function sokulenleriKapat(kok) {
    var l = kok.querySelectorAll ? Array.prototype.slice.call(kok.querySelectorAll('input')) : [];
    if (kok.tagName === 'INPUT') l.push(kok);
    l.forEach(function (g) { if (g._flatpickr && !g.isConnected) g._flatpickr.destroy(); });
  }

  function kur() {
    if (!window.flatpickr) return;
    document.querySelectorAll('input[data-tarih="yil"]').forEach(function (g) { if (!g.dataset.yilKuruldu) { g.dataset.yilKuruldu = '1'; kurYil(g); } });
    document.querySelectorAll('input[type="date"], input[data-tarih="tarih"]').forEach(function (g) { if (!g._flatpickr) kurTarih(g); });
    saatleriKur(document);
    new MutationObserver(function (kayitlar) {
      kayitlar.forEach(function (k) {
        k.removedNodes.forEach(sokulenleriKapat);
        k.addedNodes.forEach(function (d) { if (d.nodeType === 1) saatleriKur(d); });
      });
    }).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur);
  else kur();
})();
