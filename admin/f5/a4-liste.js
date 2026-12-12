/* kaynak: DadaGastro@4615a4af16:public/f5/a4-liste.js · uyarlama: birebir (reklam verenler ve komisyon formu yükleyicileri bu sürücüyü çağırıyordu, Diet'te yoktu → 404; F37 E2E yakaladı) */
/**
 * A4 · OPERASYON SÜRÜCÜSÜ — kanonun maket kilidini aşan tek katman.
 *
 * 🔴 NEDEN VAR: `public/kanon/admin-kit.js` kendi başlığında yazıyor —
 * "Betik FORM GÖNDERMEZ. Maket kilidi: hiçbir eylem sunucuya gitmez,
 * 'kaydedildi' bir görsel geri bildirimdir." Kanon DEĞİŞTİRİLMEZ, türetilmiş
 * markupa eleman EKLENMEZ. Geriye tek meşru yol kalıyor: YAKALAMA EVRESİNDE
 * koşan, donörün dinleyicisine sıra gelmeden yayılımı kesen ve gerçek uca
 * giden bir sürücü (`docs/F5-AJAN-BRIEF.md §2.1`).
 *
 * 🔴 SÜRÜCÜ EKRANIN BEYNİ DEĞİL, YALNIZ TERCÜMANI. Liste sözleşmesinin yedi
 * kaleminin tamamı SUNUCUDA yaşıyor ve adres çubuğunda taşınıyor
 * (`?ara=&rol=&sirala=&yon=&sayfa=&kolon=&sekme=`). Bu betik hiç koşmasa bile
 * her ekran adresle sürülebilir kalır — ölçüt JS'e değil sunucuya bağlıdır.
 * Burada tek satır süzme, sıralama ya da sayfalama YOK; olsaydı ekran iki
 * gerçeğe sahip olurdu ve hangisinin doğru olduğu ölçülemezdi.
 *
 * 🔴 YAZMA GERÇEK FORMLA GİDER. `fetch` ile gönderip cevabı yutmak, 422'yi
 * görünmez yapardı — F3'ün kabul kapısındaki kusurun ta kendisi. Bunun yerine
 * gizli bir `<form>` kurulup GÖNDERİLİYOR: sunucu yönlendiriyor, oturum
 * flaşı ve doğrulama hataları ekrana kendi kalıbıyla basılıyor.
 */
(function () {
  'use strict';
  if (window.__A4_SURUCU__) return;
  window.__A4_SURUCU__ = true;

  /** CSRF — kabuğun kimlik `<meta>`sından; donörün gömülü `_token`ı bizde 419 verir. */
  function jeton() {
    var m = document.querySelector('meta[name="csrf-token"]');
    if (m && m.content) return m.content;
    var k = document.querySelector('meta[name="dada-kimlik"]');
    if (!k) return '';
    try { return (JSON.parse(k.getAttribute('content')) || {}).csrf || ''; } catch (e) { return ''; }
  }

  function git(adres) { if (adres) window.location.href = adres; }

  /** Adresin bir parametresini değiştirip döner; sayfa numarası her seferinde sıfırlanır. */
  function adres(anahtar, deger) {
    var u = new URL(window.location.href);
    if (deger === null || deger === '') u.searchParams.delete(anahtar);
    else u.searchParams.set(anahtar, deger);
    u.searchParams.delete('sayfa');
    u.searchParams.sort();
    return u.pathname + (u.searchParams.toString() ? '?' + u.searchParams.toString() : '');
  }

  /** Çok değerli bir ekseni aç/kapa. */
  function eksenDegis(eksen, deger) {
    var u = new URL(window.location.href);
    var ham = u.searchParams.get(eksen);
    var liste = ham ? ham.split(',').filter(Boolean) : [];
    var i = liste.indexOf(deger);
    if (i === -1) liste.push(deger); else liste.splice(i, 1);
    return adres(eksen, liste.join(','));
  }

  var islemSuruyor = false;
  var kilitlenenler = [];
  function islemDurumu(metin) {
    var alan = document.querySelector('[data-a4-islem-durumu]');
    if (!alan) return;
    alan.textContent = metin; alan.hidden = !metin;
    alan.classList.toggle('goster', !!metin);
    if (metin) { alan.focus(); alan.scrollIntoView({ block: 'nearest' }); }
  }
  function islemKilidi(acik) {
    var kapsam = document.querySelector('[data-a4-islem-kapsami]');
    if (!kapsam) return;
    islemSuruyor = acik;
    kapsam.setAttribute('aria-busy', String(acik));
    if (acik) {
      kilitlenenler = [].slice.call(kapsam.querySelectorAll('[data-a4-gonder], [data-a4-islem], input[data-sec], [id$="Hepsi"]'))
        .map(function (el) { return { el: el, disabled: el.disabled }; });
      kilitlenenler.forEach(function (k) { k.el.disabled = true; });
    } else {
      kilitlenenler.forEach(function (k) { k.el.disabled = k.disabled; });
      kilitlenenler = [];
    }
  }
  window.addEventListener('pageshow', function () {
    if (islemSuruyor) { islemKilidi(false); islemDurumu(''); }
  });

  /**
   * GERÇEK GÖNDERİM — gizli form, POST, tam sayfa yenileme.
   * @param {string} uc  hedef adres
   * @param {Object} veri  alan adı → değer
   * @param {Element} [dugme]  basılan düğme; `data-a4-dosyalar` taşıyorsa dosyalar da gider
   */
  function gonder(uc, veri, dugme) {
    if (islemSuruyor) return;
    var f = document.createElement('form');
    f.method = 'POST';
    f.action = uc;
    f.style.display = 'none';
    function alan(ad, deger) {
      var i = document.createElement('input');
      i.type = 'hidden'; i.name = ad; i.value = deger;
      f.appendChild(i);
    }
    alan('_token', jeton());
    Object.keys(veri || {}).forEach(function (k) {
      var v = veri[k];
      if (Array.isArray(v)) v.forEach(function (x) { alan(k + '[]', x); });
      else if (v !== null && v !== undefined) alan(k, v);
    });
    dosyalariEkle(f, dugme);
    document.body.appendChild(f);
    islemKilidi(true);
    islemDurumu('İşlem sürüyor… Sonuç geldiğinde liste güncellenecek.');
    try { f.submit(); } catch (e) {
      f.remove(); islemKilidi(false);
      islemDurumu('İşlem gönderilemedi. Lütfen yeniden dene.');
    }
  }

  /**
   * `data-a4-dosyalar="#girdi,[data-bayrak]"` — DOSYA GİZLİ FORMA TAŞINIR (duyuru formu, Beyar 3 Eki).
   *
   * Gizli form yalnız `hidden` metin taşıyordu; ortak görsel alanının (`parcalar/yonetim/gorsel-alani`) seçtiği ve
   * kırptığı dosya sunucuya hiç gitmezdi. Dosya girdisi seçimiyle birlikte kopyalanır (`files` atanır, sayfadaki
   * girdi yerinde kalır) ve form `multipart` olur. Dosya dışı öğe (alanın "varsayılana dön" bayrağı) yalnız
   * etkinken gider: bileşen onu çarpıya basılınca açar.
   */
  function dosyalariEkle(f, dugme) {
    var sec = dugme && dugme.getAttribute && dugme.getAttribute('data-a4-dosyalar');
    if (!sec) return;
    sec.split(',').forEach(function (parca) {
      parca = parca.trim();
      if (!parca) return;
      [].slice.call(document.querySelectorAll(parca)).forEach(function (el) {
        if (!el.name || el.disabled) return;
        if (el.type === 'file') {
          if (!el.files || el.files.length === 0) return;
          var k = document.createElement('input');
          k.type = 'file'; k.name = el.name;
          k.files = el.files;
          f.appendChild(k);
          f.enctype = 'multipart/form-data';
          return;
        }
        var i = document.createElement('input');
        i.type = 'hidden'; i.name = el.name; i.value = el.value;
        f.appendChild(i);
      });
    });
  }

  /**
   * `data-a4-alanlar="#a,#b"` — okunacak girdilerin `name`i alan adı olur.
   *
   * İki biçim daha var ve ikisi de ÖLÇÜLMÜŞ bir gereksinimden doğdu:
   *   `ad:#sel`   donörün girdisinde `name` YOK ve markupa öznitelik yerine
   *               anlam eklemek istemiyoruz — ad seçicinin yanında durur.
   *   contenteditable  kanon editörünün yüzeyi bir `<div contenteditable>`;
   *               `value`si yoktur, `innerHTML`i vardır. Gizli bir `<input>`
   *               eklemek "markupa eleman eklemek" olurdu.
   */
  function alanlariTopla(dugme) {
    /* 🔴 TinyMCE'NİN DEĞERİ `textarea.value`DA DEĞİL — ölçüldü.
       `admin-editor.js` `data-editor` damgalı her `textarea`yı TinyMCE'ye
       veriyor; kullanıcının yazdığı iframe'de yaşıyor ve `textarea.value`
       AÇILIŞTAKİ değeri taşımaya devam ediyor. Yani zengin metin alanı olan
       her form "kaydedildi" der, kaydedilen ESKİ metindir — markup taşındı,
       davranış kalmadı. `triggerSave()` TinyMCE'nin kendi sözleşmesidir ve
       tüm örnekleri textarea'ya geri yazar. */
    try { if (window.tinymce && window.tinymce.triggerSave) window.tinymce.triggerSave(); } catch (e) {}
    var veri = {};
    var ham = dugme.getAttribute('data-a4-veri');
    if (ham) { try { Object.assign(veri, JSON.parse(ham)); } catch (e) {} }
    var sec = dugme.getAttribute('data-a4-alanlar');
    if (sec) {
      sec.split(',').forEach(function (parca) {
        parca = parca.trim();
        if (!parca) return;
        var ad = null;
        var i = parca.indexOf(':');
        if (i > 0 && parca.charAt(0) !== '#' && parca.charAt(0) !== '.' && parca.charAt(0) !== '[') {
          ad = parca.slice(0, i); parca = parca.slice(i + 1);
        }
        var el = document.querySelector(parca);
        if (!el) return;
        if (!ad) ad = el.name;
        if (!ad) return;
        /* 🔴 ÇOK DİLLİ ALAN İKİ YERDEN GÖNDERİLMEZ. Kanon `data-dil` gören
           alanın `name`ini SÖKÜYOR (`admin-kit.js:5898`) ve değeri
           `<ad>[<kod>]` depolarına taşıyor — kendi şerhinde de yazıyor:
           "İki yerden gönderilseydi sunucu hangisini alacağını bilemezdi."
           Düz `baslik` ile `baslik[tr]` aynı gövdede çarpışır; sunucuda biri
           ötekini siler. Değer yalnız depolardan gider, `DilDepolari::duzle`
           onu kaynak dilin düz adına indirir. */
        if (el.hasAttribute('data-dil-ad')) return;
        if (el.isContentEditable) veri[ad] = el.innerHTML;
        else if (el.type === 'checkbox') veri[ad] = kutuDegeri(el);
        else veri[ad] = el.value;
      });
    }
    dilDepolariniEkle(veri);
    return veri;
  }

  /**
   * ÇEVİRİ DEPOLARI DA GİDER — yoksa dil sekmesi bir SÜS olur.
   *
   * 🔴 Sürücü gerçek formu değil KENDİ gizli formunu gönderiyor; kitin
   * `<ad>[<kod>]` depoları o formda yok. Ölçülmeseydi ekran iki sekme
   * gösterir, İngilizce metin hiçbir zaman kaydedilmezdi — yalan yüzeyin
   * en sessiz biçimi. `CeviriYazici` kaynak dili zaten atlıyor.
   */
  function dilDepolariniEkle(veri) {
    var depolar = document.querySelectorAll('input[type=hidden][data-dil-depo][name]');
    for (var i = 0; i < depolar.length; i++) veri[depolar[i].name] = depolar[i].value;
  }

  /**
   * ONAY KUTUSUNUN DEĞERİ HER ZAMAN '1' DEĞİLDİR — ölçüldü, 500 verdi.
   *
   * 🔴 İlk sürüm her `checkbox`ı bir BAYRAK sanıyordu (`checked ? '1' : '0'`).
   * `admin-duyuru-form`da "Gösterim alanı" dört onay kutusu ama sütun tek
   * `string(32)`: kutuların `value`si `panel_karti · ust_bant · …`. Sürücü
   * `gosterim_alani=1` gönderiyordu ve sunucu haklı olarak reddediyordu —
   * "The selected gosterim alani is invalid". Ekran "kaydedildi" diyor,
   * kayıt DÜŞMÜYORDU; yalan yüzeyin ta kendisi.
   *
   * Ayrım `value`den okunuyor: tarayıcı `value` yazılmamış bir kutuya `'on'`
   * verir — o zaman kutu bir bayraktır. Kendi `value`si varsa DEĞER taşır.
   */
  function kutuDegeri(el) {
    if (!el.checked) return '0';
    var v = el.getAttribute('value');
    return (v && v !== 'on') ? v : '1';
  }

  /** Toplu işlem: seçili satırların id'leri. */
  function seciliIdler() {
    return [].slice.call(document.querySelectorAll('input[data-sec]:checked'))
      .map(function (i) { return i.value; })
      .filter(function (v) { return v !== '' && v !== 'on'; });
  }

  /** Toplu çubuğun görünürlüğünü ve sayısını seçime bağla. */
  function topluTazele() {
    var cubuk = document.querySelector('[data-a4-toplu], [data-a4-toplu-disa]');
    if (!cubuk) return;
    var n = seciliIdler().length;
    cubuk.hidden = n === 0;
    var b = cubuk.querySelector('b');
    if (b) b.textContent = n + ' ' + (b.textContent.replace(/^\d+\s*/, '') || 'seçildi');
  }

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t && t.matches && t.matches('input[data-sec]')) topluTazele();
    if (t && t.matches && t.matches('#uyHepsi, [id$="Hepsi"]')) {
      [].slice.call(document.querySelectorAll('input[data-sec]')).forEach(function (i) { i.checked = t.checked; });
      topluTazele();
    }
    /* Kolon seçimi — açık kolonların KÜMESİ adrese yazılır. Boş dize
       anlamlıdır ("hiçbir isteğe bağlı kolon"), `null` değil.
     *
     * 🔴 CANLI `checked` KULLANICININ SEÇİMİ DEĞİLDİR — A4c ölçtü. Kanonun
     * duyarlı kolon disiplini (`admin-kit.js`) dar ekranda kolonu gizleyip
     * kutuyu o GERÇEĞE eşitliyor ve bunu haklı olarak yapıyor: menü neyin
     * görünür olduğu konusunda yalan söylememeli. Ama biz o kutuları
     * "kullanıcı bu kolonları istiyor" diye okuyorduk. 1280px'te ölçüldü:
     * `sablon` ve `kayit` kutuları işaretsiz kalıyor, "Kanal"ı kapatan tek
     * tıklama `?kolon=durum,tarih` yazıyor ve İKİ KOLON DAHA gidiyor. Geri
     * alınabilir ama sessiz, ve on üç A4 liste ekranının hepsinde aynı.
     *
     * Taban: adreste `kolon` varsa O, yoksa EKRANDA görünen küme — sunucunun
     * bastığı `<th data-kolon>`lardan kanonun `gizli` sınıfıyla gizledikleri
     * düşer. 🔴 ÖLÇÜLDÜ (karar 56.2): taban sunucunun kümesiyken bir kolonu
     * kaldıran tık disiplinin gizlediği kolonu da adrese yazıyordu; adresteki
     * seçim disiplini yendiği için (karar 46.3) kullanıcının seçmediği kolon
     * beliriyordu (Ödemeler "Kullanıcı" kaldır → "Yöntem" gelir; dört A4
     * listesi, 1440 ve 390). Tıklanan kolon dışında hiçbir şey kıpırdamaz. */
    if (t && t.matches && t.matches('input[data-a4-kolon]')) {
      e.stopImmediatePropagation();
      var kap = t.closest('[data-a4-kolon-kap]');
      var u = new URL(window.location.href);
      var kutular = [].slice.call(kap.querySelectorAll('input[data-a4-kolon]'));
      var adreste = u.searchParams.get('kolon');
      var taban;
      if (adreste !== null) {
        taban = adreste === '' ? [] : adreste.split(',');
      } else {
        /* ⚠ Bir kartta dört tablo olabiliyor (sekme panelleri) ve menü tek;
           kanon da kartın İLK tablosunu yönetiyor. */
        var kart = kap.closest('.kart') || document;
        var tablo = kart.querySelector('.tablo table, table');
        taban = kutular
          .filter(function (i) {
            var th = tablo && tablo.querySelector('th[data-kolon="' + i.getAttribute('data-kolon-anahtar') + '"]');
            return th && !th.classList.contains('gizli');
          })
          .map(function (i) { return i.getAttribute('data-a4-kolon'); });
      }
      var tiklanan = t.getAttribute('data-a4-kolon');
      var acik = kutular
        .map(function (i) { return i.getAttribute('data-a4-kolon'); })
        .filter(function (ad) {
          return ad === tiklanan ? t.checked : taban.indexOf(ad) !== -1;
        });
      u.searchParams.set('kolon', acik.join(','));
      u.searchParams.delete('sayfa');
      u.searchParams.sort();
      git(u.pathname + '?' + u.searchParams.toString());
    }
  }, true);

  /* Arama — Enter sunucuya gider. `input` olayında gitmek her harfte bir
     istek doğururdu; ölçüm aracı da ölçtüğünü değiştirirdi. */
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (!t || !t.matches || !t.matches('[data-a4-ara]')) return;
    if (e.key !== 'Enter') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    git(adres('ara', t.value.trim()));
  }, true);

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (islemSuruyor && t.closest('[data-a4-gonder], [data-a4-islem]')) {
      e.preventDefault(); e.stopImmediatePropagation(); return;
    }

    /* 1 · doğrudan adres taşıyan yüzeyler (sekme · sayfalama · sıralama seçimi · temizle) */
    var bag = t.closest('[data-a4-adres]');
    if (bag && !bag.disabled) {
      e.preventDefault(); e.stopImmediatePropagation();
      git(bag.getAttribute('data-a4-adres'));
      return;
    }

    /* 2 · dışa aktarım — dosya gerçekten iner */
    var disa = t.closest('[data-a4-disa]');
    if (disa) {
      e.preventDefault(); e.stopImmediatePropagation();
      git(disa.getAttribute('data-a4-disa'));
      return;
    }

    /* 3 · süzgeç çipi */
    var cip = t.closest('[data-a4-deger]');
    if (cip) {
      var kap = cip.closest('[data-a4-eksen]');
      if (kap) {
        e.preventDefault(); e.stopImmediatePropagation();
        git(eksenDegis(kap.getAttribute('data-a4-eksen'), cip.getAttribute('data-a4-deger')));
        return;
      }
    }

    /* 4 · tablo başlığından sıralama — yön aynı alana ikinci tıklamada döner */
    var th = t.closest('th[data-a4-alan]');
    if (th) {
      e.preventDefault(); e.stopImmediatePropagation();
      var u = new URL(window.location.href);
      var alan = th.getAttribute('data-a4-alan');
      var yon = (u.searchParams.get('sirala') === alan && u.searchParams.get('yon') !== 'azalan') ? 'azalan' : 'artan';
      u.searchParams.set('sirala', alan); u.searchParams.set('yon', yon);
      u.searchParams.delete('sayfa'); u.searchParams.sort();
      git(u.pathname + '?' + u.searchParams.toString());
      return;
    }

    /* 5 · toplu işlem */
    var islem = t.closest('[data-a4-islem]');
    if (islem) {
      e.preventDefault(); e.stopImmediatePropagation();
      var cubuk = islem.closest('[data-a4-toplu]');
      var idler = seciliIdler();
      if (!cubuk || islem.disabled) return;
      if (idler.length === 0) { islemDurumu('Önce en az bir içerik seç.'); return; }
      var ek = alanlariTopla(islem);
      ek.islem = islem.getAttribute('data-a4-islem');
      ek.idler = idler;
      gonder(cubuk.getAttribute('data-a4-toplu'), ek);
      return;
    }

    /* 5b · SEÇİLİ SATIRLARIN DIŞA AKTARIMI — `admin-log` gibi DEĞİŞTİRİLEMEZ
       kütüklerde tek toplu eylem budur. POST değil GET: dosya gerçekten
       inecekse tarayıcı yönlendirmesi gerekir, `fetch` cevabı yutar. */
    var disaSecili = t.closest('[data-a4-disa-secili]');
    if (disaSecili) {
      e.preventDefault(); e.stopImmediatePropagation();
      var kap = disaSecili.closest('[data-a4-toplu-disa]');
      var secili = seciliIdler();
      if (!kap || secili.length === 0) return;
      var temel = kap.getAttribute('data-a4-toplu-disa');
      git(temel + (temel.indexOf('?') === -1 ? '?' : '&') + 'idler=' + secili.join(','));
      return;
    }

    /* 6 · tekil yazma ucu */
    var uc = t.closest('[data-a4-gonder]');
    if (uc) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (uc.disabled) return;
      var onay = uc.getAttribute('data-a4-onay');
      /* Paneldeki her onay kitin penceresinde (Beyar, 28 Eyl: kalıcı silmede "Emin misin?",
         tek "Sil" düğmesi; panel tek bir bütün gibi). Başlık `data-a4-onay-baslik`ten, yoksa
         metnin ilk sorusundan ("Yorum kaldırılsın mı?"), o da yoksa "Emin misin?". Düğme
         `data-a4-onay-dugme`den, yoksa ucun kısa yazısından ("Yorumu kaldır"); yazısız silme
         ikonunda "Sil", öbürlerinde "Tamam". Kit yüklenmemiş sayfada tarayıcının penceresi kalır. */
      if (onay && typeof window.DM_ONAY === 'function') {
        var baslik = uc.getAttribute('data-a4-onay-baslik');
        var metin = onay;
        if (!baslik) {
          var soru = onay.indexOf('?');
          if (soru > 0 && soru < 90) { baslik = onay.slice(0, soru + 1).trim(); metin = onay.slice(soru + 1).trim(); }
          else baslik = 'Emin misin?';
        }
        var yazi = (uc.textContent || '').replace(/\s+/g, ' ').trim();
        var silme = uc.matches('.yikici, [data-islem="sil"]');
        var dugmeMetni = uc.getAttribute('data-a4-onay-dugme') || (yazi && yazi.length <= 24 ? yazi : (silme ? 'Sil' : 'Tamam'));
        window.DM_ONAY(baslik, metin, dugmeMetni, function (evet) {
          if (evet) gonder(uc.getAttribute('data-a4-gonder'), alanlariTopla(uc), uc);
        });
        return;
      }
      if (onay && !window.confirm(onay)) return;
      gonder(uc.getAttribute('data-a4-gonder'), alanlariTopla(uc), uc);
    }
  }, true);

  /* Bu dosya `createElement` ile eşzamansız yüklenir ve `DOMContentLoaded`dan SONRA koşar: olaya
     bağlanan tazeleme hiç koşmuyordu. Geri gezinmede tarayıcı formsuz kutuların işaretini DCL'den de
     SONRA geri getirir (ölçüldü: DCL'de 0, load'da 1); çubuk `load`da seçimle eşitlenir. */
  if (document.readyState === 'complete') topluTazele();
  else window.addEventListener('load', topluTazele);
})();
