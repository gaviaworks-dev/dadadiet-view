/* kaynak: DadaGastro@9911d7ed98:public/f5/yonetim-tarifler.js · uyarlama: sayfa parametresi `page` (D liste sözleşmesi, TarifListesi); kabuk dosyayı rota adından değil sayfanın `<head>`inden bağlar (kitten sonra, defer; yakalama dinleyicileri `window`da); `gastro-ek-d` notu yerine `diet-ek` (aynı çip süzgeci, aynı kanca); bildirim ve "Geri al" tostu D'nin ortak bildirimiyle (`parcalar.yonetim.bildirim`), arşiv geri alma yok */
/**
 * Tarif Kütüphanesi (`/yonetim/tarifler`) — liste sürücüsü (Y06).
 *
 * Sayfa bu dosyayı `<head>`e ertelenmiş olarak basar (`@push('head')`); kit gövdenin sonunda
 * ertelenmeden koşar, yani bu dosyadan ÖNCE kurulur. Bu yüzden yakalama dinleyicileri PENCEREDE
 * (`window`, `true`): pencerenin yakalama evresi belgeninkinden önce gelir, kitin belge dinleyicileri
 * sonra tetiklenir (`/dadadiet-view/f5/yonetim-besinler.js` kalıbı).
 * ⚠ Herkese açık dosya: yönetim ucu yazılmaz, adresler markup'tan okunur.
 *
 * Süzgeç, arama, sıralama ve sayfa SUNUCUDA uygulanır; her denetim adresi değiştirir ve
 * sayfa yeniden yüklenir. Kitin ve `panel.js`in aynı öğelerdeki istemci davranışları
 * (satırları metinde süzme, istemci sıralaması, çip sayacı, "süzgeç temizlendi" tostu)
 * yakalama evresinde durdurulur. Açılırın açılıp kapanması kitte kalır.
 */
(function () {
  'use strict';

  var liste = document.querySelector('[data-tarif-liste]');
  if (!liste) return;
  var cubuk = liste.querySelector('.suzgec-cubuk');

  /* ── Adres ────────────────────────────────────────────────────────────────
     Süzgeç, arama ya da sıra değişince sayfa numarası düşer: 40. sayfada
     süzgeç daraltan biri boş bir sayfaya inmesin. */
  function adres(degis, sayfayiKoru) {
    var u = new URL(window.location.href);
    Object.keys(degis).forEach(function (k) {
      var v = degis[k];
      if (v === null || v === undefined || v === '') u.searchParams.delete(k);
      else u.searchParams.set(k, v);
    });
    if (!sayfayiKoru) u.searchParams.delete('page');

    return u.pathname + u.search;
  }
  function git(degis, sayfayiKoru) { window.location.assign(adres(degis, sayfayiKoru)); }

  /* Şeritteki süzgeç parametreleri (`q` ve `suz[...]`); `kok` verilirse yalnız onun içindekiler. */
  function parametreler(kok) {
    var degis = {};
    (kok || cubuk).querySelectorAll('[data-suzgec]').forEach(function (el) {
      degis[el.getAttribute('data-suzgec')] = null;
    });

    return degis;
  }

  /* Çipin parametresi: "Daha fazla süzgeç" öbeği kendisi bildirir, ana süzgeçte tetik bildirir. */
  function parametre(el) {
    var obek = el.closest('.suzgec-ek-obek[data-suzgec]');
    if (obek) return obek.getAttribute('data-suzgec');
    var yuzey = el.closest('.acilir-yuzey');
    var tetik = yuzey && yuzey.id ? cubuk.querySelector('[aria-controls="' + yuzey.id + '"]') : null;

    return tetik ? tetik.getAttribute('data-suzgec') : null;
  }

  /* ── 1 · Süzgeç çipi ve açılırın "Temizle"si ──────────────────────────────
     Açılırdaki "Temizle" yalnız o süzgeci siler ("Daha fazla süzgeç"inki o
     paneldekileri); şeridin sağındaki "Temizle" hepsini. */
  window.addEventListener('click', function (e) {
    if (!cubuk || !e.target.closest) return;
    var yuzey = e.target.closest('.acilir-yuzey');
    if (!yuzey || !cubuk.contains(yuzey)) return;
    var cip = e.target.closest('.cip.suzgec');
    var temizle = e.target.closest('[data-eylem="suzgec-temizle"]');
    if (!cip && !temizle) {
      /* Panelin boş yerine basmak bir şey seçmez. Kitin çip yakalayıcısı `data-deger`
         taşıyan öbeği çip sanıp tetiğin etiketini ezmesin. */
      if (yuzey.classList.contains('suzgec-ek')) e.stopPropagation();
      return;
    }
    e.preventDefault();
    e.stopPropagation();

    if (temizle) {
      if (yuzey.classList.contains('suzgec-ek')) return git(parametreler(yuzey));
      var ad = parametre(temizle);
      if (!ad) return;
      var tek = {};
      tek[ad] = null;
      return git(tek);
    }

    var p = parametre(cip);
    if (!p) return;
    var degis = {};
    degis[p] = cip.getAttribute('data-deger') || null;   /* "Tümü" `data-deger` taşımaz: süzgeç kalkar */
    git(degis);
  }, true);

  window.addEventListener('click', function (e) {
    var d = e.target.closest ? e.target.closest('[data-eylem="suzgec-temizle"]') : null;
    if (!d || !cubuk || !cubuk.contains(d) || d.closest('.acilir-yuzey')) return;
    e.preventDefault();
    e.stopPropagation();
    git(parametreler());
  }, true);

  /* ── 2 · Arama: Enter bütün kütüphanede arar ──────────────────────────────
     Yazarken satır süzülmez: kitin anlık süzgeci yalnız bu sayfanın satırlarına
     bakar ve kütüphanede olan bir tarifi "yok" gösterirdi. */
  var ara = document.getElementById('hkAra');
  var aranan = new URL(window.location.href).searchParams.get('q') || '';
  function aramaGonder() {
    var v = (ara.value || '').trim();
    if (v === aranan) return;
    aranan = v;
    git({ q: v || null });
  }
  if (ara) {
    ara.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      aramaGonder();
    });
    /* Kutunun "×" düğmesi aramayı boşaltır. */
    ara.addEventListener('search', function () { if (!ara.value) aramaGonder(); });
    window.addEventListener('input', function (e) {
      if (e.target === ara) e.stopPropagation();
    }, true);
  }

  /* ── 3 · Sıralama: aynı kolona ikinci basış yönü çevirir ─────────────────── */
  window.addEventListener('click', function (e) {
    var d = e.target.closest ? e.target.closest('th.sirali[data-sira] > button') : null;
    if (!d || !liste.contains(d)) return;
    e.preventDefault();
    e.stopPropagation();
    var th = d.parentElement;
    git({ sirala: th.getAttribute('data-sira'), yon: th.getAttribute('aria-sort') === 'ascending' ? 'desc' : 'asc' });
  }, true);

  /* ── 4 · Sayfalama ────────────────────────────────────────────────────────── */
  window.addEventListener('click', function (e) {
    var d = e.target.closest ? e.target.closest('.sayfa-dugme[data-sayfa]') : null;
    if (!d || d.disabled || !liste.contains(d)) return;
    e.preventDefault();
    e.stopPropagation();
    var n = d.getAttribute('data-sayfa');
    git({ page: n === '1' ? null : n }, true);
  }, true);

  /* ── 5 · Kalıcı silme: ortak sürücüde (`/dadadiet-view/f5/yonetim-kalici-silme.js`) ───────── */

  /* ── 6 · Seçili satırları dışa aktar ─────────────────────────────────────── */
  window.addEventListener('click', function (e) {
    var d = e.target.closest ? e.target.closest('[data-tarif-disa-aktar]') : null;
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    var u = new URL(d.getAttribute('data-tarif-disa-aktar'), window.location.origin);
    liste.querySelectorAll('#hkGovde input[name="idler[]"]:checked').forEach(function (k) {
      u.searchParams.append('idler[]', k.value);
    });
    window.location.assign(u.pathname + u.search);
  }, true);

  /* ── 7 · Satır önizlemesi: arka plan görseli ─────────────────────────────── */
  liste.querySelectorAll('.tarif-onizleme[data-gorsel]').forEach(function (el) {
    var yol = el.getAttribute('data-gorsel');
    if (yol) el.style.backgroundImage = 'url(' + JSON.stringify(yol) + ')';
  });

  /* ── 8 · Sunucunun sonucu ─────────────────────────────────────────────────
     Kitin adres okuyucusu (§22) süzgeci şeride işler, sonra bir "…süzgeciyle
     açıldı" notu düşürür ve boş durum kutusunu kendi ölçütüyle açıp kapar. Liste
     sunucuda zaten süzüldü; not sayfadaki 12 satırı sayıp ikinci bir sonuç
     söylerdi. Not kalkar, satırlar ve boş durum sunucunun bastığı gibi kalır. */
  /* `diet-ek.js`in (G `gastro-ek-d.js`) çip süzgeci de her açılışta ve her tıklamada satırları metinde süzer:
     bir yüzeyde yalnız ilk "Tümü"yü tanır, "Daha fazla süzgeç"teki öteki "Tümü"leri seçili
     değer sayıp bütün satırları eler, sonra tablo kabını gizleyip kartın İLK boş durumunu —
     "Liste yüklenemedi" kutusunu — açar ve süzgeç yokken "Temizle"yi gösterir (tarayıcıda
     ölçüldü: 12 satırın 0'ı görünür, Düzenle'ye basılamıyordu). O sürücünün kendi kancasıyla
     (`data-suzgec-disi`) yüzeyler dışarıda kalır; kitten önce koşar. */
  liste.querySelectorAll('.acilir-yuzey.suzgec').forEach(function (y) { y.setAttribute('data-suzgec-disi', ''); });
  var bosDurumlar = liste.querySelectorAll('.bos-durum[data-durum="bos"], .bos-durum[data-durum="bos-ilk"]');
  var bosIlk = [].map.call(bosDurumlar, function (el) { return el.hidden; });
  function sunucuHali() {
    document.querySelectorAll('.suzgec-adres-notu, .suzgec-bos-satiri').forEach(function (el) { el.remove(); });
    /* Kitin tetik sayacı yüzeyin YALNIZ ilk "Tümü"sünü tanır: "Daha fazla süzgeç"teki öbeklerin öteki "Tümü"leri seçili
       sayılıyordu (ölçüldü: süzgeç yokken rozet 4). Sayı sunucunundur (`data-sunucu-sayi`). */
    liste.querySelectorAll('.sayi[data-sunucu-sayi]').forEach(function (s) {
      var n = s.getAttribute('data-sunucu-sayi');
      s.textContent = n === '0' ? '' : n;
      s.setAttribute('data-sayi', n);
    });
    var govde = document.getElementById('hkGovde');
    if (govde) [].forEach.call(govde.rows, function (tr) { tr.hidden = false; });
    var tablo = document.getElementById('hkTablo');
    if (tablo) tablo.hidden = false;
    [].forEach.call(bosDurumlar, function (el, i) { el.hidden = bosIlk[i]; });
  }

  /* ── 9 · Bildirim: D'nin ortak tostu (`parcalar.yonetim.bildirim`); arşivden geri alma yok. ─────── */

  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(sunucuHali, 0);
  });
  window.addEventListener('load', sunucuHali);
})();
