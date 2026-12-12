/* Kimlik ekranı (/giris, /kayit, /sifre/unuttum, /sifre/yenile, /eposta/dogrula) sayfa betiği.
   Donör d-giris.html'in sayfa betiği + `dm-diet-giris.js` doğrulaması birebir; yalnız maket
   yönlendirmesi yerine gerçek sunucu bağlandı:
   · pano geçişi — `hidden`, sekme durumu, roving tabindex, kırıntı ve başlık donördeki gibi;
     panonun `data-adres`i varsa adres çubuğu o panonun gerçek rotasına çevrilir. Sekme ve
     `data-git` düğmeleri JS kapalıyken `formaction` ile o rotaya gider; burada engellenir;
   · şifre göster/gizle, rol ve e-posta↔telefon segmenti, TR telefon maskesi, ülke seçici;
   · gönderimde istemci doğrulaması (`.alan.has-error`), geçerse form sunucuya POST edilir.
   Donörde olmayan tek parça şifre kuralları: madde sağlandıkça `fa-solid fa-circle-check` +
   `li.ok`, sağlanmayınca `fa-solid fa-circle-minus`. Eşikler KayitIstegi/SifreYenilemeIstegi'ndeki
   Password::min(8)->mixedCase()->numbers()->symbols() ile aynı (mb_strlen, \p{Lu}/\p{Ll}/\pN/
   \p{Z}|\p{S}|\p{P}). JS kapalıyken liste statik kalır, form sunucuda doğrulanır. */
(function () {
  'use strict';
  var tabs = document.getElementById('auTabs');
  var crumb = document.getElementById('auCrumb');
  if (!tabs || !crumb) return;
  var en = document.documentElement.lang === 'en';
  /* Önekli dil (DE/ES/RU): metinler sayfanın `#kimlikMetin` sözlüğünden (`iskelet.blade.php`, yalnız o dillerde basılır).
     TR ve EN'de sözlük yok; aşağıdaki sabitler aynen. */
  var M = null;
  try { var mEl = document.getElementById('kimlikMetin'); M = mEl ? JSON.parse(mEl.textContent) : null; } catch (e) { M = null; }

  /* Canlı revize 2 — sol panonun sahnesi (Gastro'da /giris ve /kayit ayrı görsel taşır). Pano `data-gorsel-giris|kayit|diyetisyen`
     taşıyorsa (bayrak `hizalama.r2.giris_gorseli`) sekme ve giriş panosundaki rol değişince `--bant-gorsel` değişir; üç kare önden
     yüklenir ki geçişte boş zemin görünmesin. */
  var pano = document.querySelector('.giris-pano[data-gorsel-giris]');
  var panoAktifRol = document.querySelector('#giAs button.aktif');
  var panoRolu = panoAktifRol && panoAktifRol.getAttribute('data-as') === 'diyetisyen' ? 'diyetisyen' : 'kullanici';
  function panoSahnesi(ad) {
    if (!pano) return;
    var anahtar = ad === 'kayit' ? 'kayit' : (panoRolu === 'diyetisyen' ? 'diyetisyen' : 'giris');
    var adres = pano.getAttribute('data-gorsel-' + anahtar);
    if (adres) pano.style.setProperty('--bant-gorsel', "url('" + adres + "')");
  }
  if (pano) ['giris', 'kayit', 'diyetisyen'].forEach(function (k) {
    var adres = pano.getAttribute('data-gorsel-' + k);
    if (adres) { var on = new Image(); on.src = adres; }
  });

  var ETIKET = M ? M.etiket : en
    ? { giris: 'Sign In', kayit: 'Register', sifre: 'Forgot Password', 'yeni-sifre': 'Set New Password', dogrula: 'Email Verification' }
    : { giris: 'Giriş Yap', kayit: 'Kayıt Ol', sifre: 'Şifremi Unuttum', 'yeni-sifre': 'Yeni Şifre Belirle', dogrula: 'E-posta Doğrulama' };
  var RAYSIZ = ['sifre', 'yeni-sifre', 'dogrula'];
  var sekmeler = [].slice.call(tabs.querySelectorAll('.sekme'));

  function goster(ad) {
    var hedef = null;
    document.querySelectorAll('[data-pane]').forEach(function (p) {
      var on = p.getAttribute('data-pane') === ad;
      p.hidden = !on;
      if (on) hedef = p;
    });
    sekmeler.forEach(function (t) {
      var on = t.getAttribute('data-tab') === ad;
      t.classList.toggle('aktif', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.setAttribute('tabindex', on ? '0' : '-1');
    });
    if (RAYSIZ.indexOf(ad) > -1) sekmeler[0].setAttribute('tabindex', '0');
    /* Görev 33 (Beyar 13.11): şifre sıfırlamanın adımlarında Giriş/Kayıt sekme anahtarı yok (iskelet de `hidden` basar). */
    tabs.hidden = ad === 'sifre' || ad === 'yeni-sifre';
    crumb.textContent = ETIKET[ad] || ETIKET.giris;
    panoSahnesi(ad);
    if (hedef) {
      if (hedef.getAttribute('data-baslik')) document.title = hedef.getAttribute('data-baslik');
      var adres = hedef.getAttribute('data-adres');
      if (adres && adres !== location.href) history.replaceState(null, '', adres);
    }
  }

  sekmeler.forEach(function (t, i) {
    t.addEventListener('click', function (e) { e.preventDefault(); goster(t.getAttribute('data-tab')); });
    t.addEventListener('keydown', function (e) {
      var n = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % sekmeler.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + sekmeler.length) % sekmeler.length;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = sekmeler.length - 1;
      if (n === null) return;
      e.preventDefault();
      goster(sekmeler[n].getAttribute('data-tab'));
      sekmeler[n].focus();
    });
  });

  document.querySelectorAll('[data-git]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.preventDefault();
      var to = b.getAttribute('data-git');
      goster(to);
      var pano = document.querySelector('[data-pane="' + to + '"]');
      var h = pano && pano.querySelector('h1');
      if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: false }); }
    });
  });

  document.querySelectorAll('.alan-goz').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var inp = document.getElementById(btn.getAttribute('data-goz'));
      var i = btn.querySelector('i');
      if (!inp) return;
      var acik = inp.type === 'text';
      inp.type = acik ? 'password' : 'text';
      if (i) { i.classList.toggle('fa-eye', acik); i.classList.toggle('fa-eye-slash', !acik); }
      btn.setAttribute('aria-label', acik ? (M ? M.goster : en ? 'Show password' : 'Şifreyi göster') : (M ? M.gizle : en ? 'Hide password' : 'Şifreyi gizle'));
      btn.setAttribute('aria-pressed', acik ? 'false' : 'true');
    });
  });

  function segSec(ray, oz, deger) {
    if (!ray) return;
    ray.querySelectorAll('button').forEach(function (x) {
      var on = x.getAttribute(oz) === deger;
      x.classList.toggle('aktif', on);
      x.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  document.querySelectorAll('#giAs button').forEach(function (b) {
    b.addEventListener('click', function () {
      segSec(document.getElementById('giAs'), 'data-as', b.getAttribute('data-as'));
      panoRolu = b.getAttribute('data-as');
      panoSahnesi('giris');
      /* R17: seçim gizli `hedef` alanlarıyla gider (form + sosyal düğmelerin `#auGecis`i); başlık/alt metin seçilen role göre. */
      var hedef = panoRolu === 'diyetisyen' ? 'diyetisyen' : 'uye';
      ['giHedef', 'giHedefGecis'].forEach(function (id) { var el = document.getElementById(id); if (el) el.value = hedef; });
      document.querySelectorAll('#auPaneGiris .giris-bas [data-uye][data-diyetisyen]').forEach(function (m) {
        m.textContent = m.getAttribute(hedef === 'diyetisyen' ? 'data-diyetisyen' : 'data-uye');
      });
    });
  });

  /* E-posta ↔ telefon: alanı değiştir, zorunluluğu taşı; gizli alanın girdileri gönderilmez,
     seçilen yol `giris_yolu` ile sunucuya gider (GirisIstegi). */
  var giSeg = document.getElementById('giSeg');
  if (giSeg) {
    var aEposta = document.getElementById('giAlanEposta');
    var aTelefon = document.getElementById('giAlanTelefon');
    var yolGirdisi = document.querySelector('#formGiris input[name="giris_yolu"]');
    var uygula = function (yol) {
      var tel = yol === 'telefon';
      segSec(giSeg, 'data-yol', yol);
      aEposta.hidden = tel;
      aTelefon.hidden = !tel;
      aEposta.querySelectorAll('input').forEach(function (x) { x.disabled = tel; });
      aTelefon.querySelectorAll('input').forEach(function (x) { x.disabled = !tel; });
      document.getElementById('giEmail').required = !tel;
      document.getElementById('giTel').required = tel;
      if (yolGirdisi) yolGirdisi.value = tel ? 'telefon' : 'eposta';
    };
    giSeg.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () { uygula(b.getAttribute('data-yol')); });
    });
    uygula(yolGirdisi && yolGirdisi.value === 'telefon' ? 'telefon' : 'eposta');
  }

  function bicim(v) {
    var d = v.replace(/\D/g, '');
    if (d.length && d[0] === '0') d = d.slice(1);
    if (d.slice(0, 2) === '90') d = d.slice(2);
    d = d.slice(0, 10);
    var out = d.slice(0, 3);
    if (d.length > 3) out += ' ' + d.slice(3, 6);
    if (d.length > 6) out += ' ' + d.slice(6, 8);
    if (d.length > 8) out += ' ' + d.slice(8, 10);
    return out;
  }
  document.querySelectorAll('[data-tel-mask]').forEach(function (inp) {
    inp.addEventListener('input', function () { inp.value = bicim(inp.value); });
  });

  /* Ülke kodu seçicisi — donörün DD_ULKE modülü. Liste `data-ulkeler` ile sunucunun kabul
     ettiği ülkelere sınırlanır. */
  var TUM_ULKELER = { TR: { iso: 'TR', dial: '90', ad: 'Türkiye' } };
  function bayrak(iso) {
    return String.fromCodePoint.apply(null, iso.toUpperCase().split('').map(function (c) { return 0x1F1E6 + c.charCodeAt(0) - 65; }));
  }
  function kucuk(x) { return String(x).toLocaleLowerCase('tr'); }
  document.querySelectorAll('[data-cc-kok]').forEach(function (kok) {
    // Ülke adı sayfa dilinde: sunucu `data-ulke-adi-<iso>` ile basar (TR'de listedeki ad), yoksa listedeki ad.
    var ULKELER = (kok.getAttribute('data-ulkeler') || 'TR').split(',').map(function (iso) {
      var u = TUM_ULKELER[iso];
      var ad = u && kok.getAttribute('data-ulke-adi-' + iso.toLowerCase());
      return u && ad ? { iso: u.iso, dial: u.dial, ad: ad } : u;
    }).filter(Boolean);
    var btn = kok.querySelector('.alan-ulke');
    var pop = kok.querySelector('.alan-ulke-katman');
    var ara = kok.querySelector('.alan-ulke-arama input');
    var liste = kok.querySelector('.alan-ulke-liste');
    var bos = kok.querySelector('.alan-ulke-bos');
    var gizli = kok.querySelector('input[type="hidden"]');
    var tel = kok.querySelector('.alan-girdi');
    if (!btn || !pop || !liste || !ULKELER.length) return;
    var secili = (gizli && gizli.value) || ULKELER[0].iso, imlec = 0, suzulmus = ULKELER;
    var etiket = function (u) { return (en ? 'Country code — currently ' : 'Ülke kodu — şu an ') + u.ad + ' +' + u.dial; };

    function bas(q) {
      q = kucuk((q || '').trim()).replace(/^\+/, '');
      suzulmus = !q ? ULKELER : ULKELER.filter(function (u) {
        return kucuk(u.ad).indexOf(q) > -1 || u.dial.indexOf(q) === 0 || kucuk(u.iso) === q;
      });
      liste.innerHTML = suzulmus.map(function (u, i) {
        return '<li role="option" data-iso="' + u.iso + '" data-dial="' + u.dial + '" aria-selected="' + (u.iso === secili ? 'true' : 'false') + '"' +
          (i === imlec ? ' class="secili"' : '') + '><span class="bayrak" aria-hidden="true">' + bayrak(u.iso) + '</span>' +
          '<span class="ad">' + u.ad + '</span><span class="kod">+' + u.dial + '</span></li>';
      }).join('');
      if (bos) bos.hidden = suzulmus.length > 0;
      liste.hidden = suzulmus.length === 0;
    }
    function imlecTasi(n) {
      if (!suzulmus.length) return;
      imlec = Math.max(0, Math.min(suzulmus.length - 1, n));
      Array.prototype.forEach.call(liste.children, function (x, i) { x.classList.toggle('secili', i === imlec); });
      var oge = liste.children[imlec];
      if (oge) oge.scrollIntoView({ block: 'nearest' });
    }
    function kapat(odak) {
      pop.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      if (odak) btn.focus();
    }
    function sec(u) {
      secili = u.iso;
      btn.querySelector('.alan-ulke-bayrak').textContent = bayrak(u.iso);
      btn.querySelector('.alan-ulke-kod').textContent = '+' + u.dial;
      btn.setAttribute('aria-label', etiket(u));
      if (gizli) gizli.value = u.iso;
      kapat(true);
      if (tel) tel.focus();
    }
    function ac() {
      pop.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      if (ara) ara.value = '';
      imlec = Math.max(0, ULKELER.findIndex(function (u) { return u.iso === secili; }));
      bas('');
      imlecTasi(imlec);
      if (ara) ara.focus();
    }
    btn.addEventListener('click', function () { if (pop.hidden) ac(); else kapat(true); });
    if (ara) ara.addEventListener('input', function () { imlec = 0; bas(ara.value); imlecTasi(0); });
    liste.addEventListener('click', function (e) {
      var li = e.target.closest('li');
      if (!li) return;
      sec(ULKELER.filter(function (u) { return u.iso === li.getAttribute('data-iso'); })[0]);
    });
    pop.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); kapat(true); return; }
      if (e.key === 'ArrowDown') { e.preventDefault(); imlecTasi(imlec + 1); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); imlecTasi(imlec - 1); return; }
      if (e.key === 'Enter') { e.preventDefault(); if (suzulmus[imlec]) sec(suzulmus[imlec]); }
    });
    document.addEventListener('click', function (e) { if (!pop.hidden && !kok.contains(e.target)) kapat(false); });
    bas('');
  });

  /* İstemci doğrulaması — dm-diet-giris.js'ten; hata satırı canon'da `.giris-hata.acik` ile açılır. */
  function isaretle(alan, kotu) {
    if (!alan) return;
    alan.classList.toggle('has-error', kotu);
    var satir = alan.querySelector('.giris-hata');
    if (satir) satir.classList.toggle('acik', kotu);
    alan.querySelectorAll('.alan-girdi').forEach(function (i) {
      if (kotu) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid');
    });
  }
  function kotuMu(inp) {
    var v = (inp.value || '').trim();
    if (!v) return true;
    /* Madde 12: `eposta-alani.js` sürücüsünün daha sıkı biçim kararı (`setCustomValidity`) burada da geçerli — yoksa
       gönderimdeki bu denetim sürücünün açtığı uyarıyı kapatıyordu. */
    if (inp.type === 'email') return !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || !!(inp.validity && inp.validity.customError);
    if (inp.type === 'tel') return v.replace(/\D/g, '').length < 10;
    if (inp.id === 'kaPass') return v.length < (parseInt(inp.getAttribute('data-en-az'), 10) || 8); /* Y35: uzunluk Ayarlar'dan */
    return false;
  }
  function dogrula(form) {
    var ilk = null;
    form.querySelectorAll('.alan-girdi[required]').forEach(function (inp) {
      var alan = inp.closest('.alan');
      if (alan && alan.hidden) return;
      var kotu = kotuMu(inp);
      isaretle(alan, kotu);
      if (kotu && !ilk) ilk = inp;
    });
    var eksik = [];
    form.querySelectorAll('.onay-kutusu input[type="checkbox"][required]').forEach(function (c) { if (!c.checked) eksik.push(c); });
    var kutu = form.querySelector('.giris-hata.form');
    if (kutu) {
      var t = kutu.querySelector('span');
      if (eksik.length) {
        if (t) t.textContent = M
          ? (eksik.length > 1 ? M.onayCok.replace(':sayi', eksik.length) : M.onayTek)
          : en
          ? (eksik.length > 1 ? 'Tick the required consents to continue (' + eksik.length + ' missing).' : 'Tick the required consent to continue.')
          : (eksik.length > 1 ? 'Devam etmek için zorunlu onayları işaretle (' + eksik.length + ' onay eksik).' : 'Devam etmek için zorunlu onayı işaretle.');
        kutu.classList.add('acik');
      } else {
        if (t) t.textContent = '';
        kutu.classList.remove('acik');
      }
    }
    if (!ilk && eksik.length) ilk = eksik[0];
    if (ilk) { try { ilk.focus(); } catch (e) { /* odak alınamadı */ } return false; }
    return true;
  }
  document.querySelectorAll('.giris-kart .alan-girdi').forEach(function (inp) {
    inp.addEventListener('input', function () {
      var alan = inp.closest('.alan');
      if (alan && alan.classList.contains('has-error') && !kotuMu(inp)) isaretle(alan, false);
    });
  });
  ['formGiris', 'formKayit', 'formSifre'].forEach(function (id) {
    var f = document.getElementById(id);
    if (f) f.addEventListener('submit', function (e) { if (!dogrula(f)) e.preventDefault(); });
  });

  /* Şifre kuralları + tekrar. `data-gonder` verilmişse (yeni-şifre) düğme yalnız kurallar ve
     tekrar tutunca açılır — donörde `#ysGonder` `disabled` doğar. */
  var KURALLAR = {
    /* Y35: uzunluk Ayarlar › Üyelik'ten (`data-en-az`); kapalı koşulun maddesi sayfada yoktur, denetimi de koşmaz. */
    uzunluk: function (v, enAz) { return Array.from(v).length >= (enAz || 8); },
    buyuk: function (v) { return /\p{Lu}/u.test(v); },
    kucuk: function (v) { return /\p{Ll}/u.test(v); },
    rakam: function (v) { return /\p{N}/u.test(v); },
    ozel: function (v) { return /\p{Z}|\p{S}|\p{P}/u.test(v); }
  };
  function kurallarTamam(girdi) {
    var liste = document.querySelector('[data-sifre-kurallari="' + girdi.id + '"]');
    if (!liste) return Object.keys(KURALLAR).every(function (k) { return KURALLAR[k](girdi.value); });
    var enAz = parseInt(liste.getAttribute('data-en-az'), 10) || 8;
    return [].every.call(liste.querySelectorAll('li[data-kural]'), function (li) {
      var k = KURALLAR[li.getAttribute('data-kural')];
      return k ? k(girdi.value, enAz) : true;
    });
  }
  document.querySelectorAll('[data-sifre-kurallari]').forEach(function (liste) {
    var girdi = document.getElementById(liste.getAttribute('data-sifre-kurallari'));
    if (!girdi) return;
    var ciz = function () {
      liste.querySelectorAll('li[data-kural]').forEach(function (li) {
        var kural = KURALLAR[li.getAttribute('data-kural')];
        var tamam = kural ? kural(girdi.value, parseInt(liste.getAttribute('data-en-az'), 10) || 8) : false;
        /* Sınıf adı `ok` — dört markada TEK sözleşme (2026-09-16). Burada
           `tamam` yazıyordu, Fit ve Gourmet `ok` yazıyordu; üç marka üç ad
           kullanınca ortak bir CSS kuralı yazmak imkânsızdı. Adı değiştirirken
           `giris-v1.css`teki `.sifre-kural li.ok` kuralını da değiştir. */
        li.classList.toggle('ok', tamam);
        var ikon = li.querySelector('i');
        if (ikon) ikon.className = tamam ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-minus';
      });
    };
    girdi.addEventListener('input', ciz);
    ciz();
  });
  document.querySelectorAll('[data-sifre-tekrari]').forEach(function (tekrar) {
    var sifre = document.getElementById(tekrar.getAttribute('data-sifre-tekrari'));
    var alan = tekrar.closest('.alan');
    var hata = alan && alan.querySelector('.giris-hata');
    var gonder = document.getElementById(tekrar.getAttribute('data-gonder') || '');
    if (!sifre || !hata) return;
    var sunucuHatasi = hata.classList.contains('acik');
    var denetle = function (e) {
      if (e && sunucuHatasi) {
        sunucuHatasi = false;
        var metin = hata.lastChild;
        if (metin && metin.nodeType === 3) metin.textContent = ' ' + (M ? M.tutmuyor : en ? 'The two passwords do not match.' : 'İki şifre birbirini tutmuyor.');
      }
      var tutmuyor = tekrar.value !== '' && tekrar.value !== sifre.value;
      if (!sunucuHatasi) {
        hata.classList.toggle('acik', tutmuyor);
        alan.classList.toggle('has-error', tutmuyor);
      }
      if (tutmuyor) tekrar.setAttribute('aria-invalid', 'true'); else tekrar.removeAttribute('aria-invalid');
      if (gonder) gonder.disabled = !(kurallarTamam(sifre) && tekrar.value !== '' && tekrar.value === sifre.value);
    };
    tekrar.addEventListener('input', denetle);
    sifre.addEventListener('input', denetle);
    denetle();
  });

})();
