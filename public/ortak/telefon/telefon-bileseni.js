/*!
 * DADA ORTAK TELEFON BİLEŞENİ — Hesap Ayarları standardı §2 (21 Kas 2026). Gastro, Diet, Gourmet'te BİREBİR aynı dosya:
 * public/ortak/telefon/telefon-bileseni.js (+ telefon-bileseni.css, ulke-telefon.json). Çatısız, bağımlılıksız.
 *
 * İşaretleme (sunucu basar; JS yoksa da düz telefon alanı çalışır):
 *   <div class="dt-tel" data-dt-tel data-veri="/dadadiet-view/ortak/telefon/ulke-telefon.json" data-dil="tr">
 *     <button type="button" class="dt-tel-ulke" aria-haspopup="listbox" aria-expanded="false" aria-label="Ülke kodu: Türkiye +90">
 *       <span class="dt-tel-bayrak" aria-hidden="true">🇹🇷</span><span class="dt-tel-kod">+90</span></button>
 *     <input class="dt-tel-girdi" type="tel" name="telefon" id="…" autocomplete="tel-national" inputmode="tel" value="532 123 45 67">
 *     <input class="dt-tel-iso" type="hidden" name="telefon_ulke" value="TR">
 *     <p class="dt-tel-ipucu" aria-live="polite"></p>
 *   </div>
 * Alan adları siteye göre değişebilir (name="…"); bileşen sınıflardan bulur.
 * Liste: Türkiye, sık kullanılanlar, ayırıcı, geri kalanlar (JSON sırası). Arama: ülke adı (tr/en), ISO kodu, "+90" / "90".
 * GECİKMELİ YÜKLEME: JSON sayfa açılışında ÇEKİLMEZ; yalnız ülke kutusu açılınca ya da telefon alanına odaklanılınca (ipucu ve
 * istemci doğrulaması için) bir kez çekilir. O ana dek bayrak/kod sunucunun bastığı hâliyle durur.
 * Doğrulama ipucu istemcide (uzunluk + desen, JSON'daki kurallarla); asıl karar sunucuda (App\Ortak\TelefonDogrulayici).
 * Olay: değişince kökte `dt-tel:degisti` ({iso, e164|null}) yayınlanır.
 */
(function () {
  'use strict';
  // 5 dil (çeviri terminali 19:31: DE/RU/ES sayfalarında İngilizce kalıyordu). Ülke adları JSON'da tr/en; öteki dillerde
  // tarayıcının Intl.DisplayNames'i, yoksa İngilizce.
  var HATA = {
    tr: 'Bu numara seçilen ülke için geçerli görünmüyor.', en: 'This number does not look valid for the selected country.',
    de: 'Diese Nummer scheint für das gewählte Land nicht gültig zu sein.', es: 'Este número no parece válido para el país seleccionado.',
    ru: 'Похоже, номер не подходит для выбранной страны.'
  };
  var METIN = {
    tr: { ara: 'Ülke, kod ya da +90 ara', bos: 'Eşleşen ülke yok.', ornek: 'Örnek', hane: 'hane', liste: 'Ülkeler', ulke: 'Ülke kodu', diger: 'Diğer ülkeler' },
    en: { ara: 'Search country, code or +90', bos: 'No matching country.', ornek: 'Example', hane: 'digits', liste: 'Countries', ulke: 'Country code', diger: 'Other countries' },
    de: { ara: 'Land, Kürzel oder +90 suchen', bos: 'Kein passendes Land.', ornek: 'Beispiel', hane: 'Ziffern', liste: 'Länder', ulke: 'Ländervorwahl', diger: 'Weitere Länder' },
    es: { ara: 'Buscar país, código o +90', bos: 'Ningún país coincide.', ornek: 'Ejemplo', hane: 'dígitos', liste: 'Países', ulke: 'Prefijo del país', diger: 'Otros países' },
    ru: { ara: 'Страна, код или +90', bos: 'Совпадений нет.', ornek: 'Пример', hane: 'цифр', liste: 'Страны', ulke: 'Код страны', diger: 'Другие страны' }
  };
  var onbellek = {};

  function veriAl(adres) {
    if (!onbellek[adres]) {
      onbellek[adres] = fetch(adres, { credentials: 'same-origin' }).then(function (y) {
        if (!y.ok) throw new Error('ulke-telefon.json ' + y.status);
        return y.json();
      });
    }
    return onbellek[adres];
  }

  function sade(s) {
    return String(s || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
  }

  function ulusalUyar(ulusal, u) {
    if (!ulusal || u.uzunluk.indexOf(ulusal.length) === -1) return false;
    try { return new RegExp('^(?:' + u.desen + ')$').test(ulusal); } catch (e) { return true; }
  }

  /** Sunucudaki TelefonDogrulayici::e164 ile aynı mantık. */
  function e164(girdi, u) {
    var ham = String(girdi || '').trim();
    var rakam = ham.replace(/\D+/g, '');
    if (!u || !rakam) return null;
    var kod = String(u.kod), adaylar;
    if (ham.charAt(0) === '+' || rakam.indexOf('00') === 0) {
      if (ham.charAt(0) !== '+' && rakam.indexOf('00') === 0) rakam = rakam.slice(2);
      if (rakam.indexOf(kod) !== 0) return null;
      adaylar = [rakam.slice(kod.length)];
    } else {
      adaylar = [rakam];
      if (rakam.indexOf(kod) === 0) adaylar.push(rakam.slice(kod.length));
    }
    for (var i = 0; i < adaylar.length; i++) {
      var denenecek = [adaylar[i]];
      if (u.on_ek && adaylar[i].indexOf(u.on_ek) === 0) denenecek.push(adaylar[i].slice(u.on_ek.length));
      for (var j = 0; j < denenecek.length; j++) {
        if (ulusalUyar(denenecek[j], u)) return '+' + kod + denenecek[j];
      }
    }
    return null;
  }

  function kur(kok) {
    if (kok.__dtTel) return;
    kok.__dtTel = true;
    // Sayfa dili önce (sunucu bileşene yalnız tr/en basıyor; DE/ES/RU sayfada data-dil="en" gelir), sonra data-dil, sonra İngilizce.
    var dil = 'en';
    [document.documentElement.lang, kok.getAttribute('data-dil')].some(function (d) {
      var k = String(d || '').slice(0, 2).toLowerCase(); if (METIN[k]) { dil = k; return true; } return false;
    });
    var yerelAd = null;
    try { if (dil !== 'tr' && dil !== 'en' && window.Intl && Intl.DisplayNames) { yerelAd = new Intl.DisplayNames([dil], { type: 'region' }); } } catch (e) { yerelAd = null; }
    var M = METIN[dil];
    var dugme = kok.querySelector('.dt-tel-ulke');
    var girdi = kok.querySelector('.dt-tel-girdi');
    var isoAlan = kok.querySelector('.dt-tel-iso');
    var ipucu = kok.querySelector('.dt-tel-ipucu');
    var hataAlan = kok.querySelector('.dt-tel-hata');
    if (!dugme || !girdi || !isoAlan) return;
    var ulkeler = [], dizin = {}, katman = null, arama = null, liste = null, bosSatir = null, secili = null, odak = -1;

    function ad(u) {
      if (u.ad[dil]) { return u.ad[dil]; }
      if (yerelAd) { try { var y = yerelAd.of(u.iso); if (y && y !== u.iso) { return y; } } catch (e) { /* bilinmeyen bölge kodu */ } }
      return u.ad.en;
    }

    function ipucuYaz() {
      if (!ipucu || !secili) return;
      // Hane sayısı örnek (cep) numaranın uzunluğu; örnek yoksa olası uzunlukların aralığı (TR'de 7–13 kısa/özel numaraları da kapsar).
      var uz = secili.ornek ? secili.ornek.length : (secili.uzunluk.length ? (secili.uzunluk.length === 1 ? secili.uzunluk[0] : secili.uzunluk[0] + '–' + secili.uzunluk[secili.uzunluk.length - 1]) : '');
      ipucu.textContent = (secili.ornek ? M.ornek + ': ' + secili.ornek : '') + (uz ? ' · ' + uz + ' ' + M.hane : '');
      girdi.setAttribute('placeholder', secili.ornek || '');
    }

    function denetle(sessiz) {
      var bos = girdi.value.trim() === '';
      var sonuc = bos ? null : e164(girdi.value, secili);
      var gecersiz = !bos && sonuc === null;
      if (!sessiz || !gecersiz) {
        girdi.setAttribute('aria-invalid', gecersiz ? 'true' : 'false');
        kok.classList.toggle('dt-tel--hata', gecersiz);
        if (hataAlan) { hataAlan.textContent = gecersiz ? HATA[dil] : ''; hataAlan.hidden = !gecersiz; }
      }
      kok.dispatchEvent(new CustomEvent('dt-tel:degisti', { bubbles: true, detail: { iso: secili ? secili.iso : null, e164: sonuc } }));
      return !gecersiz;
    }

    function sec(u, kapat) {
      secili = u;
      isoAlan.value = u.iso;
      dugme.querySelector('.dt-tel-bayrak').textContent = u.bayrak;
      dugme.querySelector('.dt-tel-kod').textContent = '+' + u.kod;
      dugme.setAttribute('aria-label', M.ulke + ': ' + ad(u) + ' +' + u.kod);
      if (liste) {
        Array.prototype.forEach.call(liste.querySelectorAll('[role=option]'), function (li) {
          var on = li.getAttribute('data-iso') === u.iso;
          li.setAttribute('aria-selected', on ? 'true' : 'false');
          li.classList.toggle('dt-tel-secili', on);
        });
      }
      ipucuYaz();
      if (girdi.value.trim() !== '') denetle(false);
      if (kapat) { katmanKapat(); girdi.focus(); }
    }

    function katmanKur() {
      katman = document.createElement('div');
      katman.className = 'dt-tel-katman';
      katman.hidden = true;
      var aramaId = (girdi.id || 'dtTel') + '-ara';
      katman.innerHTML = '<div class="dt-tel-arama"><label class="dt-tel-gizli" for="' + aramaId + '">' + M.ara + '</label>' +
        '<input id="' + aramaId + '" type="search" autocomplete="off" placeholder="' + M.ara + '"></div>' +
        '<ul class="dt-tel-liste" role="listbox" aria-label="' + M.liste + '" tabindex="-1"></ul><p class="dt-tel-bos" hidden>' + M.bos + '</p>';
      arama = katman.querySelector('input');
      liste = katman.querySelector('ul');
      bosSatir = katman.querySelector('.dt-tel-bos');
      var parca = document.createDocumentFragment(), ayiriciKondu = false;
      ulkeler.forEach(function (u) {
        if (!u.sik && !ayiriciKondu) {
          var ay = document.createElement('li');
          ay.className = 'dt-tel-ayirici';
          ay.setAttribute('role', 'presentation');
          ay.textContent = M.diger;
          parca.appendChild(ay);
          ayiriciKondu = true;
        }
        var li = document.createElement('li');
        li.setAttribute('role', 'option');
        li.setAttribute('data-iso', u.iso);
        li.setAttribute('aria-selected', 'false');
        li.tabIndex = -1;
        li.innerHTML = '<span class="dt-tel-bayrak" aria-hidden="true"></span><span class="dt-tel-ad"></span><span class="dt-tel-satir-kod"></span>';
        li.children[0].textContent = u.bayrak;
        li.children[1].textContent = ad(u);
        li.children[2].textContent = '+' + u.kod;
        li.__ara = sade(u.ad.tr) + ' ' + sade(u.ad.en) + ' ' + sade(ad(u)) + ' ' + u.iso.toLowerCase() + ' +' + u.kod + ' ' + u.kod;
        parca.appendChild(li);
      });
      liste.appendChild(parca);
      kok.appendChild(katman);

      arama.addEventListener('input', function () {
        var q = sade(arama.value.trim()), gorunen = 0, rakamli = /^\+?\d+$/.test(q);
        Array.prototype.forEach.call(liste.children, function (li) {
          if (li.classList.contains('dt-tel-ayirici')) { li.hidden = q !== ''; return; }
          var kodU = li.__ara.split(' +')[1] || '';
          var uyar = q === '' || (rakamli ? kodU.split(' ')[0].indexOf(q.replace('+', '')) === 0 : li.__ara.indexOf(q) !== -1);
          li.hidden = !uyar;
          if (uyar) gorunen++;
        });
        bosSatir.hidden = gorunen !== 0;
        odak = -1;
      });
      liste.addEventListener('click', function (e) {
        var li = e.target.closest('[role=option]');
        if (li) sec(dizin[li.getAttribute('data-iso')], true);
      });
      katman.addEventListener('keydown', function (e) {
        var gorunur = Array.prototype.filter.call(liste.querySelectorAll('[role=option]'), function (li) { return !li.hidden; });
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          odak = Math.max(0, Math.min(gorunur.length - 1, odak + (e.key === 'ArrowDown' ? 1 : -1)));
          if (gorunur[odak]) gorunur[odak].focus();
        } else if (e.key === 'Enter' && document.activeElement && document.activeElement.getAttribute('role') === 'option') {
          e.preventDefault();
          sec(dizin[document.activeElement.getAttribute('data-iso')], true);
        } else if (e.key === 'Enter' && document.activeElement === arama && gorunur.length) {
          e.preventDefault();
          sec(dizin[gorunur[0].getAttribute('data-iso')], true);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          katmanKapat();
          dugme.focus();
        }
      });
    }

    function katmanAc() {
      if (!katman) katmanKur();
      katman.hidden = false;
      dugme.setAttribute('aria-expanded', 'true');
      arama.value = '';
      arama.dispatchEvent(new Event('input'));
      var s = liste.querySelector('.dt-tel-secili');
      if (s) s.scrollIntoView({ block: 'nearest' });
      arama.focus();
      setTimeout(function () { document.addEventListener('mousedown', disTik); }, 0);
    }

    function katmanKapat() {
      if (!katman || katman.hidden) return;
      katman.hidden = true;
      dugme.setAttribute('aria-expanded', 'false');
      document.removeEventListener('mousedown', disTik);
    }

    function disTik(e) { if (!kok.contains(e.target)) katmanKapat(); }

    var yuklendi = null;
    function yukle() {
      if (!yuklendi) {
        dugme.setAttribute('aria-busy', 'true');
        yuklendi = veriAl(kok.getAttribute('data-veri') || '/dadadiet-view/ortak/telefon/ulke-telefon.json').then(function (veri) {
          ulkeler = veri.ulkeler;
          ulkeler.forEach(function (u) { dizin[u.iso] = u; });
          secili = dizin[(isoAlan.value || veri.varsayilan || 'TR').toUpperCase()] || dizin[veri.varsayilan || 'TR'];
          sec(secili, false);
          dugme.removeAttribute('aria-busy');
          return true;
        }).catch(function () { yuklendi = null; dugme.removeAttribute('aria-busy'); return false; });
      }
      return yuklendi;
    }

    dugme.addEventListener('click', function () {
      if (katman && !katman.hidden) { katmanKapat(); return; }
      yukle().then(function (tamam) { if (tamam) katmanAc(); });
    });
    girdi.addEventListener('focus', function () { yukle(); });
    girdi.addEventListener('blur', function () { if (secili) denetle(false); });
    girdi.addEventListener('input', function () { if (!secili) return; if (kok.classList.contains('dt-tel--hata')) denetle(false); else denetle(true); });
  }

  function hepsi(kapsam) {
    Array.prototype.forEach.call((kapsam || document).querySelectorAll('[data-dt-tel]'), kur);
  }

  window.DadaTelefon = { kur: kur, hepsi: hepsi, e164: e164 };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { hepsi(); });
  else hepsi();
})();
