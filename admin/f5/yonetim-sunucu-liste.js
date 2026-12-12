/* kaynak: DadaGastro@abce20980b:public/f5/yonetim-puf-noktalari.js · uyarlama: ekrandan bağımsız (kök `[data-sunucu-liste]`, G `[data-puf-liste]`; arama `input[data-suzgec="q"]`, G `#tsAra`; satır gövdesi `tbody[data-liste-govde]`, G `#tsGovde`); §6 dışa aktar `/dadadiet-view/f5/yonetim-disa-aktar.js`e, §9 bildirim D'nin `parcalar.yonetim.bildirim`ine (`DM_TOAST`) taşındı; önizleme sınıfı `.liste-onizleme` (G `.puf-onizleme`) */
/**
 * SUNUCU LİSTESİ SÜRÜCÜSÜ — `App\Yonetim\Servisler\Liste\SunucuListesi` ekranları.
 *
 * Süzgeç, arama, sıralama ve sayfa SUNUCUDA uygulanır; her denetim adresi değiştirir ve sayfa yeniden
 * yüklenir. Kitin ve `panel.js`in aynı öğelerdeki istemci davranışları (satırları metinde süzme, istemci
 * sıralaması, çip sayacı, "süzgeç temizlendi" tostu) yakalama evresinde durdurulur. Açılırın açılıp
 * kapanması kitte kalır. Sayfa bu dosyayı `<head>`e ertelenmiş bağlar: kitten ÖNCE koşar.
 *
 * Adres: `q` · `suz[<ad>]` · `sirala` + `yon` · `sayfa`. Süzgeç, arama ya da sıra değişince sayfa düşer.
 * ⚠ Herkese açık dosya: yönetim ucu yazılmaz, adresler markup'tan okunur.
 */
(function () {
  'use strict';

  var liste = document.querySelector('[data-sunucu-liste]');
  if (!liste) return;
  var cubuk = liste.querySelector('.suzgec-cubuk');

  /* ── Adres ─────────────────────────────────────────────────────────────── */
  function adres(degis, sayfayiKoru) {
    var u = new URL(window.location.href);
    Object.keys(degis).forEach(function (k) {
      var v = degis[k];
      if (v === null || v === undefined || v === '') u.searchParams.delete(k);
      else u.searchParams.set(k, v);
    });
    if (!sayfayiKoru) u.searchParams.delete('sayfa');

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
  document.addEventListener('click', function (e) {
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

  document.addEventListener('click', function (e) {
    var d = e.target.closest ? e.target.closest('[data-eylem="suzgec-temizle"]') : null;
    if (!d || !liste.contains(d) || d.closest('.acilir-yuzey')) return;
    e.preventDefault();
    e.stopPropagation();
    git(parametreler());
  }, true);

  /* ── 2 · Arama: Enter bütün listede arar ──────────────────────────────────
     Yazarken satır süzülmez: kitin anlık süzgeci yalnız bu sayfanın satırlarına
     bakar ve listede olan bir kaydı "yok" gösterirdi. */
  var ara = cubuk ? cubuk.querySelector('input[data-suzgec="q"]') : null;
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
    document.addEventListener('input', function (e) {
      if (e.target === ara) e.stopPropagation();
    }, true);
  }

  /* ── 3 · Sıralama: aynı kolona ikinci basış yönü çevirir ─────────────────── */
  document.addEventListener('click', function (e) {
    var d = e.target.closest ? e.target.closest('th.sirali[data-sira] > button') : null;
    if (!d || !liste.contains(d)) return;
    e.preventDefault();
    e.stopPropagation();
    var th = d.parentElement;
    git({ sirala: th.getAttribute('data-sira'), yon: th.getAttribute('aria-sort') === 'ascending' ? 'desc' : 'asc' });
  }, true);

  /* ── 4 · Sayfalama ────────────────────────────────────────────────────────── */
  document.addEventListener('click', function (e) {
    var d = e.target.closest ? e.target.closest('.sayfa-dugme[data-sayfa]') : null;
    if (!d || d.disabled || !liste.contains(d)) return;
    e.preventDefault();
    e.stopPropagation();
    var n = d.getAttribute('data-sayfa');
    git({ sayfa: n === '1' ? null : n }, true);
  }, true);

  /* ── 5 · Kalıcı silme: ortak sürücüde (`/dadadiet-view/f5/yonetim-kalici-silme.js`) ─────────
     ── 6 · Dışa aktar: ortak sürücüde (`/dadadiet-view/f5/yonetim-disa-aktar.js`) ─────────── */

  /* ── 7 · Satır önizlemesi: arka plan görseli ─────────────────────────────── */
  liste.querySelectorAll('.liste-onizleme[data-gorsel]').forEach(function (el) {
    var yol = el.getAttribute('data-gorsel');
    if (yol) el.style.backgroundImage = 'url(' + JSON.stringify(yol) + ')';
  });

  /* ── 8 · Sunucunun sonucu ─────────────────────────────────────────────────
     Kitin adres okuyucusu süzgeci şeride işler, sonra bir "…süzgeciyle açıldı"
     notu düşürür ve boş durum kutusunu kendi ölçütüyle açıp kapar. Liste sunucuda
     zaten süzüldü; not sayfadaki satırları sayıp ikinci bir sonuç söylerdi. Not
     kalkar, satırlar ve boş durum sunucunun bastığı gibi kalır. Çip yüzeyleri
     `data-suzgec-disi` ile kitin metin süzgecinin dışında kalır (G ölçümü: "Daha
     fazla süzgeç"teki ikinci "Tümü" bütün satırları eliyordu). */
  liste.querySelectorAll('.acilir-yuzey.suzgec').forEach(function (y) { y.setAttribute('data-suzgec-disi', ''); });
  var bosDurumlar = liste.querySelectorAll('.bos-durum[data-durum="bos"], .bos-durum[data-durum="bos-ilk"]');
  var bosIlk = [].map.call(bosDurumlar, function (el) { return el.hidden; });
  function sunucuHali() {
    document.querySelectorAll('.suzgec-adres-notu, .suzgec-bos-satiri').forEach(function (el) { el.remove(); });
    var govde = liste.querySelector('tbody[data-liste-govde]');
    if (govde) [].forEach.call(govde.rows, function (tr) { tr.hidden = false; });
    var tablo = liste.querySelector('table.tablo');
    if (tablo) tablo.hidden = false;
    [].forEach.call(bosDurumlar, function (el, i) { el.hidden = bosIlk[i]; });
  }

  document.addEventListener('DOMContentLoaded', function () { setTimeout(sunucuHali, 0); });
  window.addEventListener('load', sunucuHali);
})();
