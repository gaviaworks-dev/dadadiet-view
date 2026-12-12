/* Diyetisyen paneli · kanon admin-kit eki (Deploy-6, Beyar K160 madde 5: panel kanon `public/kanon/admin-kit.js`'i yükler, kopya yok).
   Kanon kitin adres okuyucusu (`adrestenSuzgec`, §22) adresteki her parametreyi süzgeç sayar; `SUZGEC_DISI` listesi kanonda sabittir
   (bayt kilitli, `public/kanon/HASH.sha256`) ve panelin görünüm parametresini bilmez. `?gorunum=kart` (Danışanlarım kart görünümü,
   sunucu bağı) "eşleşen kayıt yok" notu basıp satırları gizliyordu (PARITE-diyetisyen D4).
   Bu dosya kitten ÖNCE yüklenir: DOMContentLoaded'da süzgeç olmayan panel parametrelerini adresten geçici olarak çıkarır (kit o anda
   okur), bütün DOMContentLoaded dinleyicileri bitince (setTimeout 0) aynı değerleri adrese geri yazar. Sayfa yeniden yüklenmez.
   R18 (7f-panel, 12.11): panelin bütün listeleri SUNUCUDA süzülür; aynı hata sunucu süzgeçlerinde de vardı. Beslenme Planları'nın
   sekme bağı (`suz[durum]=aktif|taslak|arsiv|sablon`), Danışanlarım'ın Paket/Takip çipi (`suz[paket]`, `suz[takip]`), Kazançlarım'ın
   durum segmenti (`durum=odendi|beklemede|iade`) ve arama (`q`) kitte "<alan>: <değer> süzgeciyle açıldı" notu basıyor ve sunucunun
   zaten süzdüğü satırları metin eşleşmesiyle GİZLİYORDU (ör. Aktif sekmesi: 4 satırın 4'ü gizli, "eşleşen kayıt yok"; "odendi"
   "Ödendi"yle eşleşmez). Prototipte bu not yok. Bu adlar da kitten saklanır: `gorunum`, `q`, `durum`, `sayfada` (R18 sayfa boyu) ve `suz[...]` ile başlayan her ad. */
(function () {
  'use strict';
  var SUZGEC_DEGIL = ['gorunum', 'q', 'durum', 'sayfada'];
  var sunucuSuzgeci = function (ad) { return SUZGEC_DEGIL.indexOf(ad) !== -1 || ad.indexOf('suz[') === 0; };
  /* R18 (12.11, 7f-panel-2 bulgusu, Beslenme Planları › Şablonlar): görünüm o sekmede KENDİ içeriğini (kartlar) çiziyor, tablo gizli ve
     satırsız. Kit yine de adres parametresini o tabloya metin süzgeci yapıp "… süzgeciyle açıldı — eşleşen kayıt yok" / "0 kayıt" diyordu.
     Genel kural: kitin hedef aldığı tablo (`.tablo tbody, table tbody`, kitle aynı seçici) yoksa, gizli bir kabın içindeyse ya da
     satırsızsa kit adresten HİÇBİR parametreyi süzgeç okumaz (kitin kendi `SUZGEC_DISI` adları zaten okunmaz, onlara dokunulmaz). */
  var KIT_DISI = ['id', 'kas', 'c', 'slug', 'h', 'test', 'kod', 'kayit', 'sekme', 'sirala', 'yon', 'sayfa', 'dil'];
  var tabloYok = function () {
    if (!document.querySelector('.suzgec-cubuk')) return false;
    var t = document.querySelector('.tablo tbody, table tbody');
    return !t || !t.rows.length || !!t.closest('[hidden]');
  };
  /* R18 K-7/K-8 (12.11, doğrulayıcı): eski sürüm adresi `setTimeout(0)` ile geri yazıyordu. Bu dosya ve kit `defer`; çalıştıklarında
     `readyState` 'interactive' olduğu için kit `adrestenSuzgec`i KENDİ yürütmesinde hemen koşar. Kit dosyası henüz inmemişse olay döngüsü
     iki betik arasında döner ve 0 ms'lik zamanlayıcı KİTTEN ÖNCE ateşlenip adresi geri yazıyordu → kit süzgeci yine okuyup satırları
     gizliyordu (tıklamayla gelen sayfada ara ara 0 satır + not). Geri yazma artık DOMContentLoaded'dan SONRA (bütün defer betikler ve
     DOMContentLoaded dinleyicileri koşmuş olur); geç yüklenmede `load` yedeği. Tek sefer. */
  function ayir() {
    var u = new URL(location.href);
    var alinan = [];
    var adlar = [];
    var hepsi = tabloYok();
    u.searchParams.forEach(function (_, ad) {
      if ((sunucuSuzgeci(ad) || (hepsi && KIT_DISI.indexOf(ad) === -1)) && adlar.indexOf(ad) === -1) adlar.push(ad);
    });
    adlar.forEach(function (ad) {
      alinan.push([ad, u.searchParams.getAll(ad)]);
      u.searchParams.delete(ad);
    });
    if (!alinan.length) return;
    history.replaceState(history.state, '', u);
    var yazildi = false;
    var geriYaz = function () {
      if (yazildi) return;
      yazildi = true;
      var g = new URL(location.href);
      alinan.forEach(function (p) { p[1].forEach(function (v) { g.searchParams.append(p[0], v); }); });
      history.replaceState(history.state, '', g);
    };
    if (document.readyState === 'complete') { setTimeout(geriYaz, 0); return; }
    document.addEventListener('DOMContentLoaded', function () { setTimeout(geriYaz, 0); });
    window.addEventListener('load', geriYaz);
  }
  ayir();
})();
