/* Haftalık Menüm (F3 uye-takip): prototipin `assets/js/sayfa/uye-haftalik-menum.js` dosyasının canlıya taşınan parçası.
   Donör: dadadiet-prototip @e22f726. Prototip menüyü istemcide demo tariflerinden kurup localStorage'a yazıyordu; canlıda menü
   sunucuda üretilir (`uye.weekly-menu.generate`) ve sayfa sunucuda çizilir. Burada kalan: bütçe segmentinin açıklama satırı,
   gönderimde basılı segment/çiplerin formun gizli alanlarına (`butce`, `kisitlar[]`) yazılması, "Menüyü yazdır".
   Taşınmayanlar: tarif motoru (`kur`), tahlil kuralı tablosu (K-70: "Menüme uygula / Menüden çıkar" sunucu formu,
   `uye.weekly-menu.tahlil`), tercih uyum notu (`tercih-uyum.js`; sunucu basar). Yazdırma başlığı düğmenin `data-baslik`ından (beş dil). */
(function () {
  'use strict';
  const DD = window.DD || {};
  const $ = (s) => document.querySelector(s);
  const f = $('#hmForm');
  if (!f) return;

  function butceKur() {
    const b = $('#hmButce [aria-pressed="true"]');
    $('#hmButceMetin').textContent = (b && b.dataset.aciklama) || '';
    if (b) f.querySelector('[data-hm-butce]').value = b.dataset.deger;
  }
  $('#hmButce').addEventListener('dd:secim', butceKur);

  /* Basılı çipler kısıt listesidir; hepsi kalkınca `kisitlar_gonderildi` kayıtlı kısıtları temizler */
  f.addEventListener('submit', function () {
    butceKur();
    const kap = $('#hmGizliKisitlar');
    kap.replaceChildren(...[...document.querySelectorAll('#hmKisit [aria-pressed="true"]')].filter((c) => !c.hidden).map((c) => {
      const i = document.createElement('input');
      i.type = 'hidden'; i.name = 'kisitlar[]'; i.value = c.dataset.kisit;
      return i;
    }));
    const d = f.querySelector('[type="submit"]');
    if (d) { d.disabled = true; d.setAttribute('aria-busy', 'true'); }
  });

  document.addEventListener('click', function (e) {
    const y = e.target.closest('#hmYazdir');
    if (y && DD.yazdir) DD.yazdir(y.closest('.kart'), y.dataset.baslik || document.title);
  });
})();
