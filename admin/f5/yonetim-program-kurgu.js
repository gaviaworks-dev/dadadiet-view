/* eklendi: PROGRAM KURGUSU (panel M09b, Dalga 4) — `turetilmis/admin/programlar/kurgu.blade.php` sürücüsü.
 *
 * Donörün (`admin-program-kurgu`) davranışlarının gerçek karşılığı; kitin örnek kancaları (`data-eylem`,
 * `data-yikici`) bu ekranda basılmaz. Gün → öğün → kalem listelerini ortak tekrarlı grup sürer
 * (`/dadadiet-view/f5/yonetim-tekrarli-grup.js`: ekle · sil · sırala · alan adları); bu dosya onun üstünde:
 *
 * · Hafta sekmeleri — hafta ekran gruplamasıdır; sekme `data-hafta` ↔ pano `data-form-panel` çifti, alan adı
 *   `haftalar[<anahtar>][gunler]…` (anahtar sabit, gönderim DOM sırasıyla gelir: sekme taşınınca pano da taşınır).
 *   Ekle (şablon `#kgHaftaSablon`, `__HAFTA__` yeni anahtar olur) · sola/sağa taşı · sil (dolu hafta `DM_ONAY`).
 *   Seçim ve ok tuşları burada (sekmeler sonradan eklenip taşındığı için `panel.js`in açılıştaki bağı yetmez).
 * · Günü kopyala — günün değerleri seçilen haftaya kopyalanır; kopya yeni satırdır (kimlikler boşalır, her satırın
 *   kaynağı `[kopya]`da: dokunulmayan kalemin kalorisi ve metni kaynağından taşınır).
 * · Kalem türü — "Besin" / "Tarif" / "Serbest metin" alan öbeğini açar.
 * · Besin ve tarif seçicisi — panelin aranabilir açılır listesi (`diet-ek.js`); yazılan metin `data-besin-ucu` /
 *   `data-tarif-ucu`ndan aranır, sonuçlar seçeneğe yazılır, açık yüzey kendini yeniler. Seçilen besinin porsiyonları
 *   ölçü seçicisine; besin değeri hesaplanamamış tarifte uyarı görünür.
 * · Kalori önizlemesi — besin kalemi = enerji × miktar / temel miktar (porsiyonda gram karşılığıyla), tarif kalemi =
 *   porsiyon başı kalori × porsiyon; öğün ve gün toplamı (alternatif kalem öğün toplamına girmez). Kesin değeri kayıtta sunucu hesaplar.
 * · Kalemin yeri (Deploy-6): "Alternatif — veya satırı" seçilince rozet "Alternatif" olur, öğün toplamı yeniden hesaplanır.
 * · Sayaçlar (sekme, bölüm başlıkları, şerit rozeti), kopya seçicilerinin hafta listesi.
 * · Kurguyu sıfırla (Diet'e özgü yan kart, H3) — bütün haftalar formdan kalkar (`DM_ONAY`); kayıt "Kurguyu kaydet"le.
 */
(function () {
  'use strict';
  var form = document.getElementById('kgForm');
  if (!form || form.hasAttribute('data-salt-okunur')) return;

  var sekmeListesi = document.getElementById('kgHaftalar');
  var paneller = document.getElementById('kgPaneller');
  var BESIN_UCU = form.getAttribute('data-besin-ucu');
  var TARIF_UCU = form.getAttribute('data-tarif-ucu');
  var EN_COK_HAFTA = parseInt(form.getAttribute('data-en-cok-hafta') || '52', 10);
  /* Porsiyon seçicisinin boş seçeneği panel dilinde (sunucu basar: yönetimde `PanelMetni::t`, diyetisyende `__()`). */
  var METIN_BESIN_SEC = form.getAttribute('data-metin-besin-sec') || 'Önce besini seç';
  var sayac = 0;

  function toast(metin, tur) { return typeof window.DM_TOAST === 'function' ? window.DM_TOAST(metin, tur) : null; }
  function onay(baslik, metin, dugme, is) {
    if (typeof window.DM_ONAY === 'function') window.DM_ONAY(baslik, metin, dugme, function (evet) { if (evet) is(); });
    else is();
  }
  function grupTazele(grup) { if (window.DM_TEKRARLI_GRUP && grup) window.DM_TEKRARLI_GRUP.tazele(grup); }
  function cocuklar(liste, secici) { return liste ? [].filter.call(liste.children, function (c) { return c.matches(secici); }) : []; }

  /* Türkçe yönelme eki — sayının okunuşunun son ünlüsü ("Hafta 2'ye", "Hafta 6'ya"); sunucudaki
     `ProgramKurguFormu::haftaYonelme` ile aynı tablo. */
  function yonelme(n) {
    var birler = ['', 'e', 'ye', 'e', 'e', 'e', 'ya', 'ye', 'e', 'a'];
    var onlar = ['', 'a', 'ye', 'a', 'a', 'ye', 'a', 'e', 'e', 'a'];
    var ek = n % 10 ? birler[n % 10] : (n % 100 ? onlar[Math.floor((n % 100) / 10)] : 'e');
    return 'Hafta ' + n + "'" + ek;
  }

  /* Öğenin ve şablonlarının (iç içe) bütün öğeleri. */
  function yuru(kok, is) {
    if (kok.nodeType === 1) is(kok);
    [].forEach.call(kok.querySelectorAll('*'), function (el) {
      is(el);
      if (el.tagName === 'TEMPLATE') yuru(el.content, is);
    });
  }

  /* ── HAFTALAR ─────────────────────────────────────────────────────── */
  function sekmeler() { return sekmeListesi ? cocuklar(sekmeListesi, '[role="tab"]') : []; }
  function panolar() { return cocuklar(paneller, '[data-form-panel]'); }
  function pano(anahtar) { return paneller.querySelector(':scope > [data-form-panel="' + anahtar + '"]'); }
  function aktifSekme() { return sekmeler().filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || null; }
  function gunGrubu(p) { return p ? p.querySelector('[data-tekrarli-grup]') : null; }
  function gunleri(p) { var g = gunGrubu(p); return g ? cocuklar(g.querySelector(':scope > [data-tekrarli-liste]'), '[data-tekrarli-oge]') : []; }

  function sec(sekme, odakla) {
    sekmeler().forEach(function (t) {
      var bu = t === sekme;
      t.setAttribute('aria-selected', bu ? 'true' : 'false');
      t.classList.toggle('aktif', bu);
      t.tabIndex = bu ? 0 : -1;
    });
    panolar().forEach(function (p) { p.hidden = !sekme || p.getAttribute('data-form-panel') !== sekme.getAttribute('data-hafta'); });
    var araclar = document.getElementById('pr-pano');
    if (araclar && sekme && sekme.id) araclar.setAttribute('aria-labelledby', sekme.id);
    if (odakla && sekme) sekme.focus();
    durumYaz();
    if (typeof window.DM_EYLEM_CUBUGU === 'function') window.DM_EYLEM_CUBUGU();
  }

  function durumYaz() {
    var liste = sekmeler();
    var aktif = aktifSekme();
    var yer = liste.indexOf(aktif);
    liste.forEach(function (t, i) {
      var p = pano(t.getAttribute('data-hafta'));
      var n = gunleri(p).length;
      t.firstChild.nodeValue = 'Hafta ' + (i + 1) + ' ';
      var s = t.querySelector('.alan-sayac');
      if (s) s.textContent = n + ' gün';
    });
    var dugme = function (id, pasif) { var d = document.getElementById(id); if (d) d.disabled = pasif; };
    dugme('kgSola', yer <= 0);
    dugme('kgSaga', yer === -1 || yer >= liste.length - 1);
    dugme('kgHaftaSil', !aktif);
    dugme('kgHaftaEkle', liste.length >= EN_COK_HAFTA);
    dugme('kgSifirla', !liste.length);
    var rozet = document.getElementById('kgHaftaSay');
    if (rozet) rozet.textContent = liste.length + ' hafta';
    var bos = document.getElementById('kgBos');
    if (bos) bos.hidden = liste.length > 0;
    kopyaSecicileriYaz();
  }

  function kopyaSecicileriYaz() {
    var liste = sekmeler();
    [].forEach.call(paneller.querySelectorAll('select[data-kopya-hedef]'), function (s) {
      var p = s.closest('[data-form-panel]');
      var kendi = p ? p.getAttribute('data-form-panel') : null;
      var secili = s.value || kendi;
      s.textContent = '';
      liste.forEach(function (t, i) {
        var a = t.getAttribute('data-hafta');
        var o = new Option(yonelme(i + 1) + ' kopyala', a);
        if (a === secili) o.selected = true;
        s.appendChild(o);
      });
    });
  }

  function haftaEkle() {
    var sablon = document.getElementById('kgHaftaSablon');
    if (!sablon || sekmeler().length >= EN_COK_HAFTA) return;
    var en = 0;
    sekmeler().concat(panolar()).forEach(function (el) {
      var m = /^h(\d+)$/.exec(el.getAttribute('data-hafta') || el.getAttribute('data-form-panel') || '');
      if (m) en = Math.max(en, parseInt(m[1], 10));
    });
    var anahtar = 'h' + (en + 1);
    var parca = document.importNode(sablon.content, true);
    yuru(parca, function (el) {
      for (var i = 0; i < el.attributes.length; i++) {
        var a = el.attributes[i];
        if (a.value.indexOf('__HAFTA__') !== -1) a.value = a.value.split('__HAFTA__').join(anahtar);
      }
    });
    var sekme = parca.querySelector('[role="tab"]');
    var yeniPano = parca.querySelector('[data-form-panel]');
    sekme.id = 'pr-s-' + anahtar;
    sekmeListesi.appendChild(sekme);
    paneller.appendChild(yeniPano);
    grupTazele(gunGrubu(yeniPano));
    sec(sekme, true);
    toast('Hafta ' + sekmeler().length + ' eklendi.');
  }

  function haftaTasi(yon) {
    var aktif = aktifSekme();
    if (!aktif) return;
    var liste = sekmeler();
    var i = liste.indexOf(aktif);
    var komsu = liste[i + yon];
    if (!komsu) return;
    var p1 = pano(aktif.getAttribute('data-hafta'));
    var p2 = pano(komsu.getAttribute('data-hafta'));
    if (yon < 0) { sekmeListesi.insertBefore(aktif, komsu); if (p1 && p2) paneller.insertBefore(p1, p2); }
    else { sekmeListesi.insertBefore(komsu, aktif); if (p1 && p2) paneller.insertBefore(p2, p1); }
    sec(aktif, true);
    toast('Sıra değişti — hafta şimdi ' + (sekmeler().indexOf(aktif) + 1) + '. sırada.');
  }

  function sifirla() {
    var liste = sekmeler();
    if (!liste.length) return;
    onay('Kurgu sıfırlansın mı?', 'Bütün haftalar, günler, öğünler ve kalemler formdan kalkar. Taslak, “Kurguyu kaydet”e basınca değişir; sitede yayındaki sürüm durur.', 'Sıfırla', function () {
      liste.forEach(function (t) { t.remove(); });
      panolar().forEach(function (p) { p.remove(); });
      sec(null, false);
      toast('Kurgu formdan kaldırıldı. Kaydetmek için “Kurguyu kaydet”.');
    });
  }

  function haftaSil() {
    var aktif = aktifSekme();
    if (!aktif) return;
    var liste = sekmeler();
    var i = liste.indexOf(aktif);
    var p = pano(aktif.getAttribute('data-hafta'));
    var n = gunleri(p).length;
    function git() {
      aktif.remove();
      if (p) p.remove();
      var kalan = sekmeler();
      sec(kalan[i] || kalan[i - 1] || null, !!kalan.length);
      toast('Hafta ' + (i + 1) + ' formdan kalktı. Program, “Kurguyu kaydet”e basınca değişir.');
    }
    if (n) onay('Hafta ' + (i + 1) + ' silinsin mi?', 'Haftanın ' + n + ' günü öğünleri ve kalemleriyle formdan kalkar. Program, “Kurguyu kaydet”e basınca değişir.', 'Sil', git);
    else git();
  }

  /* ── GÜNÜ KOPYALA ─────────────────────────────────────────────────── */
  function gunuKopyala(oge, hedefAnahtar) {
    var kaynakPano = oge.closest('[data-form-panel]');
    var hedefPano = pano(hedefAnahtar);
    var grup = gunGrubu(hedefPano);
    if (!kaynakPano || !grup) return;
    var enCok = parseInt(grup.getAttribute('data-en-cok') || '7', 10);
    if (gunleri(hedefPano).length >= enCok) { toast(grup.getAttribute('data-ekle-neden') + '.', 'uyari'); return; }

    var kopya = oge.cloneNode(true);
    var kaynakAlanlar = oge.querySelectorAll('input, select, textarea');
    var kopyaAlanlar = kopya.querySelectorAll('input, select, textarea');
    [].forEach.call(kaynakAlanlar, function (k, i) {
      var h = kopyaAlanlar[i];
      if (!h) return;
      if (k.tagName === 'SELECT') h.selectedIndex = k.selectedIndex; else h.value = k.value;
    });
    /* Aranabilir yüzeyler kopyalanmaz: liste yeni select'e kendisi kurulur. */
    [].forEach.call(kopya.querySelectorAll('[data-aranabilir-yuzey]'), function (y) { y.remove(); });
    [].forEach.call(kopya.querySelectorAll('[data-aranabilir-kuruldu]'), function (s) {
      ['data-aranabilir-kuruldu', 'aria-haspopup', 'aria-expanded'].forEach(function (a) { s.removeAttribute(a); });
    });
    /* Kopya yeni satırdır: kimlik boşalır, kaynağı `kopya`ya yazılır (sunucu kalorisini ve çevirisini oradan taşır). */
    [].forEach.call(kopya.querySelectorAll('[data-kurgu-kimlik]'), function (g) {
      var k = g.parentElement.querySelector(':scope > [data-kurgu-kopya]');
      if (k && g.value) k.value = g.value;
      g.value = '';
    });

    var ek = '-k' + Date.now().toString(36) + (++sayac);
    var eskiOnek = 'haftalar[' + kaynakPano.getAttribute('data-form-panel') + ']';
    var yeniOnek = 'haftalar[' + hedefAnahtar + ']';
    var idler = {};
    yuru(kopya, function (el) { if (el.id) { idler[el.id] = el.id + ek; el.id = idler[el.id]; } });
    yuru(kopya, function (el) {
      var n = el.getAttribute('name');
      if (n && n.indexOf(eskiOnek) === 0) el.setAttribute('name', yeniOnek + n.slice(eskiOnek.length));
      ['for', 'aria-describedby', 'aria-labelledby', 'aria-controls'].forEach(function (a) {
        var v = el.getAttribute(a);
        if (v) el.setAttribute(a, v.split(' ').map(function (x) { return idler[x] || x; }).join(' '));
      });
    });

    grup.querySelector(':scope > [data-tekrarli-liste]').appendChild(kopya);
    grupTazele(grup);
    durumYaz();
    var i = sekmeler().map(function (t) { return t.getAttribute('data-hafta'); }).indexOf(hedefAnahtar);
    toast('Gün, ' + yonelme(i + 1) + ' kopyalandı.');
  }

  /* ── KALEM: TÜR · BESİN · ÖLÇÜ · KALORİ ──────────────────────────── */
  function besinVerisi(kalem) {
    var s = kalem.querySelector('[data-besin-secici]');
    var o = s && s.selectedIndex >= 0 ? s.options[s.selectedIndex] : null;
    if (!o || !o.value) return null;
    try { return JSON.parse(o.getAttribute('data-besin') || 'null'); } catch (h) { return null; }
  }
  function porsiyonu(kalem, b) {
    var s = kalem.querySelector('[data-porsiyon-secici]');
    if (!b || !s || !s.value) return null;
    return (b.porsiyonlar || []).filter(function (p) { return String(p.id) === s.value; })[0] || null;
  }
  function sayi(v) { var n = parseFloat(String(v || '').replace(',', '.')); return isNaN(n) ? null : n; }

  function birimYaz(kalem) {
    var b = besinVerisi(kalem);
    var p = porsiyonu(kalem, b);
    var et = kalem.querySelector('[data-kalem-birim]');
    if (et) et.textContent = '— ' + (p ? p.birim : (b ? b.temel_birim : 'g'));
  }

  function porsiyonlariYaz(kalem) {
    var s = kalem.querySelector('[data-porsiyon-secici]');
    if (!s) return;
    var b = besinVerisi(kalem);
    s.textContent = '';
    s.appendChild(new Option(b ? b.temel_birim : METIN_BESIN_SEC, ''));
    (b ? b.porsiyonlar || [] : []).forEach(function (p) {
      var o = new Option(p.etiket, String(p.id));
      o.setAttribute('data-birim', p.birim);
      s.appendChild(o);
    });
    birimYaz(kalem);
  }

  function tarifVerisi(kalem) {
    var s = kalem.querySelector('[data-tarif-secici]');
    var o = s && s.selectedIndex >= 0 ? s.options[s.selectedIndex] : null;
    if (!o || !o.value) return null;
    try { return JSON.parse(o.getAttribute('data-tarif') || 'null'); } catch (h) { return null; }
  }
  function tarifUyarisiYaz(kalem) {
    var t = tarifVerisi(kalem);
    var u = kalem.querySelector('[data-tarif-uyari]');
    if (u) u.hidden = !t || t.hesaplanabildi;
  }

  function kalemKalorisi(kalem) {
    var tur = kalem.querySelector('[data-kalem-tur]');
    if (tur && tur.value === 'serbest') return null;
    if (tur && tur.value === 'tarif') {
      var t = tarifVerisi(kalem);
      var p = sayi((kalem.querySelector('[data-tarif-porsiyon]') || {}).value);
      if (!t || t.kalori === null) return null;
      return t.kalori * (p === null || p <= 0 ? 1 : p);
    }
    var b = besinVerisi(kalem);
    var m = sayi((kalem.querySelector('[data-kalem-miktar]') || {}).value);
    if (!b || m === null || m <= 0 || b.enerji === null || !(b.temel_miktar > 0)) return null;
    var p = porsiyonu(kalem, b);
    var temel = p && p.miktar > 0 ? m / p.miktar * p.gram : m;
    return b.enerji * temel / b.temel_miktar;
  }

  function toplamYaz(kap, secici, hedef) {
    var t = null;
    [].forEach.call(kap.querySelectorAll(secici), function (g) { var v = sayi(g.value); if (v !== null) t = (t || 0) + v; });
    if (hedef) hedef.value = t === null ? '' : String(Math.round(t));
  }
  /* Alternatif kalem ("veya" satırı, Deploy-6) öğün kalorisine katılmaz. */
  function alternatifMi(kalem) { var s = kalem.querySelector('[data-kalem-alternatif]'); return !!s && s.value === '1'; }
  function ogunTazele(ogun) {
    if (!ogun) return;
    var t = null;
    [].forEach.call(ogun.querySelectorAll('[data-kurgu-kalem]'), function (k) {
      if (alternatifMi(k)) return;
      var v = sayi((k.querySelector('[data-kalem-kalori]') || {}).value);
      if (v !== null) t = (t || 0) + v;
    });
    var hedef = ogun.querySelector('[data-ogun-kalori]');
    if (hedef) hedef.value = t === null ? '' : String(Math.round(t));
    gunTazele(ogun.parentElement ? ogun.parentElement.closest('[data-kurgu-gun]') : null);
  }
  function gunTazele(gun) {
    if (gun) toplamYaz(gun, '[data-kurgu-ogun] [data-ogun-kalori]', gun.querySelector('[data-gun-kalori]'));
  }
  function kalemTazele(kalem) {
    var v = kalemKalorisi(kalem);
    var g = kalem.querySelector('[data-kalem-kalori]');
    if (g) g.value = v === null ? '' : String(Math.round(v));
    ogunTazele(kalem.parentElement ? kalem.parentElement.closest('[data-kurgu-ogun]') : null);
  }

  function rozetYaz(kalem) {
    var alt = alternatifMi(kalem);
    var m = kalem.querySelector('[data-kalem-rozet-metin]');
    var i = kalem.querySelector('[data-kalem-rozet] i');
    if (m) m.textContent = alt ? 'Alternatif' : 'Kalem';
    if (i) i.className = 'fa-solid ' + (alt ? 'fa-shuffle' : 'fa-carrot');
  }

  function turYaz(kalem) {
    var tur = kalem.querySelector('[data-kalem-tur]');
    var deger = tur ? tur.value : 'besin';
    ['besin', 'tarif', 'serbest'].forEach(function (ad) {
      var obek = kalem.querySelector('[data-kalem-' + ad + ']');
      if (obek) obek.hidden = deger !== ad;
    });
  }

  /* Besin araması: aranabilir yüzeyin arama kutusuna yazılan metin sunucuda aranır, sonuçlar select'in
     seçenekleri olur (seçili besin ve yer tutucu kalır); `diet-ek.js` seçenek değişince açık yüzeyi yeniler. */
  var bekleyen = null;
  function ara(secici, metin) {
    clearTimeout(bekleyen);
    var tarif = secici.hasAttribute('data-tarif-secici');
    var uc = tarif ? TARIF_UCU : BESIN_UCU;
    var anahtar = tarif ? 'tarifler' : 'besinler';
    if (!uc || metin.length < 2) return;
    bekleyen = setTimeout(function () {
      fetch(uc + '?q=' + encodeURIComponent(metin), { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
        .then(function (c) { var bos = {}; bos[anahtar] = []; return c.ok ? c.json() : bos; })
        .then(function (veri) {
          var secili = secici.value;
          [].slice.call(secici.options).forEach(function (o) { if (o.value !== '' && o.value !== secili) o.remove(); });
          (veri[anahtar] || []).forEach(function (b) {
            if (String(b.id) === secili) return;
            var o = new Option(b.ad, String(b.id));
            o.setAttribute(tarif ? 'data-tarif' : 'data-besin', JSON.stringify(b));
            secici.appendChild(o);
          });
        })
        .catch(function () { toast((tarif ? 'Tarif' : 'Besin') + ' araması yapılamadı. Yeniden dene.', 'uyari'); });
    }, 250);
  }

  /* ── SAYAÇLAR (tekrarlı grup değişince) ───────────────────────────── */
  function grupSayaci(grup) {
    var s = grup.querySelector(':scope > .form-bolum-bas > .alan-sayac');
    if (!s) return;
    var n = cocuklar(grup.querySelector(':scope > [data-tekrarli-liste]'), '[data-tekrarli-oge]').length;
    s.textContent = n + ' ' + grup.getAttribute('data-birim');
  }

  /* ── OLAYLAR ──────────────────────────────────────────────────────── */
  document.addEventListener('click', function (e) {
    var sekme = e.target.closest('#kgHaftalar [role="tab"]');
    if (sekme) { e.stopPropagation(); sec(sekme, false); return; }
    var d = e.target.closest('#kgHaftaEkle, #kgSola, #kgSaga, #kgHaftaSil, #kgSifirla, [data-kopya]');
    if (!d || !form.contains(d) || d.disabled) return;
    e.preventDefault();
    if (d.id === 'kgHaftaEkle') haftaEkle();
    else if (d.id === 'kgSola') haftaTasi(-1);
    else if (d.id === 'kgSaga') haftaTasi(1);
    else if (d.id === 'kgHaftaSil') haftaSil();
    else if (d.id === 'kgSifirla') sifirla();
    else {
      var oge = d.closest('[data-kurgu-gun]');
      var hedef = d.parentElement.querySelector('[data-kopya-hedef]');
      if (oge && hedef) gunuKopyala(oge, hedef.value);
    }
  }, true);

  document.addEventListener('keydown', function (e) {
    var sekme = e.target.closest ? e.target.closest('#kgHaftalar [role="tab"]') : null;
    if (!sekme) return;
    var liste = sekmeler();
    var i = liste.indexOf(sekme);
    var y = -1;
    if (e.key === 'ArrowRight') y = (i + 1) % liste.length;
    else if (e.key === 'ArrowLeft') y = (i - 1 + liste.length) % liste.length;
    else if (e.key === 'Home') y = 0;
    else if (e.key === 'End') y = liste.length - 1;
    else return;
    e.preventDefault();
    e.stopPropagation();
    sec(liste[y], true);
  }, true);

  form.addEventListener('change', function (e) {
    var kalem = e.target.closest('[data-kurgu-kalem]');
    if (!kalem) return;
    if (e.target.matches('[data-kalem-tur]')) { turYaz(kalem); kalemTazele(kalem); }
    else if (e.target.matches('[data-besin-secici]')) { porsiyonlariYaz(kalem); kalemTazele(kalem); }
    else if (e.target.matches('[data-tarif-secici]')) { tarifUyarisiYaz(kalem); kalemTazele(kalem); }
    else if (e.target.matches('[data-porsiyon-secici]')) { birimYaz(kalem); kalemTazele(kalem); }
    else if (e.target.matches('[data-kalem-alternatif]')) { rozetYaz(kalem); kalemTazele(kalem); }
  });
  form.addEventListener('input', function (e) {
    var kalem = e.target.matches('[data-kalem-miktar], [data-tarif-porsiyon]') ? e.target.closest('[data-kurgu-kalem]') : null;
    if (kalem) kalemTazele(kalem);
  });
  /* Arama kutusu `diet-ek.js`in yüzeyindedir ve `input`u kendi dinleyicisinde durdurur: yakalama evresinde dinlenir. */
  document.addEventListener('input', function (e) {
    var kutu = e.target;
    if (!kutu.matches || !kutu.matches('[data-aranabilir-yuzey] .acilir-arama')) return;
    var yuzey = kutu.closest('[data-aranabilir-yuzey]');
    var secici = yuzey && yuzey.previousElementSibling;
    if (secici && secici.matches('select[data-besin-secici], select[data-tarif-secici]') && form.contains(secici)) ara(secici, kutu.value.trim());
  }, true);

  form.addEventListener('tekrarli-grup:degisti', function (e) {
    var grup = e.detail && e.detail.grup;
    if (grup) grupSayaci(grup);
    var oge = e.detail && e.detail.oge;
    if (grup && oge && oge.matches('[data-kurgu-kalem]')) ogunTazele(grup.closest('[data-kurgu-ogun]'));
    else if (grup && oge && oge.matches('[data-kurgu-ogun]')) gunTazele(grup.closest('[data-kurgu-gun]'));
    durumYaz();
  });

  function kur() {
    var aktif = aktifSekme() || sekmeler()[0] || null;
    sec(aktif, false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur);
  else kur();
}());
