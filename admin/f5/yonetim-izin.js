/* kaynak: DadaGastro@f38af276fe:public/f5/yonetim-izin.js · uyarlama: A4 sürücüsü ve kayıt tostu yok (D: liste KayitDonusu, tost parcalar.yonetim.bildirim); silme ve kişi çıkarma onayı `data-izin-onay` + DM_ONAY; form-hata-kurtarma D'nin dosyası */
/**
 * YETKİ GRUPLARI — liste (`/yonetim/uyeler/gruplar`) ve grup formu (`…/yeni`, `…/{anahtar}/duzenle`).
 *
 * İki sayfanın `<head>`inde bağlı. İşleri:
 *   · onay: `data-izin-onay` taşıyan gönderme düğmesi (grubu sil, kişiyi gruptan çıkar) kitin
 *     `DM_ONAY` penceresini açar; onaylanırsa düğme kendi formuyla (`form` + `formaction`)
 *     gönderilir. Kit yoksa hiçbir şey gönderilmez (`confirm()` yasak). Yakalama evresinde
 *     koşar: kitin tıklama dinleyicilerinden önce;
 *   · grup formunda `form-hata-kurtarma.js` (kit düzenleme kipinde `data-form-hata` damgalı hata
 *     kutularını geri açar);
 *   · matrisin bağımlılık kuralı, işaretleme anında (sunucu aynı kuralı kayıtta
 *     `IzinKatalogu::normalize` ile uygular): ekleme, düzenleme, silme ya da özel bir izin
 *     satırın görüntüle'sini açar; görüntüle kapanınca satırın hepsi kapanır. Sütun, bölüm ve
 *     satır "Tümü" kutuları kapsamdaki kutuları çevirir ve kapsamın durumunu gösterir (hepsi
 *     işaretli · bir kısmı · hiçbiri);
 *   · "Özet" kartı (modül · izin · hassas alan) işaretlemeyi izler; matrisin kabı taşınca devamı
 *     olan kenar solar;
 *   · adres `#uyeler` taşıyorsa formun Üyeler sekmesi açılır (listedeki kişi sayısı oraya bağlar).
 */
(function () {
  if (!document.getElementById('gfForm') || document.querySelector('script[data-form-hata-kurtarma]')) return;
  var h = document.createElement('script');
  h.src = '/dadadiet-view/f5/form-hata-kurtarma.js';
  h.async = false;
  h.setAttribute('data-form-hata-kurtarma', '');
  document.head.appendChild(h);
})();

(function () {
  'use strict';

  var IZIN = 'input[type=checkbox][name="izinler[]"]';

  function hepsi(kap, secici) { return [].slice.call(kap.querySelectorAll(secici)); }
  /** Kullanıcının çevirebildiği izin kutuları (kilitli kutular — Yönetici grubu — sayılmaz). */
  function acikKutular(kap) { return hepsi(kap, IZIN + ':not(:disabled)'); }

  /** "Tümü" kutusunun kapsamı: sütun (bütün tablo), bölüm (`tbody`) ya da satır. */
  function kapsam(matris, tumu) {
    var tur = tumu.getAttribute('data-izin-tumu');
    if (tur === 'sutun') {
      return acikKutular(matris).filter(function (k) {
        return k.getAttribute('data-izin-eylem') === tumu.getAttribute('data-izin-eylem');
      });
    }
    return acikKutular(tur === 'bolum' ? tumu.closest('tbody') : tumu.closest('tr'));
  }

  /** Satırın bağımlılık kuralı; `degisen` o satırda son çevrilen kutu. */
  function satirDuzelt(tr, degisen) {
    var gor = tr.querySelector(IZIN + '[data-izin-eylem="goruntule"]');
    if (!gor || gor.disabled) return;
    if (degisen === gor && !gor.checked) {
      acikKutular(tr).forEach(function (k) { k.checked = false; });
      return;
    }
    var yazma = acikKutular(tr).some(function (k) { return k !== gor && k.checked; });
    if (yazma) gor.checked = true;
  }

  function tumuleriGuncelle(matris) {
    hepsi(matris, '[data-izin-tumu]').forEach(function (t) {
      if (t.disabled) return;
      var ks = kapsam(matris, t);
      var isaretli = ks.filter(function (k) { return k.checked; }).length;
      t.checked = ks.length > 0 && isaretli === ks.length;
      t.indeterminate = isaretli > 0 && isaretli < ks.length;
    });
  }

  function ozetGuncelle(form) {
    var matris = form.querySelector('[data-izin-matris]');
    var hassas = form.querySelector('[data-izin-hassas]');
    function yaz(secici, deger) {
      var el = form.querySelector(secici);
      if (el) el.textContent = String(deger);
    }
    if (matris) {
      yaz('[data-izin-ozet-izin]', hepsi(matris, IZIN + ':checked').length);
      yaz('[data-izin-ozet-modul]', hepsi(matris, 'tr[data-izin-modul]').filter(function (tr) {
        return !!tr.querySelector(IZIN + ':checked');
      }).length);
    }
    if (hassas) yaz('[data-izin-ozet-hassas]', hepsi(hassas, IZIN + ':checked').length);
  }

  /** Taşan kabın devamı olan kenarı solar (`yonetim-izin.css` §3). */
  function solmaKur(kap) {
    function olc() {
      var sol = kap.scrollLeft > 1;
      var sag = kap.scrollLeft + kap.clientWidth < kap.scrollWidth - 1;
      kap.toggleAttribute('data-solma-sol', sol);
      kap.toggleAttribute('data-solma-sag', sag);
    }
    kap.addEventListener('scroll', olc, { passive: true });
    window.addEventListener('resize', olc);
    /* Kap gizli sekmede doğar (genişliği 0); sekme açılınca yeniden ölçülür. */
    if (window.ResizeObserver) new ResizeObserver(olc).observe(kap);
    olc();
  }

  /* Onay: düğme `data-izin-onay` (metin), isteğe bağlı `data-izin-onay-baslik` ve `-dugme`. Onaydan sonra
     ikinci tıklama kapıdan geçer (`data-izin-onaylandi`). */
  document.addEventListener('click', function (e) {
    var d = e.target.closest && e.target.closest('[data-izin-onay]');
    if (!d || d.disabled) return;
    if (d.getAttribute('data-izin-onaylandi') === '1') { d.removeAttribute('data-izin-onaylandi'); return; }
    e.preventDefault();
    e.stopPropagation();
    if (typeof window.DM_ONAY !== 'function') return;
    window.DM_ONAY(d.getAttribute('data-izin-onay-baslik') || 'Emin misin?', d.getAttribute('data-izin-onay'),
      d.getAttribute('data-izin-onay-dugme') || 'Sil', function (evet) {
        if (!evet) return;
        var form = d.form;
        if (!form) return;
        if (typeof form.requestSubmit === 'function') { form.requestSubmit(d); return; }
        d.setAttribute('data-izin-onaylandi', '1');
        d.click();
      });
  }, true);

  document.addEventListener('DOMContentLoaded', function () {
    var form = document.getElementById('gfForm');
    if (!form) return;
    /* Listedeki kişi sayısı grubun Üyeler sekmesini açar (`#uyeler`). Sekmeyi panel.js sürüyor;
       tıklama öbür DOMContentLoaded dinleyicilerinden sonra. */
    if (window.location.hash === '#uyeler') {
      setTimeout(function () {
        var sekme = document.getElementById('gfS-uyeler');
        if (sekme) sekme.click();
      }, 0);
    }

    var matris = form.querySelector('[data-izin-matris]');
    if (matris) {
      matris.addEventListener('change', function (e) {
        var k = e.target;
        if (!(k instanceof HTMLInputElement) || k.type !== 'checkbox') return;
        if (k.hasAttribute('data-izin-tumu')) {
          var ks = kapsam(matris, k);
          ks.forEach(function (x) { x.checked = k.checked; });
          /* Görüntüle sütununu kapatmak her satırın hepsini kapatır; öbür kapsamlarda
             işaretlenen yazma izni satırın görüntüle'sini açar. */
          var satirlar = [];
          ks.forEach(function (x) { var tr = x.closest('tr'); if (satirlar.indexOf(tr) === -1) satirlar.push(tr); });
          satirlar.forEach(function (tr) {
            var gor = tr.querySelector(IZIN + '[data-izin-eylem="goruntule"]');
            satirDuzelt(tr, ks.indexOf(gor) !== -1 ? gor : null);
          });
        } else if (k.matches(IZIN)) {
          satirDuzelt(k.closest('tr'), k);
        }
        tumuleriGuncelle(matris);
        ozetGuncelle(form);
      });
      tumuleriGuncelle(matris);
      var kap = matris.closest('[data-izin-kap]');
      if (kap) solmaKur(kap);
    }
    var hassas = form.querySelector('[data-izin-hassas]');
    if (hassas) hassas.addEventListener('change', function () { ozetGuncelle(form); });
  });
})();
