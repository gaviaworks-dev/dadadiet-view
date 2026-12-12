/* kaynak: DadaGastro@f38af276fe:public/f5/yonetim-toplu-sil-engeli.js · uyarlama: Gastro metinleri çıktı */
/**
 * Toplu Sil'in engeli — seçimde silinemeyen satır (`tr[data-sil-engel]`) varsa kartın toplu
 * çubuğundaki Sil (`[data-toplu-sil]`, metni sebebi) devre dışı kalır ve sebebini kabının ipucunda
 * yazar. Sunucu da reddeder. Satır kutusu kalır: öteki toplu işlemler o satırlar için de geçerli.
 * Kutu `disabled` yapılmaz: kabuğun "tümünü seç"i devre dışı kutuyu da işaretler, onay penceresi onu
 * sayar ama form göndermez.
 * Hep görünen bir toplu çubuk yalnız seçimsiz hâli kullanabilir (`data-toplu-sil=""` + `data-toplu-sil-bos`).
 */
(function () {
  'use strict';

  if (window.DM_TOPLU_SIL_ENGELI) return;
  window.DM_TOPLU_SIL_ENGELI = true;

  function tazele() {
    document.querySelectorAll('[data-toplu-sil]').forEach(function (d) {
      var kart = d.closest('.kart') || document;
      var engel = !!kart.querySelector('tbody tr[data-sil-engel] .sec input[type=checkbox]:checked');
      /* Hep görünen çubukta seçimsiz Sil tıklanınca hiçbir şey yapmazdı: devre dışı durur. */
      var bos = d.hasAttribute('data-toplu-sil-bos') && !kart.querySelector('tbody .sec input[type=checkbox]:checked');
      var metin = engel ? d.getAttribute('data-toplu-sil') : (bos ? d.getAttribute('data-toplu-sil-bos') : '');
      var kap = d.closest('[data-toplu-sil-kap]') || d.parentNode;
      d.disabled = engel || bos;
      /* Kitin ipucu metni ilk gösterimde eylem/nesne olarak önbelleğe alınır; metin değişince silinir. */
      kap.removeAttribute('data-ipucu-eylem');
      kap.removeAttribute('data-ipucu-nesne');
      if (metin) kap.setAttribute('data-ipucu', metin);
      else kap.removeAttribute('data-ipucu');
    });
  }

  /* Kabuğun "tümünü seç"i (`panel.js`) kutuları kendi `change` dinleyicisinde işaretler; ondan sonra koş. */
  document.addEventListener('change', function (e) {
    if (e.target.closest && e.target.closest('.sec')) setTimeout(tazele, 0);
  });
  document.addEventListener('DOMContentLoaded', tazele);
})();
