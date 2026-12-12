/* kaynak: DadaGastro@9911d7ed98:public/f5/yonetim-tarifler-form.js · uyarlama: kabuk dosyayı rota adından (`yonetim.tarif-form` → `/dadadiet-view/f5/yonetim-tarif-form.js`) gövdenin sonunda, kitten SONRA bağlar — yakalama dinleyicileri `window`da; şef sorusu yok (Diet tarifinde şef yok); kayıt bildirimi formda değil listede (`KayitDonusu`); eklendi: §10 malzemenin besin araması, §11 canlı besin değeri önizlemesi ve diyet etiketi önerisi (Diet'e özgü içerik, K11/K12) */
/**
 * admin-tarif-form · M06 · TARİF SİHİRBAZI — ekran sürücüsü (G Y06).
 *
 * Kabuk bu dosyayı ROTA ADINDAN bulur (`yonetim.tarif-form` → `/dadadiet-view/f5/yonetim-tarif-form.js`,
 * `YonetimKabugu::ekranBetigi`) ve gövdenin sonunda, kitten ve `panel.js`ten SONRA koşar. Bu yüzden
 * yakalama dinleyicileri PENCEREDE (`window`, `true`): pencerenin yakalama evresi belgeninkinden ve
 * sekmenin kendi dinleyicisinden önce gelir. Kitin kurduğu her şeye (dil rayları, onay penceresi,
 * bildirim) dokunan iş `DOMContentLoaded`ta başlar.
 *
 * 1 · ADIMLAR. Şerit kanonun `.adim-serit`i, sekme sözleşmesini `panel.js` sürer
 *     (tık, ok tuşu, pano `hidden`). Burada: "İleri"/"Geri", şeridin durumları
 *     (`acik` · `bitti`), açık adımın gizli alana yazılması (kayıttan dönüşte aynı
 *     adım açılır). Yeni tarifte adımlar sırayla açılır: ulaşılmamış adım
 *     `aria-disabled` taşır; tıklama ve ok tuşu yakalama evresinde durur
 *     (`panel.js` `aria-disabled`a bakmaz). Düzenlemede geçiş serbesttir.
 * 2 · ZORUNLU ALAN. Yeni tarifte Künye'den çıkarken tarif adı sorulur; sunucu aynı kuralı
 *     kayıtta da uygular.
 * 3 · TEK DİL DURUMU (panel form standardı, `yonetim-sayfa-form.js` §1). Kit her
 *     adım panosuna ayrı bir dil rayı kurar; bir rayda seçilen dil ötekilerde de
 *     seçilir — geçişi kitin kendi yolu yapar.
 * 4 · GÖNDERİMDE SON DEĞER (aynı dosyanın §3'ü). Görünen alanın değeri, panosunun o
 *     anki dilinin deposuna yazılır.
 * 5 · Durum → tarih alanı: "Planlandı"da yayın zamanı, "Yayında"da yayın tarihi.
 * 6 · Kategori en çok üç (kit sınır koymaz; sunucu da denetler).
 * 7 · (kalktı) "Arşive taşı": kaydı kaldırmanın tek yolu formun «Kaydı sil»i; kalıcı silmenin
 *     penceresi ve gönderimi ortak sürücüde (`yonetim-kalici-silme.js`, küçük işler KN5b).
 * 8 · (kalktı) Kayıt bildirimi: kayıt listeye döner, sonucu listenin kutusu söyler (`KayitDonusu`).
 * 9 · Adım panosundaki metin kutusunda Enter formu kaydetmez, sıradaki adıma geçer.
 * 10 · BESİN ARAMASI (eklendi). Malzemenin "Besin" kutusu Besin Kütüphanesi'nde arar
 *     (`data-besin-ara` ucu); seçilen besin gizli `besin_id`ye yazılır, birim seçicisi besinin temel
 *     birimi ve porsiyonlarıyla yeniden kurulur. Kutunun metni seçilen addan ayrılınca bağ kalkar,
 *     birim seçicisi serbest satırın listesine döner.
 * 11 · CANLI BESİN DEĞERİ (eklendi). Malzeme ya da porsiyon değişince form yazılmadan hesaplanır
 *     (`data-hesap-onizleme` ucu, `TarifBesinHesabi::onizle`): "Besin değeri" adımı, satırların hesap
 *     durumu ve diyet etiketi önerisi güncellenir. Öneri hiçbir etiketi seçmez (K11).
 * 12 · GASTRO ÖNİZLEMESİ (eklendi, T5 · E-1). Künye'nin "Dada Gastro'daki klasik hali" kimliği değişince
 *     (`data-adres` ucu, `GastroTarifOnizleme`) başlık, doğrulanmış diller ve uyarı satırları yazılır; yazmaz.
 */
(function () {
  'use strict';
  var form = document.querySelector('form[data-tarif-form]');
  if (!form) return;
  var serit = form.querySelector('[data-tf-serit]');
  var sekmeler = serit ? [].slice.call(serit.querySelectorAll('[role="tab"]')) : [];
  var serbest = form.getAttribute('data-serbest') === '1';
  var adimAlani = form.querySelector('[data-tf-adim-alani]');
  var geriDugme = form.querySelector('[data-tf-geri]');
  var ileriDugme = form.querySelector('[data-tf-ileri]');

  function acikIndex() {
    for (var i = 0; i < sekmeler.length; i++) if (sekmeler[i].getAttribute('aria-selected') === 'true') return i;
    return 0;
  }
  function kapali(s) { return s.getAttribute('aria-disabled') === 'true'; }
  var ulasilan = 0;
  sekmeler.forEach(function (s, i) { if (!kapali(s)) ulasilan = Math.max(ulasilan, i); });

  /* ── 1 · ADIMLAR ────────────────────────────────────────────────── */
  function durumYaz() {
    var acik = acikIndex();
    sekmeler.forEach(function (s, i) {
      s.classList.toggle('acik', i === acik);
      s.classList.toggle('bitti', !serbest && i < ulasilan && i !== acik);
    });
    if (adimAlani && sekmeler[acik]) adimAlani.value = sekmeler[acik].getAttribute('data-tf-adim');
    if (geriDugme) geriDugme.hidden = acik === 0;
    if (ileriDugme) ileriDugme.hidden = acik === sekmeler.length - 1;
    aciginGorunsun();
  }

  /* Şerit sığmayınca yatay kayar (panel form standardı): açık adım şeridin görünen alanına
     getirilir. Yalnız şeridin kendi kaydırması değişir; sayfa dikey kaymaz. */
  function aciginGorunsun() {
    var s = sekmeler[acikIndex()];
    if (!serit || !s || serit.scrollWidth <= serit.clientWidth) return;
    var sol = s.getBoundingClientRect().left - serit.getBoundingClientRect().left + serit.scrollLeft;
    if (sol >= serit.scrollLeft && sol + s.offsetWidth <= serit.scrollLeft + serit.clientWidth) return;
    serit.scrollLeft = Math.max(0, sol - (serit.clientWidth - s.offsetWidth) / 2);
  }

  function git(i, odakla) {
    var hedef = sekmeler[i];
    if (!hedef) return;
    if (kapali(hedef)) {
      hedef.removeAttribute('aria-disabled');
      ulasilan = Math.max(ulasilan, i);
    }
    hedef.click();
    durumYaz();
    serit.scrollIntoView({ behavior: 'instant', block: 'nearest' });
    if (odakla) hedef.focus();
  }

  /* Ulaşılmamış adım: tıklama ve ok tuşu `panel.js`e varmadan durur. */
  window.addEventListener('click', function (e) {
    var s = e.target.closest ? e.target.closest('[data-tf-serit] [role="tab"]') : null;
    if (s && kapali(s)) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  window.addEventListener('keydown', function (e) {
    var s = e.target.closest ? e.target.closest('[data-tf-serit] [role="tab"]') : null;
    if (!s) return;
    var acilabilir = sekmeler.filter(function (x) { return !kapali(x); });
    var i = acilabilir.indexOf(s);
    var y = -1;
    if (e.key === 'ArrowRight') y = (i + 1) % acilabilir.length;
    else if (e.key === 'ArrowLeft') y = (i - 1 + acilabilir.length) % acilabilir.length;
    else if (e.key === 'Home') y = 0;
    else if (e.key === 'End') y = acilabilir.length - 1;
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      if (!kapali(s)) git(sekmeler.indexOf(s), true);
      return;
    } else return;
    e.preventDefault();
    e.stopPropagation();
    git(sekmeler.indexOf(acilabilir[y]), true);
  }, true);

  /* `panel.js` seçimi değiştirince (tık) şerit ve düğmeler tazelenir. */
  if (window.MutationObserver) {
    var izle = new MutationObserver(durumYaz);
    sekmeler.forEach(function (s) { izle.observe(s, { attributes: true, attributeFilter: ['aria-selected'] }); });
  }

  if (geriDugme) geriDugme.addEventListener('click', function () { git(acikIndex() - 1, false); });
  if (ileriDugme) ileriDugme.addEventListener('click', function () {
    var acik = acikIndex();
    if (!serbest && !zorunlulariSor(acik)) return;
    git(acik + 1, false);
  });

  /* ── 2 · ZORUNLU ALAN ───────────────────────────────────────────── */
  function hataGoster(kap, metin) {
    var p = kap && kap.querySelector('.alan-hata');
    if (!p) return;
    kap.classList.add('hatali');
    var dugum = [].filter.call(p.childNodes, function (n) { return n.nodeType === 3; })[0];
    if (dugum) dugum.nodeValue = metin; else p.appendChild(document.createTextNode(metin));
    p.hidden = false;
    p.classList.add('goster');
  }
  function hataKaldir(kap) {
    var p = kap && kap.querySelector('.alan-hata');
    if (!p || !p.classList.contains('goster')) return;
    kap.classList.remove('hatali');
    p.classList.remove('goster');
    p.hidden = true;
  }
  function zorunlulariSor(i) {
    var pano = document.getElementById(sekmeler[i].getAttribute('aria-controls'));
    if (!pano || sekmeler[i].getAttribute('data-tf-adim') !== 'kunye') return true;
    var eksik = [];
    var adAlan = document.getElementById('tfBaslik');
    var depo = pano.querySelector('input[data-dil-depo="tr"][data-dil-ad="baslik"]');
    var grup = adAlan && adAlan.closest('[data-dil-kuruldu="1"]');
    var ad = adAlan && (!grup || grup.getAttribute('data-dil-aktif') === 'tr') ? adAlan.value : (depo ? depo.value : '');
    if (!ad.trim()) eksik.push([adAlan, 'Tarif adı zorunlu.']);
    eksik.forEach(function (x) { if (x[0]) hataGoster(x[0].closest('.alan'), x[1]); });
    if (eksik.length && eksik[0][0]) eksik[0][0].focus();
    return eksik.length === 0;
  }
  form.addEventListener('input', function (e) { hataKaldir(e.target.closest ? e.target.closest('.alan.hatali') : null); });
  form.addEventListener('click', function (e) {
    var cs = e.target.closest ? e.target.closest('.coklu-secim') : null;
    if (!cs) return;
    setTimeout(function () {
      var g = cs.querySelector('input[data-cs]');
      if (g && g.value) hataKaldir(cs.closest('.alan.hatali'));
    }, 0);
  });

  /* ── 3 · TEK DİL DURUMU ─────────────────────────────────────────── */
  var yayiliyor = false;
  form.addEventListener('click', function (e) {
    var sekme = e.target.closest ? e.target.closest('[data-dil-sekme]') : null;
    if (!sekme || yayiliyor) return;
    var kod = sekme.getAttribute('data-dil-sekme');
    yayiliyor = true;
    try {
      [].forEach.call(form.querySelectorAll('.dil-sekmeler'), function (ray) {
        if (ray.contains(sekme)) return;
        var es = ray.querySelector('[data-dil-sekme="' + kod + '"]');
        if (es && es.getAttribute('aria-selected') !== 'true') es.click();
      });
    } finally {
      yayiliyor = false;
    }
  });

  /* ── 4 · GÖNDERİMDE SON DEĞER ───────────────────────────────────── */
  form.addEventListener('submit', function () {
    [].forEach.call(form.querySelectorAll('[data-dil][data-dil-ad]'), function (el) {
      var grup = el.closest('[data-dil-kuruldu="1"]');
      var kod = grup && grup.getAttribute('data-dil-aktif');
      if (!kod) return;
      var kap = el.closest('.alan') || el.parentNode;
      var depo = kap.querySelector('input[type="hidden"][data-dil-depo="' + kod + '"][data-dil-ad="' + el.getAttribute('data-dil-ad') + '"]');
      if (depo) depo.value = el.value;
    });
  }, true);

  /* ── 5 · DURUM → TARİH ALANI ────────────────────────────────────── */
  var durum = form.querySelector('[data-tf-durum]');
  function tarihAlanlari() {
    [].forEach.call(form.querySelectorAll('[data-tf-durum-alani]'), function (a) {
      a.hidden = !durum || a.getAttribute('data-tf-durum-alani') !== durum.value;
    });
  }
  if (durum) durum.addEventListener('change', tarihAlanlari);

  /* ── 6 · KATEGORİ EN ÇOK ÜÇ ─────────────────────────────────────── */
  var kategori = form.querySelector('#tfKategori .cipler');
  if (kategori && window.MutationObserver) {
    new MutationObserver(function () {
      var cipler = kategori.querySelectorAll('[data-deger]');
      if (cipler.length <= 3) return;
      var sil = cipler[cipler.length - 1].querySelector('.cip-sil');
      if (sil) sil.click();
      if (typeof window.DM_TOAST === 'function') window.DM_TOAST('En çok üç kategori seçilebilir.', 'uyari');
    }).observe(kategori, { childList: true });
  }

  /* ── 9 · ENTER KAYDETMEZ ────────────────────────────────────────── */
  form.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.defaultPrevented) return;
    var t = e.target;
    if (!t || t.tagName !== 'INPUT' || /^(submit|button|checkbox|radio|file)$/.test(t.type)
      || t.closest('.coklu-secim') || !t.closest('[role="tabpanel"]')) return;
    e.preventDefault();
    if (ileriDugme && !ileriDugme.hidden) ileriDugme.click();
  });

  /* ── 10 · BESİN ARAMASI (eklendi) ───────────────────────────────── */
  var besinAdresi = form.getAttribute('data-besin-ara');
  var jetonMeta = document.querySelector('meta[name="csrf-token"]');
  var aramaZamani = null;
  var aramaSirasi = 0;

  function besinKap(el) { return el.closest ? el.closest('[data-tf-besin-alani]') : null; }
  function besinOgesi(el) { return el.closest ? el.closest('[data-tekrarli-oge]') : null; }

  function birimKur(oge, besin, secili) {
    var s = oge.querySelector('[data-tf-birim]');
    if (!s) return;
    var onceki = secili !== undefined ? secili : s.value;
    while (s.options.length) s.remove(0);
    function ekle(deger, ad) {
      var o = document.createElement('option');
      o.value = deger;
      o.textContent = ad;
      s.appendChild(o);
    }
    if (besin) {
      ekle(besin.temel_birim, besin.temel_birim);
      (besin.porsiyonlar || []).forEach(function (p) { ekle(p.deger, p.ad); });
    } else {
      ekle('', '—');
      var serbest = [];
      try { serbest = JSON.parse(s.getAttribute('data-serbest-birimler') || '[]'); } catch (h) { serbest = []; }
      serbest.forEach(function (b) { ekle(b, b); });
    }
    s.value = [].some.call(s.options, function (o) { return o.value === onceki; }) ? onceki : s.options[0].value;
    s.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function listeKapat(kap) {
    var girdi = kap.querySelector('[data-tf-besin-ara]');
    var liste = kap.querySelector('[data-tf-besin-liste]');
    if (liste) { liste.hidden = true; liste.innerHTML = ''; }
    if (girdi) { girdi.setAttribute('aria-expanded', 'false'); girdi.removeAttribute('aria-activedescendant'); }
  }

  function besinSec(kap, besin) {
    var oge = besinOgesi(kap);
    var girdi = kap.querySelector('[data-tf-besin-ara]');
    var gizli = kap.querySelector('[data-tf-besin-id]');
    gizli.value = besin ? String(besin.id) : '';
    girdi.value = besin ? besin.ad : girdi.value;
    girdi.setAttribute('data-secili', besin ? besin.ad : '');
    listeKapat(kap);
    if (oge) birimKur(oge, besin, besin ? besin.temel_birim : '');
    onizlemeIste();
  }

  function listeYaz(kap, sonuclar) {
    var girdi = kap.querySelector('[data-tf-besin-ara]');
    var liste = kap.querySelector('[data-tf-besin-liste]');
    liste.innerHTML = '';
    if (!sonuclar.length) {
      var bos = document.createElement('p');
      bos.className = 'acilir-bos';
      bos.textContent = 'Eşleşen besin yok. Satır, adıyla serbest malzeme olarak kalır.';
      liste.appendChild(bos);
    }
    sonuclar.forEach(function (b, i) {
      var k = document.createElement('button');
      k.type = 'button';
      k.className = 'acilir-kalem';
      k.id = liste.id + '-' + i;
      k.setAttribute('role', 'option');
      k.setAttribute('aria-selected', 'false');
      k.textContent = b.ad;
      var yan = document.createElement('span');
      yan.className = 'yan';
      yan.textContent = b.porsiyonlar && b.porsiyonlar.length ? b.temel_birim + ' · ' + b.porsiyonlar.length + ' porsiyon' : b.temel_birim;
      k.appendChild(yan);
      k._besin = b;
      liste.appendChild(k);
    });
    liste.hidden = false;
    girdi.setAttribute('aria-expanded', 'true');
  }

  function besinAra(kap) {
    var girdi = kap.querySelector('[data-tf-besin-ara]');
    var q = (girdi.value || '').trim();
    if (q.length < 2 || !besinAdresi) { listeKapat(kap); return; }
    var sira = ++aramaSirasi;
    var u = new URL(besinAdresi, window.location.origin);
    u.searchParams.set('q', q);
    fetch(u.pathname + u.search, { headers: { 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' }, credentials: 'same-origin' })
      .then(function (y) { return y.ok ? y.json() : { sonuclar: [] }; })
      .then(function (v) { if (sira === aramaSirasi && document.activeElement === girdi) listeYaz(kap, v.sonuclar || []); })
      .catch(function () { listeKapat(kap); });
  }

  form.addEventListener('input', function (e) {
    var girdi = e.target.closest ? e.target.closest('[data-tf-besin-ara]') : null;
    if (!girdi) return;
    var kap = besinKap(girdi);
    /* Metin seçilen besinin adından ayrıldı: bağ kalkar, satır serbest malzemeye döner. */
    var gizli = kap.querySelector('[data-tf-besin-id]');
    if (gizli.value && girdi.value !== girdi.getAttribute('data-secili')) {
      gizli.value = '';
      girdi.setAttribute('data-secili', '');
      var oge = besinOgesi(kap);
      if (oge) birimKur(oge, null, '');
      onizlemeIste();
    }
    clearTimeout(aramaZamani);
    aramaZamani = setTimeout(function () { besinAra(kap); }, 250);
  });

  form.addEventListener('keydown', function (e) {
    var girdi = e.target.closest ? e.target.closest('[data-tf-besin-ara]') : null;
    if (!girdi) return;
    var kap = besinKap(girdi);
    var liste = kap.querySelector('[data-tf-besin-liste]');
    var kalemler = [].slice.call(liste.querySelectorAll('.acilir-kalem'));
    var etkin = kalemler.indexOf(document.getElementById(girdi.getAttribute('aria-activedescendant') || ''));
    if (e.key === 'Escape') { if (!liste.hidden) { e.preventDefault(); e.stopPropagation(); listeKapat(kap); } return; }
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      if (!liste.hidden && kalemler[etkin < 0 ? 0 : etkin]) besinSec(kap, kalemler[etkin < 0 ? 0 : etkin]._besin);
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    if (liste.hidden || !kalemler.length) return;
    e.preventDefault();
    var y = e.key === 'ArrowDown' ? Math.min(kalemler.length - 1, etkin + 1) : Math.max(0, etkin - 1);
    kalemler.forEach(function (k, i) { k.classList.toggle('aktif', i === y); k.setAttribute('aria-selected', i === y ? 'true' : 'false'); });
    girdi.setAttribute('aria-activedescendant', kalemler[y].id);
    kalemler[y].scrollIntoView({ block: 'nearest' });
  }, true);

  /* Tıklamalar burada biter: `panel.js` `[aria-expanded][aria-controls]` taşıyan kutuyu kendi açılırı sayıp listeyi
     açıp kapardı. Dışarı tıklama açık listeyi kapatır. */
  window.addEventListener('click', function (e) {
    var hedef = e.target instanceof Element ? e.target : null;
    var kap = hedef ? besinKap(hedef) : null;
    form.querySelectorAll('[data-tf-besin-liste]:not([hidden])').forEach(function (l) {
      var k = besinKap(l);
      if (k && k !== kap) listeKapat(k);
    });
    if (!kap || !(hedef.closest('[data-tf-besin-ara]') || hedef.closest('[data-tf-besin-liste]'))) return;
    e.stopPropagation();
    var kalem = hedef.closest('.acilir-kalem');
    if (kalem && kalem._besin) { e.preventDefault(); besinSec(kap, kalem._besin); }
  }, true);

  /* ── 11 · CANLI BESİN DEĞERİ (eklendi) ──────────────────────────── */
  var onizlemeAdresi = form.getAttribute('data-hesap-onizleme');
  var besinPanosu = form.querySelector('[data-tf-besin-panosu]');
  var onizlemeZamani = null;
  var onizlemeSirasi = 0;

  function malzemeOgeleri() {
    return [].slice.call(form.querySelectorAll('[data-tekrarli-grup][data-ad="malzemeler"] > [data-tekrarli-liste] > [data-tekrarli-oge]'));
  }

  function satirYaz(el, metin, durum) {
    if (!el) return;
    el.setAttribute('data-tf-satir-durumu', durum || '');
    var s = el.querySelector('span');
    if (s) s.textContent = metin;
  }

  function onizlemeYaz(v) {
    if (besinPanosu) {
      Object.keys(v.degerler || {}).forEach(function (k) {
        var g = besinPanosu.querySelector('[data-tf-besin-deger="' + k + '"]');
        if (g) g.value = v.degerler[k];
      });
      var durum = besinPanosu.querySelector('[data-tf-besin-durum]');
      if (durum) {
        durum.setAttribute('data-tf-besin-durum', v.hesaplanabildi ? 'gorunur' : 'gizli');
        var i = durum.querySelector('i');
        if (i) i.className = 'fa-solid ' + (v.hesaplanabildi ? 'fa-circle-check' : 'fa-eye-slash');
        durum.querySelector('span').textContent = v.hesaplanabildi ? 'Tarif sayfasında besin kutusu görünür.'
          : 'Tarif sayfasında besin kutusu görünmez: ' + (v.nedenler || []).join(' ');
      }
      var kapsama = besinPanosu.querySelector('[data-tf-besin-kapsama]');
      if (kapsama) { kapsama.hidden = !v.kapsama; kapsama.querySelector('span').textContent = v.kapsama || ''; }
      var aileler = besinPanosu.querySelector('[data-tf-besin-aileler]');
      if (aileler) { aileler.hidden = !v.aileler; aileler.querySelector('span').textContent = 'Kaynak: ' + (v.aileler || ''); }
      var karisik = besinPanosu.querySelector('[data-tf-besin-karisik]');
      if (karisik) karisik.hidden = !v.karisik;
    }
    malzemeOgeleri().forEach(function (oge, i) {
      var s = (v.satirlar || [])[i];
      if (s) satirYaz(oge.querySelector('[data-tf-satir-durumu]'), s.metin, s.durum);
    });
    var etiket = form.querySelector('#tfBeslenme');
    var yardim = etiket ? etiket.closest('.alan').querySelector('.alan-yardim span') : null;
    if (yardim) {
      yardim.textContent = (v.oneri && v.oneri.length)
        ? 'Malzemelere göre öneri: ' + v.oneri.join(', ') + '. Öneri kendiliğinden yazılmaz; seçim senin onayındır. Glütensiz yalnız elle seçilir.'
        : 'Seçilen etiket tarif sayfasında ve süzgeçlerde görünür. Glütensiz yalnız elle seçilir.';
    }
  }

  function onizle() {
    if (!onizlemeAdresi) return;
    var veri = new FormData();
    new FormData(form).forEach(function (deger, ad) {
      if (ad.indexOf('gruplar[') === 0 || ad === 'porsiyon_sayisi') veri.append(ad, deger);
    });
    var sira = ++onizlemeSirasi;
    fetch(onizlemeAdresi, {
      method: 'POST', body: veri, credentials: 'same-origin',
      headers: { 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'X-CSRF-TOKEN': jetonMeta ? jetonMeta.getAttribute('content') : '' },
    })
      .then(function (y) { return y.ok ? y.json() : null; })
      .then(function (v) { if (v && sira === onizlemeSirasi) onizlemeYaz(v); })
      .catch(function () { /* önizleme bilgidir; kayıt sunucuda yeniden hesaplanır */ });
  }

  function onizlemeIste() {
    clearTimeout(onizlemeZamani);
    onizlemeZamani = setTimeout(onizle, 400);
  }

  function malzemeAlani(el) {
    return el.closest && (el.closest('#tfP-malzemeler') || el.closest('[data-tf-porsiyon]'));
  }
  form.addEventListener('input', function (e) {
    if (malzemeAlani(e.target) && !e.target.closest('[data-tf-besin-ara]')) onizlemeIste();
  });
  form.addEventListener('change', function (e) { if (malzemeAlani(e.target)) onizlemeIste(); });
  /* Satır eklendi, silindi ya da taşındı: liste değişince de yeniden hesaplanır. */
  if (window.MutationObserver) {
    var malzemePanosu = form.querySelector('#tfP-malzemeler');
    if (malzemePanosu) new MutationObserver(function (kayitlar) {
      if (kayitlar.some(function (k) { return k.type === 'childList' && k.target.hasAttribute && k.target.hasAttribute('data-tekrarli-liste'); })) onizlemeIste();
    }).observe(malzemePanosu, { childList: true, subtree: true });
  }

  /* ── 12 · GASTRO ÖNİZLEMESİ (eklendi) ───────────────────────────── */
  var gastroGirdi = form.querySelector('[data-tf-gastro-girdi]');
  var gastroZamani = null;
  var gastroSirasi = 0;

  function gastroSatir(ad, metin) {
    var el = form.querySelector('[data-tf-gastro-' + ad + ']');
    if (!el) return;
    el.hidden = !metin;
    el.querySelector('span').textContent = metin || '';
  }

  function gastroYaz(v) {
    var diller = Object.keys((v && v.adresler) || {}).map(function (d) { return d.toUpperCase(); });
    gastroSatir('baslik', v && v.baslik);
    gastroSatir('diller', diller.length ? 'Doğrulanmış adres: ' + diller.join(' · ') : '');
    gastroSatir('uyari', v && v.uyarilar ? v.uyarilar.join(' ') : '');
  }

  function gastroOnizle() {
    var id = (gastroGirdi.value || '').trim();
    var sira = ++gastroSirasi;
    if (!/^[1-9][0-9]*$/.test(id)) { gastroYaz(null); return; }
    var u = new URL(gastroGirdi.getAttribute('data-adres'), window.location.origin);
    u.searchParams.set('id', id);
    if (gastroGirdi.getAttribute('data-tarif')) u.searchParams.set('tarif', gastroGirdi.getAttribute('data-tarif'));
    fetch(u.pathname + u.search, { headers: { 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' }, credentials: 'same-origin' })
      .then(function (y) { return y.ok ? y.json() : null; })
      .then(function (v) { if (sira === gastroSirasi) gastroYaz(v); })
      .catch(function () { /* önizleme bilgidir; kayıt sunucuda doğrulanır */ });
  }

  if (gastroGirdi) gastroGirdi.addEventListener('input', function () {
    clearTimeout(gastroZamani);
    gastroZamani = setTimeout(gastroOnizle, 300);
  });

  window.addEventListener('load', aciginGorunsun);
  document.addEventListener('DOMContentLoaded', function () {
    durumYaz();
    tarihAlanlari();
  });
}());
