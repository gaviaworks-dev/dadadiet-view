/* kaynak: DadaGastro@905288b7b2:public/f5/yonetim-reklam-nokta.js · uyarlama: birebir */
/**
 * NOKTA DÜZENLEYİCİSİ — sürücü (Faz 5a · N2). Parça `parcalar/yonetim/nokta-duzenleyici.blade.php`; nokta
 * hesabı görünüm bileşeninin betiğinde (`/dadadiet-view/reklam/nokta.js` · `window.DM_NOKTA_KATMANI`), burada ikinci bir
 * hesap yok. Form rotası `yonetim.reklam-nokta`nın ekran betiği (kabuk addan bulur); liste sayfası da bağlar.
 *
 * 1 · Modülün ortak sürücüsü (`/dadadiet-view/f5/a5-panel.js`: sekme rayı, sayfalama) — öbür reklam ekranlarının yükleyici kalıbı.
 * 2 · Kayıt bildirimi: `data-bildirim` kitin tostunda (kit bu betikten sonra koşar; çağrı DOMContentLoaded'da).
 * 3 · Tarif seçimi (yeni tarif kapağı): yazılan aranır (püf formunun uzak seçici kalıbı), seçilen tarifin formu açılır.
 * 4 · Düzenleyici: masaüstü çerçevesine tıkla → nokta · sürükle → taşı · seçiliyken ok tuşları (Shift: 10 binde) ·
 *     Delete ya da "Noktayı sil" → kitin onay penceresi. Mobil çerçevede sürüklemek yalnız mobil konumu yazar.
 *     Konum görsele göre binde, formun gizli alanlarında; kayıt formun tek Kaydet'iyle. Alan değişince
 *     çerçevelerdeki nokta canlı güncellenir. "Sitedeki gibi önizle" iki çerçeveyi sitenin kipine alır.
 *     Bağ değişince (Faz 5b · N10) ürün alanları ya da reklam veren seçicisi açılır, düğme seçenekleri bağa
 *     göre süzülür (`data-nd-dugmeler`; seçili düğme uymuyorsa bağın ilki). Rezervasyonlu nokta silinmez.
 * 5 · Kaydı sil: kitin onay penceresi → gerçek DELETE formu.
 */
(function () {
  'use strict';

  /* ── 1 · Modülün ortak sürücüsü ─────────────────────────────────── */
  if (!window.__a5PanelYuklendi) {
    window.__a5PanelYuklendi = true;
    var s = document.createElement('script');
    s.src = '/dadadiet-view/f5/a5-panel.js';
    s.defer = true;
    document.head.appendChild(s);
  }

  function sinirla(v, alt, ust) { return Math.min(ust, Math.max(alt, v)); }
  function kacis(v) { return window.CSS && CSS.escape ? CSS.escape(v) : String(v).replace(/"/g, '\\"'); }
  function onay(baslik, metin, dugme, evet) {
    if (typeof window.DM_ONAY === 'function') window.DM_ONAY(baslik, metin, dugme, function (t) { if (t) evet(); });
    else if (window.confirm(metin)) evet();
  }

  document.addEventListener('DOMContentLoaded', function () {
    /* ── 2 · Kayıt bildirimi ──────────────────────────────────────── */
    var form = document.getElementById('ndForm');
    var bildirim = form && form.getAttribute('data-bildirim');
    if (bildirim && typeof window.DM_TOAST === 'function') window.DM_TOAST(bildirim, form.getAttribute('data-bildirim-tur') || 'basarili');

    var tarif = document.querySelector('[data-nd-tarif]');
    if (tarif) tarifSecici(tarif);
    var nd = document.querySelector('[data-nd]');
    if (nd && form) duzenleyici(nd, form);

    /* ── 5 · Kaydı sil ────────────────────────────────────────────── */
    var sil = document.querySelector('[data-nd-kayit-sil]');
    if (sil) {
      sil.addEventListener('click', function () {
        onay('Emin misin?', sil.getAttribute('data-nd-sil-metni'), 'Sil', function () { silmeyiGonder(sil.getAttribute('data-nd-kayit-sil')); });
      });
    }
  });

  /* Silme gerçek form gönderimidir: gizli form tıklama anında kurulur (A4 sürücüsünün `gonder` kalıbı); sayfada
     ana formun dışında adlı alan durmaz. Jeton `dada-kimlik` meta'sından. */
  function silmeyiGonder(adres) {
    var jeton = '';
    try { jeton = JSON.parse(document.querySelector('meta[name="dada-kimlik"]').getAttribute('content')).csrf || ''; } catch (h) { jeton = ''; }
    var f = document.createElement('form');
    f.method = 'POST';
    f.action = adres;
    f.hidden = true;
    [['_token', jeton], ['_method', 'DELETE']].forEach(function (a) {
      var i = document.createElement('input');
      i.type = 'hidden';
      i.name = a[0];
      i.value = a[1];
      f.appendChild(i);
    });
    document.body.appendChild(f);
    f.submit();
  }

  /* ── 3 · Tarif seçimi ─────────────────────────────────────────────── */
  function tarifSecici(kap) {
    var ara = kap.querySelector('.acilir-arama');
    var yuzey = kap.querySelector('.acilir-yuzey');
    if (!ara || !yuzey) return;
    var zamanlayici = null;
    var istek = 0;
    yuzey.id = yuzey.id || kap.id + 'Liste';
    ara.setAttribute('aria-controls', yuzey.id);
    ara.setAttribute('aria-autocomplete', 'list');
    function kapat() { yuzey.hidden = true; ara.setAttribute('aria-expanded', 'false'); }
    function goster() { yuzey.hidden = false; ara.setAttribute('aria-expanded', 'true'); }
    function bos(metin) {
      var b = document.createElement('div');
      b.className = 'acilir-bos';
      b.textContent = metin;
      yuzey.replaceChildren(b);
      goster();
    }
    function doldur(liste) {
      yuzey.replaceChildren();
      liste.forEach(function (k) {
        var o = document.createElement('button');
        o.type = 'button';
        o.className = 'acilir-kalem';
        o.setAttribute('role', 'option');
        o.setAttribute('aria-selected', 'false');
        o.setAttribute('data-nd-tarif-id', String(k.id));
        o.textContent = k.ad;
        yuzey.appendChild(o);
      });
      if (!yuzey.children.length) { bos('Eşleşen tarif yok.'); return; }
      goster();
    }
    function sorgula() {
      var q = ara.value.trim();
      if (q.length < 2) { kapat(); return; }
      var no = ++istek;
      var adres = kap.getAttribute('data-ara-adres');
      fetch(adres + (adres.indexOf('?') === -1 ? '?' : '&') + 'q=' + encodeURIComponent(q), { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
        .then(function (y) { if (!y.ok) throw new Error(String(y.status)); return y.json(); })
        .then(function (liste) { if (no === istek) doldur(liste); })
        .catch(function () { if (no === istek) bos('Arama yapılamadı; yeniden dene.'); });
    }
    function git(o) {
      var adres = kap.getAttribute('data-git');
      window.location.href = adres + (adres.indexOf('?') === -1 ? '?' : '&') + 'tarif=' + encodeURIComponent(o.getAttribute('data-nd-tarif-id'));
    }
    function icinde(e) { return e.target instanceof Element && kap.contains(e.target); }
    /* Kitin `.coklu-secim` dinleyicileri bu yüzeye girmez (yakalama evresinde durdurulur). */
    document.addEventListener('input', function (e) {
      if (e.target !== ara) return;
      e.stopImmediatePropagation();
      clearTimeout(zamanlayici);
      zamanlayici = setTimeout(sorgula, 250);
    }, true);
    ['focusin', 'mousedown'].forEach(function (tur) {
      document.addEventListener(tur, function (e) {
        if (!icinde(e)) { if (tur === 'focusin') kapat(); return; }
        e.stopImmediatePropagation();
        if (tur === 'mousedown' && e.target.closest('[data-nd-tarif-id]')) e.preventDefault();
      }, true);
    });
    document.addEventListener('click', function (e) {
      if (!icinde(e)) { kapat(); return; }
      e.stopImmediatePropagation();
      var o = e.target.closest('[data-nd-tarif-id]');
      if (o) { e.preventDefault(); git(o); } else ara.focus();
    }, true);
    document.addEventListener('keydown', function (e) {
      if (!icinde(e)) return;
      e.stopImmediatePropagation();
      if (e.key === 'Escape') { e.preventDefault(); kapat(); return; }
      if (e.target === ara && e.key === 'Enter') {
        e.preventDefault();
        var ilk = yuzey.hidden ? null : yuzey.querySelector('[data-nd-tarif-id]');
        if (ilk) git(ilk);
      }
    }, true);
  }

  /* ── 4 · Düzenleyici ──────────────────────────────────────────────── */
  function duzenleyici(nd, form) {
    var K = window.DM_NOKTA_KATMANI;
    if (!K) return;
    var saltOkunur = nd.hasAttribute('data-nd-salt-okunur') || form.hasAttribute('data-salt-okunur');
    var kaplar = { masaustu: nd.querySelector('[data-nd-cerceve="masaustu"]'), mobil: nd.querySelector('[data-nd-cerceve="mobil"]') };
    var katmanlar = { masaustu: kaplar.masaustu.querySelector('[data-rk-nk]'), mobil: kaplar.mobil.querySelector('[data-rk-nk]') };
    var alanKap = form.querySelector('[data-nd-alanlar-kap]');
    var secimYok = alanKap.querySelector('[data-nd-secim-yok]');
    var liste = nd.querySelector('[data-nd-liste]');
    var listeBos = nd.querySelector('[data-nd-liste-bos]');
    var noktaSablon = nd.querySelector('template[data-nd-nokta-sablon]');
    var alanSablon = alanKap.querySelector('template[data-nd-alan-sablon]');
    var onizleme = false;
    var surukle = null;
    var sonSurukleme = 0;
    var sayac = 0;
    alanKap.querySelectorAll('[data-nd-alanlar]').forEach(function (f) {
      var m = /^y(\d+)$/.exec(f.getAttribute('data-nd-alanlar'));
      if (m) sayac = Math.max(sayac, Number(m[1]));
    });

    function alanlar(a) { return alanKap.querySelector('[data-nd-alanlar="' + kacis(a) + '"]'); }
    function noktalar(a) { return nd.querySelectorAll('.rk-nk-nokta[data-rk-nk-anahtar="' + kacis(a) + '"]'); }
    function cip(a) { return liste.querySelector('[data-nd-sec="' + kacis(a) + '"]'); }
    function girdi(a, ad) { var f = alanlar(a); return f ? f.querySelector('[data-nd-' + ad + ']') : null; }
    function cerceveOf(el) { var k = el.closest('[data-nd-cerceve]'); return k ? k.getAttribute('data-nd-cerceve') : 'masaustu'; }

    function konumla() {
      K.konumla(katmanlar.masaustu);
      K.konumla(katmanlar.mobil);
      /* Mobil kırpımın dışında kalan noktanın alan grubunda uyarı. */
      alanKap.querySelectorAll('[data-nd-alanlar]').forEach(function (f) {
        var a = f.getAttribute('data-nd-alanlar');
        var n = katmanlar.mobil.querySelector('.rk-nk-nokta[data-rk-nk-anahtar="' + kacis(a) + '"]');
        var u = f.querySelector('[data-nd-disarida]');
        if (u) u.hidden = !(n && n.classList.contains('rk-nk-disarida'));
      });
    }

    function sec(a, odak) {
      nd.querySelectorAll('.rk-nk-nokta.nd-secili').forEach(function (n) { n.classList.remove('nd-secili'); });
      liste.querySelectorAll('[data-nd-sec]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-nd-sec') === a)); });
      alanKap.querySelectorAll('[data-nd-alanlar]').forEach(function (f) { f.hidden = f.getAttribute('data-nd-alanlar') !== a; });
      if (secimYok) secimYok.hidden = !!a;
      if (!a) return;
      noktalar(a).forEach(function (n) { n.classList.add('nd-secili'); });
      if (odak) {
        var n = katmanlar[odak].querySelector('.rk-nk-nokta[data-rk-nk-anahtar="' + kacis(a) + '"] > summary');
        if (n) n.focus({ preventScroll: true });
      }
    }

    /* Konum: çerçevenin gizli alanı ve iki çerçevedeki noktanın verisi birlikte yazılır. */
    function konumYaz(a, cerceve, b) {
      var mobil = cerceve === 'mobil';
      var gx = girdi(a, mobil ? 'mx' : 'x'), gy = girdi(a, mobil ? 'my' : 'y');
      if (!gx || !gy) return;
      gx.value = String(b[0]);
      gy.value = String(b[1]);
      noktalar(a).forEach(function (n) {
        n.setAttribute(mobil ? 'data-mx' : 'data-x', String(b[0]));
        n.setAttribute(mobil ? 'data-my' : 'data-y', String(b[1]));
      });
      if (mobil) { var s = girdi(a, 'mobil-sifirla'); if (s) s.hidden = false; }
      konumla();
    }

    function mobilSifirla(a) {
      var gx = girdi(a, 'mx'), gy = girdi(a, 'my');
      if (gx) gx.value = '';
      if (gy) gy.value = '';
      noktalar(a).forEach(function (n) { n.setAttribute('data-mx', ''); n.setAttribute('data-my', ''); });
      var s = girdi(a, 'mobil-sifirla');
      if (s) s.hidden = true;
      konumla();
    }

    /* Satılmamışta "Salça · 12 tarifte", satılmışta ürün; nokta ve listedeki adı alanlardan canlı. */
    function onizlemeGuncelle(a) {
      var f = alanlar(a);
      if (!f) return;
      var malzeme = f.querySelector('[data-nd-malzeme]');
      var opt = malzeme && malzeme.selectedOptions[0];
      var malzemeAdi = malzeme && malzeme.value && opt ? opt.textContent.replace(/ \(listede değil\)$/, '') : '';
      var sayi = malzeme && malzeme.value && opt ? Number(opt.getAttribute('data-sayi')) || 0 : 0;
      var etiket = (f.querySelector('[data-nd-etiket]').value || '').trim() || malzemeAdi;
      var satilmis = f.querySelector('[data-nd-bag]').value !== 'malzeme';
      var urunAdi = (f.querySelector('[data-nd-urun-adi]').value || '').trim();
      var dugme = f.querySelector('[data-nd-dugme]');
      var dugmeYazi = dugme && dugme.selectedOptions[0] ? dugme.selectedOptions[0].textContent : '';
      var hedef = (f.querySelector('[data-nd-hedef]').value || '').trim() || (f.querySelector('[data-nd-baglanti]').value || '').trim();
      var pasif = f.querySelector('[data-nd-durum]').value === 'pasif';
      var urunResmi = f.querySelector('.nd-urun [data-rol="gorsel-onizleme-resim"]');
      var urunAdresi = urunResmi && urunResmi.getAttribute('src');
      f.querySelector('[data-nd-urun]').hidden = !satilmis;
      var yazi = f.querySelector('[data-nd-onizleme]');
      if (yazi) yazi.textContent = (etiket || 'Malzeme') + (sayi ? ' · ' + sayi + ' tarifte' : '');
      noktalar(a).forEach(function (n) {
        n.classList.toggle('rk-nk-satilmis', satilmis);
        n.classList.toggle('rk-nk-organik', !satilmis);
        n.classList.toggle('rk-nk-pasif', pasif);
        n.querySelector('summary').setAttribute('aria-label', satilmis ? 'Sponsorlu · ' + (urunAdi || etiket) : etiket + (sayi ? ' · ' + sayi + ' tarifte' : ''));
        n.querySelector('.rk-nk-ad').textContent = satilmis ? (urunAdi || etiket) : etiket;
        var sy = n.querySelector('.rk-nk-sayi');
        if (sy) { sy.textContent = sayi + ' tarifte'; sy.hidden = satilmis || !sayi; }
        var kart = n.querySelector('.rk-nk-kart');
        if (!kart) return;
        kart.hidden = !satilmis;
        kart.querySelector('.rk-nk-urun-adi').textContent = urunAdi || etiket;
        var urun = kart.querySelector('.rk-nk-urun');
        if (urun) {
          urun.hidden = !urunAdresi;
          var img = urun.querySelector('img');
          if (urunAdresi) img.setAttribute('src', urunAdresi); else img.removeAttribute('src');
        }
        var cta = kart.querySelector('.rk-nk-cta');
        if (cta) {
          cta.textContent = dugmeYazi + ' →';
          cta.hidden = !hedef;
          if (hedef) {
            cta.setAttribute('href', hedef);
            if (/^https?:\/\//i.test(hedef)) { cta.setAttribute('target', '_blank'); cta.setAttribute('rel', 'sponsored noopener'); } else { cta.removeAttribute('target'); cta.removeAttribute('rel'); }
          } else cta.removeAttribute('href');
        }
      });
      var c = cip(a);
      if (c) c.querySelector('[data-nd-ad]').textContent = etiket || 'Malzeme seçilmedi';
    }

    function listeyeEkle(a) {
      var li = document.createElement('li');
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'dugme hayalet kucuk';
      b.setAttribute('data-nd-sec', a);
      b.setAttribute('aria-pressed', 'false');
      var no = document.createElement('b');
      no.setAttribute('data-nd-no', '');
      no.textContent = '+';
      var ad = document.createElement('span');
      ad.setAttribute('data-nd-ad', '');
      ad.textContent = 'Malzeme seçilmedi';
      b.append(no, ' ', ad);
      li.appendChild(b);
      liste.appendChild(li);
      if (listeBos) listeBos.hidden = true;
    }

    function ekle(b) {
      var a = 'y' + (++sayac);
      var t = document.createElement('template');
      t.innerHTML = alanSablon.innerHTML.split('__K__').join(a);
      var f = t.content.querySelector('[data-nd-alanlar]');
      if (!f) return;
      alanKap.insertBefore(f, alanSablon);
      f.querySelector('[data-nd-x]').value = String(b[0]);
      f.querySelector('[data-nd-y]').value = String(b[1]);
      ['masaustu', 'mobil'].forEach(function (c) {
        var n = noktaSablon.content.querySelector('.rk-nk-nokta').cloneNode(true);
        n.setAttribute('data-rk-nk-anahtar', a);
        n.setAttribute('name', 'nd-yeni-' + c);
        n.setAttribute('data-x', String(b[0]));
        n.setAttribute('data-y', String(b[1]));
        n.setAttribute('data-mx', '');
        n.setAttribute('data-my', '');
        var no = n.querySelector('.rk-nk-no');
        if (no) no.textContent = '+';
        katmanlar[c].appendChild(n);
      });
      listeyeEkle(a);
      onizlemeGuncelle(a);
      konumla();
      sec(a, 'masaustu');
    }

    function bagGuncelle(f) {
      var bag = f.querySelector('[data-nd-bag]').value;
      var urunAlanlari = f.querySelector('[data-nd-urun-alanlari]');
      if (urunAlanlari) urunAlanlari.hidden = bag === 'marka';
      var veren = f.querySelector('[data-nd-veren]');
      if (veren) veren.hidden = !(bag === 'marka' || (bag === 'urun' && veren.hasAttribute('data-nd-rezervasyonlu')));
      var dugme = f.querySelector('[data-nd-dugme]');
      var izinli = null;
      try { izinli = JSON.parse(dugme.getAttribute('data-nd-dugmeler') || '{}')[bag]; } catch (h) { izinli = null; }
      if (izinli) {
        Array.prototype.forEach.call(dugme.options, function (o) {
          var uygun = izinli.indexOf(o.value) !== -1;
          o.hidden = !uygun;
          o.disabled = !uygun;
        });
        if (izinli.indexOf(dugme.value) === -1) dugme.value = izinli[0];
      }
      var hedef = f.querySelector('[data-nd-hedef]');
      hedef.setAttribute('placeholder', hedef.getAttribute(bag === 'marka' ? 'data-yer-marka' : 'data-yer-urun') || '');
    }

    function sil(a) {
      var f0 = alanlar(a);
      if (f0 && f0.hasAttribute('data-nd-silinemez')) {
        if (typeof window.DM_TOAST === 'function') window.DM_TOAST(f0.getAttribute('data-nd-silinemez'), 'hata');
        return;
      }
      var c = cip(a);
      var ad = c ? c.textContent.replace(/\s+/g, ' ').trim() : 'Nokta';
      onay('Nokta silinsin mi?', '“' + ad + '” formdan çıkar; Kaydet\'e basınca kalıcı olarak silinir.', 'Sil', function () {
        noktalar(a).forEach(function (n) { n.remove(); });
        var f = alanlar(a);
        if (f) f.remove();
        if (c) c.closest('li').remove();
        if (listeBos) listeBos.hidden = !!liste.querySelector('[data-nd-sec]');
        sec(null);
      });
    }

    function onizlemeKipi(acik) {
      onizleme = acik;
      nd.classList.toggle('nd-onizleme', acik);
      ['masaustu', 'mobil'].forEach(function (c) {
        katmanlar[c].setAttribute('data-rk-nk-kip', acik ? 'onizleme' : 'duzenleme');
        katmanlar[c].querySelectorAll('.rk-nk-nokta[open]').forEach(function (n) { n.open = false; });
      });
      var d = nd.querySelector('[data-nd-onizle]');
      d.setAttribute('aria-pressed', String(acik));
      d.querySelector('[data-nd-onizle-yazi]').textContent = acik ? 'Düzenlemeye dön' : 'Sitedeki gibi önizle';
      konumla();
    }

    /* Görsel alanındaki önizleme (seçilen dosya ya da kayıtlı görsel) çerçevelere de yazılır. */
    function cerceveResmi() {
      var masa = form.querySelector('#ndGorsel') && form.querySelector('#ndGorsel').closest('[data-gorsel-alani]');
      var mob = form.querySelector('#ndMobilGorsel') && form.querySelector('#ndMobilGorsel').closest('[data-gorsel-alani]');
      if (!masa) return;
      var src = function (kutu) { var i = kutu && kutu.querySelector('[data-rol="gorsel-onizleme-resim"]'); return i ? i.getAttribute('src') : null; };
      var m = src(masa), mb = src(mob) || m;
      [['masaustu', m], ['mobil', mb]].forEach(function (p) {
        var img = katmanlar[p[0]].querySelector('.rk-nk-gorsel');
        if (!img || !p[1] || img.getAttribute('src') === p[1]) return;
        img.onload = konumla;
        img.setAttribute('src', p[1]);
      });
      nd.querySelectorAll('[data-nd-gorselsiz]').forEach(function (p) { p.hidden = !!m; });
    }
    var gozcu = new MutationObserver(function (kayitlar) {
      var cerceve = false;
      kayitlar.forEach(function (k) {
        if (!k.target.matches || !k.target.matches('[data-rol="gorsel-onizleme-resim"]')) return;
        var f = k.target.closest('[data-nd-alanlar]');
        if (f) onizlemeGuncelle(f.getAttribute('data-nd-alanlar')); else cerceve = true;
      });
      if (cerceve) cerceveResmi();
    });
    gozcu.observe(form, { subtree: true, attributes: true, attributeFilter: ['src'] });

    /* ── Olaylar ── */
    kaplar.masaustu.addEventListener('click', function (e) {
      if (onizleme || saltOkunur || e.target.closest('.rk-nk-nokta')) return;
      if (Date.now() - sonSurukleme < 300) return;
      var o = K.olcu(katmanlar.masaustu);
      if (!o) return;
      var r = katmanlar.masaustu.getBoundingClientRect();
      ekle(K.bindeye(o, e.clientX - r.left, e.clientY - r.top));
    });

    nd.addEventListener('pointerdown', function (e) {
      if (onizleme || e.button !== 0) return;
      var n = e.target.closest && e.target.closest('.rk-nk-nokta');
      if (!n || !nd.contains(n)) return;
      var c = cerceveOf(n);
      var a = n.getAttribute('data-rk-nk-anahtar');
      e.preventDefault();
      sec(a, c);
      if (saltOkunur) return;
      var r = katmanlar[c].getBoundingClientRect();
      var ozet = n.querySelector('summary');
      surukle = { n: n, a: a, c: c, id: e.pointerId, x0: e.clientX, y0: e.clientY, oynadi: false,
        dx: e.clientX - r.left - parseFloat(n.style.left || '0'), dy: e.clientY - r.top - parseFloat(n.style.top || '0') };
      ozet.setPointerCapture(e.pointerId);
    });
    nd.addEventListener('pointermove', function (e) {
      if (!surukle || e.pointerId !== surukle.id) return;
      if (!surukle.oynadi && Math.abs(e.clientX - surukle.x0) + Math.abs(e.clientY - surukle.y0) < 3) return;
      surukle.oynadi = true;
      surukle.n.classList.add('nd-surukleniyor');
      var katman = katmanlar[surukle.c];
      var o = K.olcu(katman);
      if (!o) return;
      var r = katman.getBoundingClientRect();
      var px = sinirla(e.clientX - r.left - surukle.dx, 0, o.g);
      var py = sinirla(e.clientY - r.top - surukle.dy, 0, o.y);
      konumYaz(surukle.a, surukle.c, K.bindeye(o, px, py));
    });
    function birak(e) {
      if (!surukle || e.pointerId !== surukle.id) return;
      surukle.n.classList.remove('nd-surukleniyor');
      if (surukle.oynadi) sonSurukleme = Date.now();
      surukle = null;
    }
    nd.addEventListener('pointerup', birak);
    nd.addEventListener('pointercancel', birak);

    nd.addEventListener('keydown', function (e) {
      var ozet = e.target.closest && e.target.closest('.rk-nk-nokta > summary');
      if (!ozet || !nd.contains(ozet) || onizleme) return;
      var n = ozet.parentElement;
      var a = n.getAttribute('data-rk-nk-anahtar');
      var c = cerceveOf(n);
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sec(a, c); return; }
      if (saltOkunur) return;
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); sil(a); return; }
      var adim = e.shiftKey ? 10 : 1;
      var d = { ArrowLeft: [-adim, 0], ArrowRight: [adim, 0], ArrowUp: [0, -adim], ArrowDown: [0, adim] }[e.key];
      if (!d) return;
      e.preventDefault();
      var o = K.olcu(katmanlar[c]);
      if (!o) return;
      var g = K.gorunenBinde(o);
      var b = K.binde(n, c === 'mobil');
      sec(a);
      konumYaz(a, c, [sinirla(b[0] + d[0], Math.max(0, g.x0), Math.min(1000, g.x1)), sinirla(b[1] + d[1], Math.max(0, g.y0), Math.min(1000, g.y1))]);
      ozet.focus({ preventScroll: true });
    });

    liste.addEventListener('click', function (e) {
      var b = e.target.closest('[data-nd-sec]');
      if (b) sec(b.getAttribute('data-nd-sec'), 'masaustu');
    });

    alanKap.addEventListener('click', function (e) {
      var f = e.target.closest('[data-nd-alanlar]');
      if (!f) return;
      var a = f.getAttribute('data-nd-alanlar');
      if (e.target.closest('[data-nd-nokta-sil]')) { e.preventDefault(); sil(a); }
      else if (e.target.closest('[data-nd-mobil-sifirla]')) { e.preventDefault(); mobilSifirla(a); }
    });
    ['input', 'change'].forEach(function (tur) {
      alanKap.addEventListener(tur, function (e) {
        var f = e.target.closest && e.target.closest('[data-nd-alanlar]');
        if (!f) return;
        if (tur === 'change' && e.target.hasAttribute('data-nd-bag')) bagGuncelle(f);
        onizlemeGuncelle(f.getAttribute('data-nd-alanlar'));
      });
    });

    nd.querySelector('[data-nd-onizle]').addEventListener('click', function () { onizlemeKipi(!onizleme); });

    /* Hatayla dönen formda hatalı noktanın alanları açık gelir. */
    var hatali = alanKap.querySelector('[data-nd-alanlar] [data-form-hata]');
    alanKap.querySelectorAll('[data-nd-alanlar]').forEach(function (f) { onizlemeGuncelle(f.getAttribute('data-nd-alanlar')); });
    cerceveResmi();
    konumla();
    if (hatali) sec(hatali.closest('[data-nd-alanlar]').getAttribute('data-nd-alanlar'));
  }
}());
