/* kaynak: DadaGastro@f38af276fe:public/f5/yonetim-tekrarli-grup.js · uyarlama: metinler Türkçe dışı diyetisyen paneli dilinde `window.DM_PANEL_METIN`den (YH-3b site taraması 4b); sözlük yokken bugünkü Türkçe metin */
/**
 * TEKRARLI GRUP — SÜRÜCÜ (Beyar, 28 Eyl). Bileşen: `parcalar/yonetim/tekrarli-grup.blade.php`.
 *
 * `[data-tekrarli-grup]` taşıyan her listeyi sürer; hangi formda durduğuna bakmaz. Grup iç içe
 * olabilir (bölüm → maddeler): her denetim en yakın grubuna, her öğe kendi listesine aittir.
 *
 * · Ekle — `<template data-tekrarli-sablon>`dan yeni öğe. `__OGE__` her öznitelikte tekil bir
 *   anahtara döner (id · for · aria · ad). Öğedeki bilinen iç bileşenler kurulur (`icKur`) ve
 *   gruptan `tekrarli-grup:eklendi` yayılır (`detail.oge`, `detail.grup`).
 * · Sil — dolu öğe onay ister, boş öğe doğrudan gider (kitin L10 kuralı); bildirimdeki
 *   "Geri al" öğeyi eski yerine koyar. Kayıt formun "Kaydet"iyle yapılır.
 * · Sırala — tutamakla sürükle-bırak: öğe sürüklenirken yerinde durur, bırakma çizgisi yeri
 *   gösterir, bırakınca bir kez taşınır. Tutamak odaktayken ↑ ↓ Home End; tıklama bir aşağı,
 *   sonuncuda başa (kitin tutamak sözleşmesi, `admin-kit.js` L10).
 * · Her değişiklikte — numara, başlık ("Hızlı çözüm 3"), tutamağın ve silin adı, sayaç, sınır
 *   (Ekle/Sil `aria-disabled` + sebep ipucu) ve alan adları DOM sırasıyla (`<ad>[0][<alan>]` …);
 *   gruptan `tekrarli-grup:degisti` yayılır (`detail.islem`: ekle · sil · tasi · geri-al).
 *
 * Kitin tekrarlayıcısı bu listelere girmez: markup `data-eylem`/`data-islem` taşımaz, satır
 * `data-tekrar-kuruldu` ile L10 benimsemesinin dışındadır. İki sebep: kitin L10'u satırı
 * sürüklerken DOM'da canlı taşır — TinyMCE'nin iframe'i DOM'da taşınınca yeniden yüklenir ve
 * editör boşalır (TinyMCE'nin bilinen davranışı; burada tarayıcıda ölçülmedi); kitin §24'ü
 * `.tutamak`ta ok tuşunu da yürütür (Y05 A2 ölçtü: bir basışta iki basamak). Ok tuşu bu
 * yüzden yakalama evresinde burada durdurulur.
 *
 * Öğe taşınırken ya da silinirken içindeki TinyMCE editörleri değerleri korunarak kaldırılır
 * ve kitin kendi ucuyla (`DM_EDITOR_KLON`) yeniden kurulur.
 */
(function () {
  'use strict';
  if (window.__DM_TEKRARLI_GRUP) return;
  window.__DM_TEKRARLI_GRUP = true;

  var JETON = /__OGE__/g;
  var sayac = 0;
  var suruk = null;      /* sürüklenen öğe */
  var birak = null;      /* {oge, yer: 'once'|'sonra'} */

  function toast(metin, tur) { return typeof window.DM_TOAST === 'function' ? window.DM_TOAST(metin, tur) : null; }
  /* Panel dilindeki metin (`panel/diet-ek.js` `DM_PANEL_T` ile aynı sözleşme; bu betik ondan bağımsız da yüklenir). */
  function t(anahtar, tr, degerler) {
    var sozluk = window.DM_PANEL_METIN;
    var s = (sozluk && typeof sozluk[anahtar] === 'string') ? sozluk[anahtar] : tr;
    return degerler ? s.replace(/:([a-z]+)/g, function (m, ad) { return Object.prototype.hasOwnProperty.call(degerler, ad) ? String(degerler[ad]) : m; }) : s;
  }
  function yakin(el, secici) { return el && el.closest ? el.closest(secici) : null; }

  function grubu(el) { return yakin(el, '[data-tekrarli-grup]'); }
  function ogesi(el) { return yakin(el, '[data-tekrarli-oge]'); }
  function ogeGrubu(oge) { return oge && oge.parentElement ? grubu(oge.parentElement) : null; }
  function listesi(grup) { return grup.querySelector(':scope > [data-tekrarli-liste]'); }
  function ogeleri(grup) {
    var l = grup ? listesi(grup) : null;
    return l ? [].filter.call(l.children, function (c) { return c.hasAttribute('data-tekrarli-oge'); }) : [];
  }
  function sinir(grup, ad) {
    var v = grup.getAttribute(ad);
    return v === null || v === '' ? null : parseInt(v, 10);
  }
  function enAz(grup) { return sinir(grup, 'data-en-az') || 0; }
  function enCok(grup) { return sinir(grup, 'data-en-cok'); }
  function kokGrup(grup) {
    var ust;
    while ((ust = grup.parentElement ? grubu(grup.parentElement) : null)) grup = ust;
    return grup;
  }
  /* Öğenin içindeki gruplar — yalnız doğrudan bu öğeye ait olanlar. */
  function icGruplar(oge) {
    return [].filter.call(oge.querySelectorAll('[data-tekrarli-grup]'), function (g) {
      return ogesi(g.parentElement) === oge;
    });
  }

  /* ── ADLAR ────────────────────────────────────────────────────────────
     Grubun tam adı: kök grupta `data-ad`; iç grupta üst öğenin öneki + `[ad]`. Öğenin
     alanları `<tam ad>[<sıra>]` ile başlar; sıra DOM'dan okunur, eski dizin ne olursa
     olsun (şablondaki anahtar dahil) yeniden yazılır. Yukarıdan aşağı: iç öğenin adı
     üst öğenin sırasını da taşır. */
  function tamAd(grup) {
    var ust = grup.parentElement ? ogesi(grup.parentElement) : null;
    var ad = grup.getAttribute('data-ad');
    return ust ? onek(ust) + '[' + ad + ']' : ad;
  }
  function onek(oge) {
    var g = ogeGrubu(oge);
    return tamAd(g) + '[' + ogeleri(g).indexOf(oge) + ']';
  }
  function adlariYaz(grup) {
    var ad = tamAd(grup);
    ogeleri(grup).forEach(function (oge, i) {
      [].forEach.call(oge.querySelectorAll('[name]'), function (el) {
        var n = el.getAttribute('name');
        if (n.indexOf(ad + '[') !== 0) return;
        var son = n.indexOf(']', ad.length);
        if (son === -1) return;
        var yeni = ad + '[' + i + ']' + n.slice(son + 1);
        if (yeni !== n) el.setAttribute('name', yeni);
      });
      icGruplar(oge).forEach(adlariYaz);
    });
  }

  /* ── GÖRÜNÜM: numara · başlık · adlar · sayaç · sınır ──────────────── */
  function ipucu(el, eylem, nesne) {
    el.setAttribute('data-ipucu-eylem', eylem);
    el.setAttribute('data-ipucu-nesne', nesne);
    el.setAttribute('data-ipucu', eylem + ' · ' + nesne);
  }
  function ipucuKaldir(el) {
    el.removeAttribute('data-ipucu');
    el.removeAttribute('data-ipucu-eylem');
    el.removeAttribute('data-ipucu-nesne');
  }
  function pasifYap(el, pasif, nedenId) {
    if (pasif) {
      el.setAttribute('aria-disabled', 'true');
      if (document.getElementById(nedenId)) el.setAttribute('aria-describedby', nedenId);
    } else {
      el.removeAttribute('aria-disabled');
      if (el.getAttribute('aria-describedby') === nedenId) el.removeAttribute('aria-describedby');
    }
  }
  function basligi(grup, i) { return grup.getAttribute('data-oge-adi') + ' ' + (i + 1); }

  function ogeYaz(grup, oge, i, n) {
    var baslik = basligi(grup, i);
    var no = oge.querySelector(':scope > [data-tekrarli-no]');
    if (no) no.textContent = String(i + 1);
    var b = oge.querySelector(':scope > .adim-govde > .tur-rozeti > [data-tekrarli-baslik]');
    if (b) b.textContent = baslik;
    var tut = oge.querySelector(':scope > .adim-yan > [data-tekrarli-tutamak]');
    if (tut) {
      /* Tek öğeli listede sıralanacak bir şey yok; tutamak da yok (kitin L10 kuralı). */
      tut.hidden = n < 2;
      tut.setAttribute('aria-label', t('sirala_aria', 'Sırala · :ad · yukarı ve aşağı ok tuşlarıyla taşınır', { ad: baslik }));
      ipucu(tut, t('sirala', 'Sırala'), t('sirala_ipucu', ':ad · tıkla bir aşağı, sürükle ya da ok tuşlarıyla serbest', { ad: baslik }));
    }
    var sil = oge.querySelector(':scope > .adim-yan > [data-tekrarli-sil]');
    if (sil) {
      var pasif = n <= enAz(grup);
      sil.setAttribute('aria-label', t('sil_aria', 'Sil · :ad', { ad: baslik }));
      pasifYap(sil, pasif, grup.id + '-sil-neden');
      if (pasif) ipucu(sil, t('silinemez', 'Silinemez'), grup.getAttribute('data-sil-neden'));
      else ipucu(sil, t('sil', 'Sil'), baslik);
    }
  }

  function gorunumYaz(grup) {
    var liste = ogeleri(grup);
    var n = liste.length;
    liste.forEach(function (oge, i) {
      ogeYaz(grup, oge, i, n);
      icGruplar(oge).forEach(gorunumYaz);
    });
    var s = grup.querySelector(':scope > .alan-etiket > [data-tekrarli-sayac]');
    if (s) s.textContent = n + ' ' + grup.getAttribute('data-birim');
    var bos = grup.querySelector(':scope > [data-tekrarli-bos]');
    if (bos) bos.hidden = n > 0;
    var satir = grup.querySelector(':scope > [data-tekrarli-ekle-satiri]');
    if (satir) {
      satir.hidden = n === 0;
      var cok = enCok(grup);
      var dolu = cok !== null && n >= cok;
      [].forEach.call(satir.querySelectorAll('[data-tekrarli-ekle]'), function (d) {
        pasifYap(d, dolu, grup.id + '-ekle-neden');
        if (dolu) ipucu(d, 'Eklenemez', grup.getAttribute('data-ekle-neden'));
        else ipucuKaldir(d);
      });
    }
  }

  function tazele(grup) {
    var kok = kokGrup(grup);
    adlariYaz(kok);
    gorunumYaz(kok);
  }

  function degisti(grup, oge, islem) {
    grup.dispatchEvent(new CustomEvent('tekrarli-grup:degisti', {
      bubbles: true, detail: { grup: grup, oge: oge, islem: islem }
    }));
  }

  /* Ekran okuyucuya kısa durum cümlesi — aynı cümle ardı ardına da okunsun diye önce boşalır. */
  function duyur(grup, metin) {
    var d = grup.querySelector(':scope > [data-tekrarli-duyuru]');
    if (!d) return;
    d.textContent = '';
    setTimeout(function () { d.textContent = metin; }, 60);
  }

  /* Öğenin iletilerdeki adı: yazılmış ilk başlık ("“Tarif ve püf noktası yayını”"), yoksa sıra başlığı. */
  function etiketi(oge) {
    var g = ogeGrubu(oge);
    var alan = oge.querySelector(':scope > .adim-govde input[type="text"]:not([data-ikon])');
    var v = alan ? (alan.value || '').replace(/\s+/g, ' ').trim() : '';
    if (v) return '“' + (v.length > 60 ? v.slice(0, 59) + '…' : v) + '”';
    return basligi(g, ogeleri(g).indexOf(oge));
  }

  /* ── İÇ BİLEŞENLER ────────────────────────────────────────────────────
     Ölçüldü (kod okunarak, 28 Eyl):
       ortak görsel alanı  olay yetkisiyle çalışır (belgeye bağlı dinleyiciler) — kurulum yok
       ikon seçici (L3)    öğe başına kurulur → `DM_L_KUR(kok)` (kitin "klondan sonra" ucu)
       girdi maskesi       `DM_GIRDI_KUR(kok)` · çoklu seçim `DM_COKLU_KUR()` (tekrar çağrılabilir)
       zengin metin        TinyMCE öğe başına → `DM_EDITOR_KLON(kok)` (kitin klon ucu)
       dil rayı (K12)      grubun dinleyicisiyle çalışır; depolar şablonda basılı, işaretler burada
       tarih-saat seçici   yalnız sayfa açılışında kurulur, kitte dışa açık uç YOK — yeni öğede
                           kurulmaz (rapor: kanona `DM_TARIH_KUR(kok)` önerisi). */
  function kit(ad) { return typeof window[ad] === 'function' ? window[ad] : null; }
  function dene(is) { try { is(); } catch (h) { if (window.console) console.warn('[tekrarli-grup]', h); } }

  function icKur(oge) {
    dene(function () { if (kit('DM_L_KUR')) window.DM_L_KUR(oge); });
    dene(function () { if (kit('DM_GIRDI_KUR')) window.DM_GIRDI_KUR(oge); });
    dene(function () { if (kit('DM_COKLU_KUR') && oge.querySelector('.coklu-secim')) window.DM_COKLU_KUR(); });
    dene(function () { editorleriKur(oge, null); });
    dene(function () { if (kit('DM_IPUCU_KUR')) window.DM_IPUCU_KUR(oge); });
    /* K12: açılışta çevrilebilir alanı olmayan panoda (boş grup) kit rayı hiç kurmamıştı; ilk öğe gelince kurulur. */
    dene(function () { if (kit('DM_K12_KUR') && oge.querySelector('[data-dil]') && !yakin(oge, '[data-dil-kuruldu="1"]')) window.DM_K12_KUR(); });
    dene(function () { dilIsaretle(oge); });
  }

  /* K12: yeni alan grubun o anki dilinde doğar; etiketin dil işareti ve eksik çeviri
     rozeti kitin kendi yolundan (grubun `input` dinleyicisi) tazelenir. */
  function dilIsaretle(oge) {
    var kap = yakin(oge, '[data-dil-kuruldu="1"]');
    var kod = kap ? kap.getAttribute('data-dil-aktif') : null;
    if (!kod) return;
    var ilk = null;
    [].forEach.call(oge.querySelectorAll('[data-dil]'), function (el) {
      ilk = ilk || el;
      el.setAttribute('data-dil-su-an', kod);
      var alan = el.closest('.alan');
      if (!alan) return;
      alan.classList.add('alan-cevrilebilir');
      alan.setAttribute('data-dil-isaret', kod);
      var et = alan.querySelector('.alan-etiket');
      if (et) et.setAttribute('data-dil-isaret', kod);
    });
    if (ilk) ilk.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function dilRozetiTazele(grup) {
    var kap = yakin(grup, '[data-dil-kuruldu="1"]');
    var el = kap ? kap.querySelector('[data-dil]') : null;
    if (el) el.dispatchEvent(new Event('input', { bubbles: true }));
  }

  /* TinyMCE iframe'i DOM'da taşınınca ya da çıkarılınca yeniden yüklenir, editör boşalır: önce değer alınır, editör
     kaldırılır; öğe yerine oturunca kitin klon ucu yeniden kurar ve değer geri yazılır. */
  function editorleriBirak(oge) {
    return [].map.call(oge.querySelectorAll('textarea[data-editor]'), function (t) {
      var ed = window.tinymce && t.id ? window.tinymce.get(t.id) : null;
      if (!ed) return t.value;
      try { ed.save(); } catch (h) { /* editör yarım */ }
      var v = t.value;
      try { ed.remove(); } catch (h) { /* zaten kalkmış */ }
      return v;
    });
  }
  function editorleriKur(oge, degerler) {
    var alanlar = [].slice.call(oge.querySelectorAll('textarea[data-editor]'));
    if (!alanlar.length || !kit('DM_EDITOR_KLON') || !window.tinymce) return;
    var eskiId = alanlar.map(function (t) { return t.id; });
    window.DM_EDITOR_KLON(oge);
    alanlar.forEach(function (t, i) {
      var deger = degerler ? (degerler[i] || '') : '';
      t.value = deger;
      /* Kitin ucu kimliği yeniler; etiket yeni kimliğe bağlanır. */
      if (eskiId[i] && eskiId[i] !== t.id) {
        var et = oge.querySelector('label[for="' + eskiId[i] + '"]');
        if (et) et.setAttribute('for', t.id);
      }
      var ed = window.tinymce.get(t.id);
      if (!ed || !deger) return;
      var yukle = function () { if (ed.getContent() !== deger) ed.setContent(deger); };
      if (ed.initialized) yukle(); else ed.on('init', yukle);
    });
  }

  /* Şablondaki `<link>`/`<script>` (ör. görsel alanının `@once` bağları şablonun içinde
     basılmışsa) öğede kalmaz; sayfada yoksa `<head>`e bir kez eklenir. */
  function varliklariTasi(kok) {
    [].forEach.call(kok.querySelectorAll('link[rel="stylesheet"][href], script[src]'), function (v) {
      var bag = v.tagName === 'LINK';
      var adres = v.getAttribute(bag ? 'href' : 'src');
      if (!document.querySelector(bag ? 'link[rel="stylesheet"][href="' + adres + '"]' : 'script[src="' + adres + '"]')) {
        var yeni = document.createElement(bag ? 'link' : 'script');
        if (bag) { yeni.rel = 'stylesheet'; yeni.href = adres; } else { yeni.src = adres; }
        document.head.appendChild(yeni);
      }
      v.remove();
    });
  }

  function jetonDegistir(kok, anahtar) {
    var yuru = document.createTreeWalker(kok, NodeFilter.SHOW_ELEMENT);
    var el;
    while ((el = yuru.nextNode())) {
      for (var i = 0; i < el.attributes.length; i++) {
        var a = el.attributes[i];
        if (a.value.indexOf('__OGE__') !== -1) a.value = a.value.replace(JETON, anahtar);
      }
    }
  }

  /* ── EKLE ─────────────────────────────────────────────────────────── */
  function odakla(oge) {
    var h = oge.querySelector(':scope > .adim-govde input:not([type="hidden"]):not([type="file"]), :scope > .adim-govde select:not([hidden]), :scope > .adim-govde textarea:not([data-editor])');
    if (h) h.focus();
  }

  function ekle(grup) {
    var cok = enCok(grup);
    if (cok !== null && ogeleri(grup).length >= cok) { toast(grup.getAttribute('data-ekle-neden') + '.', 'uyari'); return; }
    var sablon = grup.querySelector(':scope > template[data-tekrarli-sablon]');
    var liste = listesi(grup);
    if (!sablon || !liste) return;
    var parca = document.importNode(sablon.content, true);
    jetonDegistir(parca, 'y' + Date.now().toString(36) + (++sayac));
    varliklariTasi(parca);
    var oge = parca.querySelector('[data-tekrarli-oge]');
    if (!oge) return;
    liste.appendChild(parca);
    tazele(grup);
    icKur(oge);
    grup.dispatchEvent(new CustomEvent('tekrarli-grup:eklendi', { bubbles: true, detail: { grup: grup, oge: oge } }));
    degisti(grup, oge, 'ekle');
    odakla(oge);
    duyur(grup, basligi(grup, ogeleri(grup).indexOf(oge)) + ' eklendi.');
  }

  /* ── SİL ──────────────────────────────────────────────────────────── */
  function doluMu(oge) {
    var yazili = function (v) { return String(v || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').trim() !== ''; };
    var dolu = [].some.call(oge.querySelectorAll('input, textarea, select'), function (x) {
      if (x.tagName === 'SELECT') return x.selectedIndex > 0;
      if (x.type === 'file') return !!(x.files && x.files.length);
      /* Gizli alanlardan yalnız dil deposu içeriktir (ikon, anahtar varsayılanla doğar). */
      if (x.type === 'hidden') return x.hasAttribute('data-dil-depo') && yazili(x.value);
      if (x.type === 'checkbox' || x.type === 'radio' || x.type === 'button' || x.type === 'submit') return false;
      return yazili(x.value);
    });
    return dolu || !!oge.querySelector('[data-gorsel-alani][data-ozel="1"]');
  }

  function geriAlDugmesi(t, is) {
    if (!t || !t.querySelector) return;
    /* Kitin toast'ı aynı metni yinelemez, var olanı döndürür: tek "Geri al" en son silineni geri alır. */
    var eski = t.querySelector('.toast-geri');
    if (eski) eski.remove();
    var d = document.createElement('button');
    d.type = 'button'; d.className = 'toast-geri'; d.textContent = t('geri_al', 'Geri al');
    d.addEventListener('click', function () { is(); if (t.remove) t.remove(); });
    var sp = t.querySelector('span');
    if (sp) sp.insertAdjacentElement('afterend', d); else t.appendChild(d);
  }

  function sil(oge) {
    var grup = ogeGrubu(oge);
    if (!grup) return;
    if (ogeleri(grup).length <= enAz(grup)) { toast(grup.getAttribute('data-sil-neden') + '.', 'uyari'); return; }
    var ad = etiketi(oge);
    function git() {
      var liste = oge.parentElement;
      var sonraki = oge.nextElementSibling;
      var sira = ogeleri(grup).indexOf(oge);
      var degerler = editorleriBirak(oge);
      oge.remove();
      tazele(grup);
      dilRozetiTazele(grup);
      degisti(grup, oge, 'sil');
      var kalan = ogeleri(grup);
      var yeni = kalan[sira] || kalan[sira - 1];
      var odak = yeni ? yeni.querySelector(':scope > .adim-yan > [data-tekrarli-sil]') : grup.querySelector(':scope > [data-tekrarli-bos] [data-tekrarli-ekle]');
      if (odak) odak.focus();
      duyur(grup, t('silindi', ':ad silindi.', { ad: ad }));
      geriAlDugmesi(toast(t('silindi', ':ad silindi.', { ad: ad })), function () {
        var cok = enCok(grup);
        if (cok !== null && ogeleri(grup).length >= cok) { toast(t('geri_alinamadi', ':neden; geri alınamadı.', { neden: grup.getAttribute('data-ekle-neden') }), 'uyari'); return; }
        if (sonraki && sonraki.parentElement === liste) liste.insertBefore(oge, sonraki);
        else liste.appendChild(oge);
        editorleriKur(oge, degerler);
        tazele(grup);
        dilRozetiTazele(grup);
        degisti(grup, oge, 'geri-al');
        toast(t('geri_alindi', ':ad geri alındı.', { ad: ad }));
      });
    }
    if (doluMu(oge) && kit('DM_ONAY')) {
      window.DM_ONAY(t('silinsin_mi', ':ad silinsin mi?', { ad: ad }),
        t('sil_aciklama', 'Öğe bütün dilleriyle listeden kalkar. Sayfa, Kaydet\'e basınca değişir.'),
        t('sil', 'Sil'), function (evet) { if (evet) git(); });
    } else {
      git();
    }
  }

  /* ── TAŞI ─────────────────────────────────────────────────────────── */
  function tasi(oge, once) {
    var liste = oge.parentElement;
    if (!liste || once === oge || once === oge.nextElementSibling) return false;
    var odak = oge.contains(document.activeElement) ? document.activeElement : null;
    var editorlu = !!oge.querySelector('textarea[data-editor]');
    var degerler = editorlu ? editorleriBirak(oge) : null;
    liste.insertBefore(oge, once);
    if (editorlu) editorleriKur(oge, degerler);
    if (odak && document.contains(odak)) odak.focus();
    var grup = ogeGrubu(oge);
    tazele(grup);
    degisti(grup, oge, 'tasi');
    duyur(grup, t('sirada', ':ad şimdi :n. sırada.', { ad: etiketi(oge), n: ogeleri(grup).indexOf(oge) + 1 }));
    return true;
  }

  /* ── TIKLAMA ──────────────────────────────────────────────────────── */
  document.addEventListener('click', function (e) {
    var d = yakin(e.target, '[data-tekrarli-ekle], [data-tekrarli-sil], [data-tekrarli-tutamak]');
    if (!d) return;
    e.preventDefault();
    if (d.hasAttribute('data-tekrarli-tutamak')) {
      var oge = ogesi(d);
      var kardes = ogeleri(ogeGrubu(oge));
      var i = kardes.indexOf(oge);
      if (kardes.length < 2 || i === -1) return;
      tasi(oge, i === kardes.length - 1 ? kardes[0] : kardes[i + 1].nextElementSibling);
      d.focus();
      return;
    }
    var grup = d.hasAttribute('data-tekrarli-sil') ? ogeGrubu(ogesi(d)) : grubu(d);
    if (!grup) return;
    /* Sınırdaki düğme odakta ve tıklanabilir kalır; tıklayınca sebebi söyler (dokunmatikte ipucu yok). */
    if (d.getAttribute('aria-disabled') === 'true') {
      toast(grup.getAttribute(d.hasAttribute('data-tekrarli-sil') ? 'data-sil-neden' : 'data-ekle-neden') + '.', 'uyari');
      return;
    }
    if (d.hasAttribute('data-tekrarli-sil')) sil(ogesi(d));
    else ekle(grup);
  });

  /* ── KLAVYE — tutamak odaktayken ↑ ↓ Home End ─────────────────────── */
  document.addEventListener('keydown', function (e) {
    var t = yakin(e.target, '[data-tekrarli-tutamak]');
    if (!t || ['ArrowUp', 'ArrowDown', 'Home', 'End'].indexOf(e.key) === -1) return;
    e.preventDefault();
    e.stopPropagation();          /* kitin §24'ü aynı basışı ikinci kez yürütmesin */
    var oge = ogesi(t);
    var grup = ogeGrubu(oge);
    var kardes = ogeleri(grup);
    var i = kardes.indexOf(oge);
    var once;
    if (e.key === 'ArrowUp') once = i > 0 ? kardes[i - 1] : undefined;
    else if (e.key === 'ArrowDown') once = i < kardes.length - 1 ? kardes[i + 1].nextElementSibling : undefined;
    else if (e.key === 'Home') once = i > 0 ? kardes[0] : undefined;
    else once = i < kardes.length - 1 ? null : undefined;
    if (once === undefined) { duyur(grup, i === 0 ? t('ilk_sirada', 'Zaten ilk sırada.') : t('son_sirada', 'Zaten son sırada.')); return; }
    tasi(oge, once);
    t.focus();
  }, true);

  /* ── SÜRÜKLE-BIRAK ────────────────────────────────────────────────────
     Dinleyiciler `window`un yakalama evresinde: öğe sürüklenirken olayı önce bu bileşen
     görür ve durdurur — ortak görsel alanının belgeye bağlı dosya bırakma dinleyicisi
     (yakalama evresi) öğe sürüklemesini dosya sanmasın. Dosya sürüklemesine dokunulmaz. */
  function birakTemizle() {
    if (birak) birak.oge.removeAttribute('data-birak');
    birak = null;
  }
  function bitir() {
    birakTemizle();
    if (suruk) {
      suruk.classList.remove('surukleniyor');
      var g = kokGrup(ogeGrubu(suruk) || suruk);
      g.classList.remove('surukleme-var');
    }
    suruk = null;
  }

  window.addEventListener('dragstart', function (e) {
    var t = yakin(e.target, '[data-tekrarli-tutamak]');
    var oge = t ? ogesi(t) : null;
    if (!oge) return;
    suruk = oge;
    try {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', '');
      var k = oge.getBoundingClientRect();
      e.dataTransfer.setDragImage(oge, e.clientX - k.left, e.clientY - k.top);
    } catch (h) { /* eski tarayıcı: tutamağın kendi görüntüsü */ }
    /* Editör iframe'i sürükleme olaylarını yutar; sürükleme boyunca iframe'ler olay almaz. */
    kokGrup(ogeGrubu(oge)).classList.add('surukleme-var');
    setTimeout(function () { if (suruk === oge) oge.classList.add('surukleniyor'); }, 0);
  }, true);

  window.addEventListener('dragover', function (e) {
    if (!suruk) return;
    e.stopImmediatePropagation();
    var liste = suruk.parentElement;
    var hedef = ogesi(e.target);
    while (hedef && hedef.parentElement !== liste) hedef = ogesi(hedef.parentElement);
    if (!hedef) {
      /* Listenin boşluğu: son çizgi kalır, bırakma geçerli. Liste dışı: bırakma yok. */
      if (birak && yakin(e.target, '[data-tekrarli-liste]') === liste) e.preventDefault();
      else birakTemizle();
      return;
    }
    e.preventDefault();
    try { e.dataTransfer.dropEffect = 'move'; } catch (h) { /* salt okunur */ }
    if (hedef === suruk) { birakTemizle(); return; }
    var k = hedef.getBoundingClientRect();
    var yer = (e.clientY - k.top) < k.height / 2 ? 'once' : 'sonra';
    if (birak && birak.oge === hedef && birak.yer === yer) return;
    birakTemizle();
    birak = { oge: hedef, yer: yer };
    hedef.setAttribute('data-birak', yer);
  }, true);

  ['dragenter', 'dragleave'].forEach(function (tur) {
    window.addEventListener(tur, function (e) {
      if (!suruk) return;
      e.stopImmediatePropagation();
      if (tur === 'dragenter') e.preventDefault();
    }, true);
  });

  window.addEventListener('drop', function (e) {
    if (!suruk) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    var oge = suruk;
    var hedef = birak;
    bitir();
    if (hedef && hedef.oge !== oge) tasi(oge, hedef.yer === 'once' ? hedef.oge : hedef.oge.nextElementSibling);
  }, true);

  window.addEventListener('dragend', function () { if (suruk) bitir(); }, true);

  /* ── GÖNDERİM — adlar son kez DOM sırasıyla yazılır ─────────────────── */
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (!f || !f.querySelectorAll) return;
    [].forEach.call(f.querySelectorAll('[data-tekrarli-grup]'), function (g) {
      if (kokGrup(g) === g) tazele(g);
    });
  }, true);

  function kur() {
    [].forEach.call(document.querySelectorAll('[data-tekrarli-grup]'), function (g) {
      if (kokGrup(g) === g) tazele(g);
    });
  }

  window.DM_TEKRARLI_GRUP = {
    /** Dışarıdan yapılan DOM değişikliğinden sonra: adlar, numaralar ve sınır yeniden yazılır. */
    tazele: function (el) { var g = grubu(el) || el; if (g && g.hasAttribute && g.hasAttribute('data-tekrarli-grup')) tazele(g); },
    /** Programla öğe ekler; eklenen öğeyi döndürür (sınırdaysa null). */
    ekle: function (grup) {
      var once = ogeleri(grup).length;
      ekle(grup);
      var liste = ogeleri(grup);
      return liste.length > once ? liste[liste.length - 1] : null;
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur);
  else kur();
}());
